"use server"

import { revalidatePath } from "next/cache"
import { after } from "next/server"
import { db } from "@/lib/db"
import { getCurrentPlayer } from "@/lib/getCurrentPlayer"
import { formatWhen, dayKey } from "@/lib/datetime"
import { romeDayStart, romeWeekStart } from "@/lib/romeMonth"
import { sessionDateError } from "@/lib/sessionRules"
import { nudgeForSession } from "@/lib/nudges"
import { promptText } from "@/lib/scopri/prompts"
import {
  nextLikeSource,
  nextAceSource,
  likeMessage,
  ageOn,
  MIN_AGE,
  isPlus,
  plusEnd,
  extendPass,
  PLUS_PASS,
  SC_OFFERS,
  MAX_PHOTOS,
  YOUR_TURN_LIMIT,
} from "@/lib/scopri/rules"
import { isBlockedPair } from "@/lib/scopri/blocks"
import { freeSlotLabel, DISPUTE_DAYS } from "@/lib/scopri/reliability"
import { PLAY_AGAIN_FLAG_NOS } from "@/lib/scopri/playAgain"
import { recentNoVoters } from "@/lib/scopri/playAgainServer"
import { del } from "@vercel/blob"
import { getSport } from "@/lib/sportServer"
import {
  loadCardRow,
  readiness,
  buildDeck,
  eligibleFor,
  allowance,
  createMatch,
  postMessages,
  notify,
  waitingCount,
  markReadyIfComplete,
  type CardRow,
} from "@/lib/scopri/server"
import {
  SendLikeSchema,
  PlayerRefSchema,
  RespondLikeSchema,
  BlockSchema,
  MatchRefSchema,
  PlayedSchema,
  BuyExtraSchema,
  DiscoverSettingsSchema,
  PromptSchema,
  PromptRefSchema,
  PhotoRefSchema,
  ReorderPhotosSchema,
  ProposeGameSchema,
  FreeTodaySchema,
  QuickStartSchema,
  PlayAgainSchema,
  DisputeAbsenceSchema,
} from "@/lib/validators/scopri.schema"

/* ────────────────────────────────────────────────────────────────────────── */
/*  Scopri actions. Public endpoints: every one validates its input and works  */
/*  only on behalf of the signed-in player.                                    */
/* ────────────────────────────────────────────────────────────────────────── */

async function requireMe() {
  const me = await getCurrentPlayer()
  if (!me) throw new Error("Non autenticato")
  // Scopri is adults only, on every action, not just in the pages (App Store 18+ rating).
  if (me.birthDate && ageOn(me.birthDate) < MIN_AGE) throw new Error("Scopri è riservato ai maggiorenni")
  return me
}

/** The signed-in player, only if their Scopri profile is complete and active. */
async function requireReadyMe(now: Date): Promise<CardRow> {
  const me = await requireMe()
  const row = await loadCardRow(me.id)
  if (!row || readiness(row, now).length > 0) throw new Error("Completa prima il tuo profilo Scopri")
  if (row.discoverProfile?.suspendedAt) throw new Error("Il tuo profilo Scopri è sospeso")
  if (row.discoverProfile?.paused) throw new Error("Il tuo profilo è in pausa: riattivalo per mandare like")
  return row
}

function firstName(row: { firstName: string | null; name: string }): string {
  return row.firstName?.trim() || row.name.split(" ")[0]
}

function busyRetry(e: unknown): never {
  if (e && typeof e === "object" && "code" in e && e.code === "P2034") throw new Error("Un attimo di traffico, riprova.")
  throw e
}

function refreshScopri() {
  revalidatePath("/scopri")
  revalidatePath("/scopri/like")
  revalidatePath("/scopri/match")
}

// ── Deck ─────────────────────────────────────────────────────────────────────

export async function getDeck() {
  const now = new Date()
  const me = await requireReadyMe(now)
  const sport = await getSport()
  const [cards, left, waiting] = await Promise.all([buildDeck(me, now, 12, sport), allowance(me.id, now), waitingCount(me.id)])
  return { cards, allowance: left, gated: waiting >= YOUR_TURN_LIMIT }
}

export async function sendLike(input: unknown) {
  const data = SendLikeSchema.parse(input)
  const now = new Date()
  const me = await requireReadyMe(now)
  if (data.toId === me.id) throw new Error("Non puoi mettere like a te stesso")

  const gone = "Questo giocatore non è più su Scopri"
  const to = await loadCardRow(data.toId)
  if (!to || !to.userId || to.discoverProfile?.paused || to.discoverProfile?.suspendedAt || readiness(to, now).length > 0) throw new Error(gone)
  if (await isBlockedPair(me.id, to.id)) throw new Error(gone)
  // A like is one connection whatever the deck: fine if they fit on either sport.
  if (!eligibleFor("BEACH", me, to) && !eligibleFor("PADEL", me, to)) throw new Error(gone)
  if ((await waitingCount(me.id)) >= YOUR_TURN_LIMIT) {
    throw new Error("Prima rispondi a chi ti aspetta nei match")
  }

  let targetLabel: string | null = null
  if (data.target === "PHOTO") {
    const photo =
      to.discoverPhotos.find((p) => p.id === data.targetId) ??
      (data.targetId === "avatar" && to.avatarUrl ? { url: to.avatarUrl } : null)
    if (!photo) throw new Error("Questa foto non c'è più")
    targetLabel = photo.url
  } else if (data.target === "PROMPT") {
    const prompt = to.discoverPrompts.find((p) => p.id === data.targetId)
    if (!prompt) throw new Error("Questa risposta non c'è più")
    targetLabel = `${promptText(prompt.promptKey)} ${prompt.answer}`
  }
  const comment = data.comment?.trim() || null
  const isAce = data.ace === true

  try {
    await db.$transaction(
      async (tx) => {
        const existing = await tx.playerSwipe.findUnique({
          where: { fromId_toId: { fromId: me.id, toId: to.id } },
          select: { liked: true },
        })
        if (existing?.liked) throw new Error("Gli hai già mandato un like")
        const profile = await tx.discoverProfile.findUnique({
          where: { playerId: me.id },
          select: { bonusLikes: true, bonusAces: true, plusUntil: true, plusPassUntil: true },
        })
        const plus = isPlus(plusEnd(profile), now)
        if (isAce) {
          const used = await tx.playerSwipe.count({
            where: { fromId: me.id, isAce: true, createdAt: { gte: romeWeekStart(now) } },
          })
          const source = nextAceSource(used, profile?.bonusAces ?? 0, plus)
          if (!source) throw new Error("Hai già usato l'Ace di questa settimana")
          if (source === "bonus") {
            const r = await tx.discoverProfile.updateMany({
              where: { playerId: me.id, bonusAces: { gt: 0 } },
              data: { bonusAces: { decrement: 1 } },
            })
            if (r.count === 0) throw new Error("Hai già usato l'Ace di questa settimana")
          }
        } else {
          const used = await tx.playerSwipe.count({
            where: { fromId: me.id, liked: true, isAce: false, reply: false, createdAt: { gte: romeDayStart(now) } },
          })
          const source = nextLikeSource(used, profile?.bonusLikes ?? 0, plus)
          if (!source) throw new Error("Hai finito i like di oggi")
          if (source === "bonus") {
            const r = await tx.discoverProfile.updateMany({
              where: { playerId: me.id, bonusLikes: { gt: 0 } },
              data: { bonusLikes: { decrement: 1 } },
            })
            if (r.count === 0) throw new Error("Hai finito i like di oggi")
          }
        }
        const like = {
          liked: true,
          target: data.target,
          targetId: data.target === "PROFILE" ? null : (data.targetId ?? null),
          targetLabel,
          comment,
          isAce,
          reply: false,
          status: "PENDING" as const,
          respondedAt: null,
        }
        await tx.playerSwipe.upsert({
          where: { fromId_toId: { fromId: me.id, toId: to.id } },
          create: { fromId: me.id, toId: to.id, ...like },
          update: { ...like, createdAt: now },
        })
      },
      { isolationLevel: "Serializable" },
    )
  } catch (e) {
    busyRetry(e)
  }

  const myName = firstName(me)
  const theirs = await db.playerSwipe.findUnique({ where: { fromId_toId: { fromId: to.id, toId: me.id } } })
  if (theirs?.liked && theirs.status === "PENDING") {
    // They had already liked me: it's a match.
    await db.playerSwipe.updateMany({
      where: { OR: [{ id: theirs.id }, { fromId: me.id, toId: to.id }] },
      data: { status: "MATCHED", respondedAt: now },
    })
    const opening = [
      { senderId: to.id, body: likeMessage(theirs.target, theirs.targetLabel, theirs.comment) },
      { senderId: me.id, body: likeMessage(data.target, targetLabel, comment) },
    ].filter((m): m is { senderId: string; body: string } => !!m.body)
    const { threadId } = await createMatch(me.id, to.id, opening)
    await notify([to.id], {
      title: "È un match!",
      body: `Tu e ${myName} volete giocare insieme. Scrivi per primo.`,
      url: `/messaggi/${threadId}`,
    })
    refreshScopri()
    return { matched: true as const, threadId, name: firstName(to), photo: to.discoverPhotos[0]?.url ?? to.avatarUrl }
  }

  await notify([to.id], {
    title: isAce ? `${myName} ti ha mandato un Ace` : `${myName} vuole giocare con te`,
    body: comment ? `«${comment.slice(0, 100)}»` : "Guarda chi ti vuole in squadra",
    url: "/scopri/like",
  })
  return { matched: false as const, allowance: await allowance(me.id, now) }
}

export async function skipPlayer(input: unknown) {
  const { playerId } = PlayerRefSchema.parse(input)
  const me = await requireMe()
  if (playerId === me.id) return { ok: true as const }
  const existing = await db.playerSwipe.findUnique({
    where: { fromId_toId: { fromId: me.id, toId: playerId } },
    select: { liked: true },
  })
  if (existing?.liked) return { ok: true as const }
  const target = await db.player.findUnique({ where: { id: playerId }, select: { id: true } })
  if (!target) return { ok: true as const }
  await db.playerSwipe.upsert({
    where: { fromId_toId: { fromId: me.id, toId: playerId } },
    create: { fromId: me.id, toId: playerId, liked: false },
    update: { liked: false, createdAt: new Date() },
  })
  return { ok: true as const }
}

// ── Ti vogliono ──────────────────────────────────────────────────────────────

export async function respondToLike(input: unknown) {
  const data = RespondLikeSchema.parse(input)
  const now = new Date()
  const me = await requireMe()
  const like = await db.playerSwipe.findUnique({
    where: { fromId_toId: { fromId: data.fromId, toId: me.id } },
    include: { from: { select: { firstName: true, name: true } } },
  })
  if (!like || !like.liked || like.status !== "PENDING") throw new Error("Questo like non c'è più")
  if (await isBlockedPair(me.id, data.fromId)) throw new Error("Questo like non c'è più")

  if (data.accept) {
    // A suspended profile can't start a match, from either side.
    const suspended = await db.discoverProfile.count({
      where: { playerId: { in: [me.id, data.fromId] }, suspendedAt: { not: null } },
    })
    if (suspended > 0) throw new Error("Questo like non c'è più")
  }

  if (!data.accept) {
    await db.$transaction([
      db.playerSwipe.update({ where: { id: like.id }, data: { status: "DECLINED", respondedAt: now } }),
      db.playerSwipe.upsert({
        where: { fromId_toId: { fromId: me.id, toId: data.fromId } },
        create: { fromId: me.id, toId: data.fromId, liked: false },
        update: { liked: false, createdAt: now },
      }),
    ])
    refreshScopri()
    return { matched: false as const }
  }

  const ready = await loadCardRow(me.id)
  if (!ready || readiness(ready, now).length > 0) throw new Error("Completa prima il tuo profilo Scopri")
  const comment = data.comment?.trim() || null
  await db.$transaction([
    db.playerSwipe.update({ where: { id: like.id }, data: { status: "MATCHED", respondedAt: now } }),
    db.playerSwipe.upsert({
      where: { fromId_toId: { fromId: me.id, toId: data.fromId } },
      create: { fromId: me.id, toId: data.fromId, liked: true, reply: true, status: "MATCHED", respondedAt: now, comment },
      update: { liked: true, reply: true, status: "MATCHED", respondedAt: now, comment, createdAt: now },
    }),
  ])
  const opening = [
    { senderId: data.fromId, body: likeMessage(like.target, like.targetLabel, like.comment) },
    { senderId: me.id, body: comment },
  ].filter((m): m is { senderId: string; body: string } => !!m.body)
  const { threadId } = await createMatch(me.id, data.fromId, opening)
  await notify([data.fromId], {
    title: "È un match!",
    body: `${firstName(me)} ha accettato il tuo like. Organizzate la partita.`,
    url: `/messaggi/${threadId}`,
  })
  refreshScopri()
  return { matched: true as const, threadId }
}

// ── Sicurezza ────────────────────────────────────────────────────────────────

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

async function blockPair(meId: string, otherId: string, report?: { reason: string; note?: string }, reason?: string) {
  const now = new Date()
  await db.playerBlock.upsert({
    where: { blockerId_blockedId: { blockerId: meId, blockedId: otherId } },
    create: {
      blockerId: meId,
      blockedId: otherId,
      reported: !!report,
      reason: report?.reason ?? reason ?? null,
      note: report?.note ?? null,
    },
    update: report ? { reported: true, reason: report.reason, note: report.note ?? null } : {},
  })
  await db.playerMatch.updateMany({
    where: { OR: [{ aId: meId, bId: otherId }, { aId: otherId, bId: meId }], endedAt: null },
    data: { endedAt: now },
  })
  await db.playerSwipe.updateMany({
    where: { OR: [{ fromId: meId, toId: otherId }, { fromId: otherId, toId: meId }], status: "PENDING" },
    data: { status: "DECLINED", respondedAt: now },
  })
}

export async function blockPlayer(input: unknown) {
  const data = BlockSchema.parse(input)
  const me = await requireMe()
  if (data.playerId === me.id) throw new Error("Non puoi bloccare te stesso")
  const other = await db.player.findUnique({ where: { id: data.playerId }, select: { id: true, name: true } })
  if (!other) throw new Error("Giocatore non trovato")
  await blockPair(me.id, other.id, data.report)
  // "Foto non adatta": their visible photos go first in the admin review.
  if (data.report?.reason === "FOTO") {
    await db.playerPhoto.updateMany({ where: { playerId: other.id, hiddenAt: null }, data: { reportedAt: new Date() } })
  }

  if (data.report) {
    const emails = adminEmails()
    if (emails.length) {
      const admins = await db.player.findMany({
        where: { user: { email: { in: emails, mode: "insensitive" } } },
        select: { id: true },
      })
      await notify(
        admins.map((a) => a.id),
        { title: "Nuova segnalazione su Scopri", body: `${other.name}: ${data.report.reason}`, url: "/admin/segnalazioni" },
      )
    }
  }
  refreshScopri()
  revalidatePath("/messaggi")
  return { ok: true as const }
}

export async function unmatch(input: unknown) {
  const { matchId } = MatchRefSchema.parse(input)
  const me = await requireMe()
  const match = await db.playerMatch.findUnique({ where: { id: matchId }, select: { aId: true, bId: true } })
  if (!match || (match.aId !== me.id && match.bId !== me.id)) throw new Error("Match non trovato")
  // Unmatching is a quiet block: no more cards, likes or messages between you.
  await blockPair(me.id, match.aId === me.id ? match.bId : match.aId, undefined, "UNMATCH")
  refreshScopri()
  revalidatePath("/messaggi")
  return { ok: true as const }
}

export async function answerPlayed(input: unknown) {
  const { matchId, played } = PlayedSchema.parse(input)
  const me = await requireMe()
  const match = await db.playerMatch.findUnique({ where: { id: matchId }, select: { aId: true, bId: true } })
  if (!match || (match.aId !== me.id && match.bId !== me.id)) throw new Error("Match non trovato")
  await db.playerMatch.update({
    where: { id: matchId },
    data: match.aId === me.id ? { aPlayed: played } : { bPlayed: played },
  })
  revalidatePath("/scopri/match")
  return { ok: true as const }
}

// ── Extra con gli SC ─────────────────────────────────────────────────────────

export async function buyScopriExtra(input: unknown) {
  const { offer } = BuyExtraSchema.parse(input)
  const me = await requireMe()
  const cost = offer === "pass" ? PLUS_PASS.sc : SC_OFFERS[offer].sc
  const now = new Date()
  await db.$transaction(async (tx) => {
    const profile = await tx.discoverProfile.upsert({
      where: { playerId: me.id },
      create: { playerId: me.id },
      update: {},
      select: { likesUnlockedUntil: true, plusUntil: true, plusPassUntil: true },
    })
    // A subscriber already has everything the pass gives.
    if (offer === "pass" && isPlus(profile.plusUntil, now)) throw new Error("Hai già SANDER+")
    const paid = await tx.player.updateMany({
      where: { id: me.id, sanderCredits: { gte: cost } },
      data: { sanderCredits: { decrement: cost } },
    })
    if (paid.count === 0) throw new Error(`Ti servono ${cost} SC: ricarica dal profilo`)
    await tx.creditSpend.create({ data: { playerId: me.id, kind: `scopri_${offer}`, credits: cost } })
    if (offer === "pass") {
      await tx.discoverProfile.update({
        where: { playerId: me.id },
        data: { plusPassUntil: extendPass(profile.plusPassUntil, now) },
      })
    } else if (offer === "likes") {
      await tx.discoverProfile.update({ where: { playerId: me.id }, data: { bonusLikes: { increment: SC_OFFERS.likes.amount } } })
    } else if (offer === "ace") {
      await tx.discoverProfile.update({ where: { playerId: me.id }, data: { bonusAces: { increment: SC_OFFERS.ace.amount } } })
    } else {
      const from = profile.likesUnlockedUntil && profile.likesUnlockedUntil > now ? profile.likesUnlockedUntil : now
      await tx.discoverProfile.update({
        where: { playerId: me.id },
        data: { likesUnlockedUntil: new Date(from.getTime() + SC_OFFERS.reveal.hours * 3600_000) },
      })
    }
  })
  refreshScopri()
  revalidatePath("/profile")
  return { ok: true as const, allowance: await allowance(me.id, now) }
}

// ── Il tuo profilo Scopri ────────────────────────────────────────────────────

export async function saveDiscoverSettings(input: unknown) {
  const data = DiscoverSettingsSchema.parse(input)
  const me = await requireMe()

  const playerData: { birthDate?: Date; homeCity?: string; gender?: string; preferredRole?: "BLOCKER" | "DEFENDER" } = {}
  if (data.birthDate) {
    const d = new Date(`${data.birthDate}T00:00:00Z`)
    const age = ageOn(d)
    if (Number.isNaN(d.getTime()) || age < 0 || age > 100) throw new Error("Data di nascita non valida")
    // Set once: changing it later would let anyone step over the 18+ line.
    if (me.birthDate && me.birthDate.toISOString().slice(0, 10) !== data.birthDate) {
      throw new Error("La data di nascita non si può cambiare: scrivi al supporto se è sbagliata")
    }
    playerData.birthDate = d
  }
  if (data.homeCity) playerData.homeCity = data.homeCity
  if (data.gender) playerData.gender = data.gender
  if (data.preferredRole) playerData.preferredRole = data.preferredRole
  if (Object.keys(playerData).length) await db.player.update({ where: { id: me.id }, data: playerData })

  const current = await db.discoverProfile.findUnique({
    where: { playerId: me.id },
    select: { plusUntil: true, plusPassUntil: true, openToMeet: true, showMe: true, meetConsentAt: true },
  })
  if ((data.onlyVerified || data.onlyFreeToday) && !isPlus(plusEnd(current))) {
    throw new Error("Questi filtri sono di SANDER+")
  }
  // "Aperto a conoscersi" can reveal orientation: explicit consent the first
  // time, and switching it off erases the preference and the consent.
  let meetData: { openToMeet?: boolean; showMe?: string | null; meetOnly?: boolean; meetConsentAt?: Date | null } = {}
  if (data.openToMeet === false) {
    meetData = { openToMeet: false, showMe: null, meetOnly: false, meetConsentAt: null }
  } else {
    const open = data.openToMeet ?? current?.openToMeet ?? false
    if (data.openToMeet === true) {
      if (!current?.meetConsentAt && !data.meetConsent) throw new Error("Serve il tuo consenso per «Aperto a conoscersi»")
      meetData.openToMeet = true
      if (!current?.meetConsentAt) meetData.meetConsentAt = new Date()
    }
    if (data.showMe !== undefined) {
      if (!open) throw new Error("«Mostrami» vale solo se sei aperto a conoscersi")
      meetData.showMe = data.showMe
    }
    if (data.meetOnly !== undefined) {
      if (data.meetOnly && !open) throw new Error("Prima attiva «Aperto a conoscersi»")
      meetData.meetOnly = data.meetOnly
    }
    if (open && !(meetData.showMe ?? current?.showMe)) throw new Error("Scegli chi ti piacerebbe conoscere")
  }
  const profileData = {
    ...meetData,
    ...(data.onlyVerified !== undefined ? { onlyVerified: data.onlyVerified } : {}),
    ...(data.onlyFreeToday !== undefined ? { onlyFreeToday: data.onlyFreeToday } : {}),
    ...(data.side !== undefined ? { side: data.side } : {}),
    ...(data.lookingFor ? { lookingFor: data.lookingFor } : {}),
    ...(data.paused !== undefined ? { paused: data.paused } : {}),
    ...(data.prefCities ? { prefCities: data.prefCities } : {}),
    ...(data.prefGender !== undefined ? { prefGender: data.prefGender } : {}),
    ...(data.prefRole !== undefined ? { prefRole: data.prefRole } : {}),
    ...(data.maxGap ? { maxGap: data.maxGap } : {}),
    ...(data.sports ? { sports: [...new Set(data.sports)] } : {}),
    ...(data.padelLevel !== undefined ? { padelLevel: data.padelLevel } : {}),
  }
  await db.discoverProfile.upsert({
    where: { playerId: me.id },
    create: { playerId: me.id, ...profileData },
    update: profileData,
  })
  await markReadyIfComplete(me.id)
  refreshScopri()
  revalidatePath("/scopri/profilo")
  return { ok: true as const }
}

export async function savePrompt(input: unknown) {
  const data = PromptSchema.parse(input)
  const me = await requireMe()
  const dup = await db.playerPrompt.findFirst({
    where: { playerId: me.id, promptKey: data.promptKey, position: { not: data.position } },
    select: { id: true },
  })
  if (dup) throw new Error("Hai già risposto a questa domanda: scegline un'altra")
  await db.playerPrompt.upsert({
    where: { playerId_position: { playerId: me.id, position: data.position } },
    create: { playerId: me.id, position: data.position, promptKey: data.promptKey, answer: data.answer },
    update: { promptKey: data.promptKey, answer: data.answer },
  })
  await db.discoverProfile.upsert({ where: { playerId: me.id }, create: { playerId: me.id }, update: {} })
  await markReadyIfComplete(me.id)
  revalidatePath("/scopri/profilo")
  revalidatePath("/scopri")
  return { ok: true as const }
}

export async function deletePrompt(input: unknown) {
  const { position } = PromptRefSchema.parse(input)
  const me = await requireMe()
  await db.playerPrompt.deleteMany({ where: { playerId: me.id, position } })
  revalidatePath("/scopri/profilo")
  return { ok: true as const }
}

async function renumberPhotos(playerId: string) {
  const photos = await db.playerPhoto.findMany({ where: { playerId }, orderBy: { position: "asc" }, select: { id: true } })
  await db.$transaction(photos.map((p, i) => db.playerPhoto.update({ where: { id: p.id }, data: { position: i } })))
}

export async function deletePhoto(input: unknown) {
  const { photoId } = PhotoRefSchema.parse(input)
  const me = await requireMe()
  const photo = await db.playerPhoto.findFirst({ where: { id: photoId, playerId: me.id }, select: { url: true } })
  await db.playerPhoto.deleteMany({ where: { id: photoId, playerId: me.id } })
  await renumberPhotos(me.id)
  // The file goes too, unless it is still in use (the avatar copied in as a photo).
  if (photo && /\.public\.blob\.vercel-storage\.com\//.test(photo.url)) {
    const [avatar, again] = await Promise.all([
      db.player.count({ where: { avatarUrl: photo.url } }),
      db.playerPhoto.count({ where: { url: photo.url } }),
    ])
    if (avatar === 0 && again === 0) await del(photo.url).catch((e) => console.error("[scopri] photo blob delete failed", e))
  }
  revalidatePath("/scopri/profilo")
  return { ok: true as const }
}

export async function reorderPhotos(input: unknown) {
  const { ids } = ReorderPhotosSchema.parse(input)
  const me = await requireMe()
  const mine = await db.playerPhoto.findMany({ where: { playerId: me.id }, select: { id: true } })
  const set = new Set(mine.map((p) => p.id))
  if (ids.length !== set.size || ids.some((id) => !set.has(id))) throw new Error("Ordine non valido")
  await db.$transaction(ids.map((id, i) => db.playerPhoto.update({ where: { id }, data: { position: i } })))
  revalidatePath("/scopri/profilo")
  return { ok: true as const }
}

/** Put the profile picture in the first free photo slot. */
export async function addAvatarAsPhoto() {
  const me = await requireMe()
  if (!me.avatarUrl) throw new Error("Non hai ancora una foto profilo")
  const count = await db.playerPhoto.count({ where: { playerId: me.id } })
  if (count >= MAX_PHOTOS) throw new Error(`Al massimo ${MAX_PHOTOS} foto`)
  const already = await db.playerPhoto.findFirst({ where: { playerId: me.id, url: me.avatarUrl }, select: { id: true } })
  if (!already) await db.playerPhoto.create({ data: { playerId: me.id, url: me.avatarUrl, position: count } })
  await markReadyIfComplete(me.id)
  revalidatePath("/scopri/profilo")
  return { ok: true as const }
}

// ── Dal match alla sabbia ────────────────────────────────────────────────────

/**
 * Turn a match into a 2v2: the two of you on the same side, two seats left
 * for opponents, the link posted in your chat and nearby players told.
 */
export async function proposeGameTogether(input: unknown) {
  const data = ProposeGameSchema.parse(input)
  const me = await requireMe()
  const dateError = sessionDateError(data.date)
  if (dateError) throw new Error(dateError)
  const match = await db.playerMatch.findUnique({ where: { id: data.matchId } })
  if (!match || match.endedAt || (match.aId !== me.id && match.bId !== me.id)) throw new Error("Match non trovato")
  const otherId = match.aId === me.id ? match.bId : match.aId
  if (await isBlockedPair(me.id, otherId)) throw new Error("Match non trovato")
  const sport = data.sport ?? (await getSport())

  const session = await db.session.create({
    data: {
      organizerId: me.id,
      title: `${sport === "PADEL" ? "Padel 2v2" : "2v2"} — ${data.location}`,
      location: data.location,
      city: data.city ?? null,
      date: data.date,
      sport,
      format: "TWO_VS_TWO",
      maxPlayers: 4,
      paymentType: "FREE",
      participants: { create: [{ playerId: me.id, team: 0 }, { playerId: otherId, team: 0 }] },
    },
    select: { id: true, date: true },
  })
  if (match.threadId) {
    await postMessages(match.threadId, [
      {
        senderId: me.id,
        body: `Partita creata: ${formatWhen(session.date)}, ${data.location}. Noi due in coppia, cerchiamo due avversari.\n/sessions/${session.id}`,
      },
    ])
  }
  await notify([otherId], {
    title: `${firstName(me)} ha creato la vostra partita`,
    body: `${formatWhen(session.date)} · ${data.location}`,
    url: `/sessions/${session.id}`,
  })
  if (session.date.getTime() - Date.now() < 7 * 24 * 3600_000) {
    after(() => nudgeForSession(session.id, "new").catch(() => {}))
  }
  revalidatePath("/sessions")
  return { sessionId: session.id }
}

/** Count for the Scopri button in the navbar: likes waiting + matches waiting on you. */
export async function getScopriBadge(): Promise<number> {
  const me = await getCurrentPlayer()
  if (!me) return 0
  const [likes, waiting] = await Promise.all([
    db.playerSwipe.count({ where: { toId: me.id, liked: true, status: "PENDING" } }),
    waitingCount(me.id),
  ])
  return likes + waiting
}

/**
 * "Libero oggi": put yourself forward in decks for today, in a slot. Turning it
 * on also tells your matches once a day, since they're the quickest game.
 */
export async function setFreeToday(input: unknown) {
  const { slot } = FreeTodaySchema.parse(input)
  const me = await requireMe()
  const today = dayKey(new Date())
  const profile = await db.discoverProfile.upsert({
    where: { playerId: me.id },
    create: { playerId: me.id },
    update: {},
    select: { freeNotifiedDay: true },
  })
  if (!slot) {
    await db.discoverProfile.update({ where: { playerId: me.id }, data: { freeDay: null, freeSlot: null } })
    refreshScopri()
    return { ok: true as const, notified: 0 }
  }
  await db.discoverProfile.update({ where: { playerId: me.id }, data: { freeDay: today, freeSlot: slot } })

  let notified = 0
  if (profile.freeNotifiedDay !== today) {
    const matches = await db.playerMatch.findMany({
      where: { OR: [{ aId: me.id }, { bId: me.id }], endedAt: null },
      select: { aId: true, bId: true },
      orderBy: { createdAt: "desc" },
      take: 15,
    })
    const ids = matches.map((m) => (m.aId === me.id ? m.bId : m.aId))
    if (ids.length) {
      const when = freeSlotLabel(slot).toLowerCase()
      await notify(ids, {
        title: `${firstName(me)} è libero oggi`,
        body: slot === "ANY" ? "Tutto il giorno: proponi la partita, siete già in match." : `Di ${when}: proponi la partita, siete già in match.`,
        url: "/scopri/match",
      })
      notified = ids.length
    }
    await db.discoverProfile.update({ where: { playerId: me.id }, data: { freeNotifiedDay: today } })
  }
  refreshScopri()
  return { ok: true as const, notified }
}

/**
 * Sign-up's last (optional) step: profile photo as first Scopri photo, three
 * answers, age, what you look for. Returns whether you're live on Scopri.
 */
export async function saveScopriQuickStart(input: unknown) {
  const data = QuickStartSchema.parse(input)
  const me = await requireMe()
  if (data.birthDate && !me.birthDate) {
    const d = new Date(`${data.birthDate}T00:00:00Z`)
    const age = ageOn(d)
    if (Number.isNaN(d.getTime()) || age < 0 || age > 100) throw new Error("Data di nascita non valida")
    await db.player.update({ where: { id: me.id }, data: { birthDate: d } })
  }
  await db.discoverProfile.upsert({
    where: { playerId: me.id },
    create: { playerId: me.id, lookingFor: data.lookingFor ?? [] },
    update: data.lookingFor ? { lookingFor: data.lookingFor } : {},
  })
  if (data.useAvatar && me.avatarUrl) {
    const count = await db.playerPhoto.count({ where: { playerId: me.id } })
    const already = await db.playerPhoto.findFirst({ where: { playerId: me.id, url: me.avatarUrl }, select: { id: true } })
    if (!already && count < MAX_PHOTOS) {
      await db.playerPhoto.create({ data: { playerId: me.id, url: me.avatarUrl, position: count } })
    }
  }
  await db.$transaction(
    data.prompts.map((p, position) =>
      db.playerPrompt.upsert({
        where: { playerId_position: { playerId: me.id, position } },
        create: { playerId: me.id, position, promptKey: p.promptKey, answer: p.answer },
        update: { promptKey: p.promptKey, answer: p.answer },
      }),
    ),
  )
  const ready = await markReadyIfComplete(me.id)
  refreshScopri()
  return { ready }
}

/**
 * "Rigiocheresti con lui/lei?" after a match you both played. A "no" keeps
 * you apart on Scopri; when three different people say no within a month,
 * the admins hear about it.
 */
export async function votePlayAgain(input: unknown) {
  const { sessionId, targetId, again } = PlayAgainSchema.parse(input)
  const me = await requireMe()
  if (targetId === me.id) throw new Error("Non puoi votare te stesso")
  const both = await db.sessionParticipant.count({
    where: { sessionId, playerId: { in: [me.id, targetId] }, session: { status: "COMPLETED" } },
  })
  if (both < 2) throw new Error("Potete votarvi solo dopo una partita giocata insieme")
  await db.playAgainVote.upsert({
    where: { voterId_targetId_sessionId: { voterId: me.id, targetId, sessionId } },
    create: { voterId: me.id, targetId, sessionId, again },
    update: { again },
  })
  // Notify once, when the third different person says no.
  if (!again && (await recentNoVoters(targetId)) === PLAY_AGAIN_FLAG_NOS) {
    const emails = adminEmails()
    if (emails.length) {
      const [admins, target] = await Promise.all([
        db.player.findMany({ where: { user: { email: { in: emails, mode: "insensitive" } } }, select: { id: true } }),
        db.player.findUnique({ where: { id: targetId }, select: { name: true } }),
      ])
      await notify(
        admins.map((a) => a.id),
        { title: "Da controllare su Scopri", body: `${target?.name ?? "Un giocatore"}: tanti "non rigiocherei" questo mese`, url: "/admin/segnalazioni" },
      )
    }
  }
  revalidatePath("/")
  revalidatePath(`/sessions/${sessionId}`)
  return { ok: true as const }
}

/**
 * "Ero presente": contest a no-show the organiser marked. Until an admin
 * looks at it, it no longer lowers your attendance.
 */
export async function disputeAbsence(input: unknown) {
  const { eventId, note } = DisputeAbsenceSchema.parse(input)
  const me = await requireMe()
  const ev = await db.attendanceEvent.findUnique({ where: { id: eventId } })
  if (!ev || ev.playerId !== me.id) throw new Error("Assenza non trovata")
  if (ev.kind !== "NO_SHOW") throw new Error("Si possono contestare solo le assenze segnate dall'organizzatore")
  if (ev.disputedAt) throw new Error("L'hai già contestata")
  if (Date.now() - ev.createdAt.getTime() > DISPUTE_DAYS * 86_400_000) throw new Error(`Si può contestare entro ${DISPUTE_DAYS} giorni`)
  await db.attendanceEvent.update({ where: { id: eventId }, data: { disputedAt: new Date(), disputeNote: note } })
  const emails = adminEmails()
  if (emails.length) {
    const admins = await db.player.findMany({ where: { user: { email: { in: emails, mode: "insensitive" } } }, select: { id: true } })
    await notify(admins.map((a) => a.id), { title: "Assenza contestata", body: `${firstName(me)}: «${note.slice(0, 80)}»`, url: "/admin/segnalazioni" })
  }
  revalidatePath("/profile/presenze")
  return { ok: true as const }
}
