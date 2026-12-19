"use server"

import { db } from "@/lib/db"
import { creditCost, joinPrice } from "@/lib/joinPrice"

const HISTORY_DAYS = 90
const since = (days = HISTORY_DAYS) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000)

export interface PersonalizedRecommendations {
  /** Open sessions the player hasn't joined, ranked by familiarity */
  suggestedSessions: SuggestedSession[]
  /** DRAFT/LIVE tournaments the player isn't registered in */
  suggestedTournaments: SuggestedTournament[]
  /** Insight about recent performance */
  performanceInsight: PerformanceInsight | null
}

export interface SuggestedSession {
  id: string
  title: string
  location: string
  date: Date
  spotsLeft: number
  maxPlayers: number
  format: string
  /** BEACH or PADEL: padel cards wear the padel colour. */
  sport: "BEACH" | "PADEL"
  familiarity: "known" | "new"  // "known" = player has been to this location
  city: string | null
  /** Who's already in, for the seat circles. */
  players: { name: string; avatarUrl: string | null }[]
  /** What a seat costs ("4 crediti", "5,00 € a testa"); null when free. */
  price: string | null
  /** Credits debited on join: such seats are taken on the match page, not in one tap. */
  creditCost: number
}

export interface SuggestedTournament {
  id: string
  name: string
  date: Date
  type: string
  playerCount: number
}

export interface PerformanceInsight {
  kind: "streak" | "improving" | "inactive"
  label: string
}

export async function getPersonalizedRecommendations(
  playerId: string,
): Promise<PersonalizedRecommendations> {
  // ── 1. Gather player's historical signals ─────────────────────────────────

  const [sessionHistory, recentMatches] = await Promise.all([
    // Sessions the player has attended (for location familiarity)
    db.sessionParticipant.findMany({
      where: {
        playerId,
        session: { date: { gte: since() } },
      },
      include: { session: { select: { location: true, format: true } } },
    }),
    // Recent tournament match results for win-streak detection
    db.matchPlayer.findMany({
      where: {
        playerId,
        match: { isCompleted: true, updatedAt: { gte: since(28) } },
      },
      include: {
        match: {
          select: {
            teamAScore: true,
            teamBScore: true,
            updatedAt: true,
            players: { select: { playerId: true, team: true } },
          },
        },
      },
      orderBy: { match: { updatedAt: "desc" } },
      take: 10,
    }),
  ])

  // Known locations (visited at least once)
  const knownLocations = new Set(sessionHistory.map((p) => p.session.location.toLowerCase()))

  // Preferred format (most common)
  const formatCounts: Record<string, number> = {}
  for (const p of sessionHistory) {
    formatCounts[p.session.format] = (formatCounts[p.session.format] ?? 0) + 1
  }
  const preferredFormat = Object.entries(formatCounts).sort((a, b) => b[1] - a[1])[0]?.[0]

  // Already-joined session IDs
  const joinedSessionIds = new Set(sessionHistory.map((p) => p.sessionId))

  // ── 2+3. Fetch sessions, registered tournament IDs, and inactive check in parallel ─

  const [openSessions, registeredTournamentIds] = await Promise.all([
    db.session.findMany({
      where: {
        status: { in: ["OPEN", "FULL"] },
        date: { gte: new Date() },
        id: { notIn: [...joinedSessionIds] },
      },
      select: {
        id: true,
        title: true,
        location: true,
        city: true,
        date: true,
        format: true,
        sport: true,
        maxPlayers: true,
        paymentType: true,
        quotaAmount: true,
        courtCost: true,
        _count: { select: { participants: true } },
        participants: {
          take: 8,
          select: { guestName: true, player: { select: { name: true, avatarUrl: true } } },
        },
      },
      orderBy: { date: "asc" },
      take: 20,
    }),
    db.tournamentRegistration
      .findMany({ where: { playerId }, select: { tournamentId: true } })
      .then((rows) => rows.map((r) => r.tournamentId)),
  ])

  const suggestedSessions: SuggestedSession[] = openSessions
    .map((s) => {
      const spotsLeft = s.maxPlayers - s._count.participants
      const familiarity: "known" | "new" = knownLocations.has(s.location.toLowerCase())
        ? "known"
        : "new"
      return { id: s.id, title: s.title, location: s.location, city: s.city, date: s.date,
               spotsLeft, maxPlayers: s.maxPlayers, format: s.format, sport: s.sport, familiarity,
               players: s.participants.map((p) => ({ name: p.player?.name ?? p.guestName ?? "?", avatarUrl: p.player?.avatarUrl ?? null })),
               price: joinPrice(s), creditCost: creditCost(s) }
    })
    // Rank: known > preferred format > open spots > date
    .sort((a, b) => {
      if (a.familiarity !== b.familiarity) return a.familiarity === "known" ? -1 : 1
      if (preferredFormat) {
        const aMatch = a.format === preferredFormat ? 1 : 0
        const bMatch = b.format === preferredFormat ? 1 : 0
        if (aMatch !== bMatch) return bMatch - aMatch
      }
      if (a.spotsLeft > 0 !== b.spotsLeft > 0) return a.spotsLeft > 0 ? -1 : 1
      return a.date.getTime() - b.date.getTime()
    })
    .slice(0, 3)

  // ── 3. Suggested tournaments ──────────────────────────────────────────────

  const openTournaments = await db.tournament.findMany({
    where: {
      status: "DRAFT",
      id: { notIn: registeredTournamentIds },
      date: { gte: new Date() },
    },
    select: {
      id: true,
      name: true,
      date: true,
      type: true,
      _count: { select: { registrations: true } },
    },
    orderBy: { date: "asc" },
    take: 5,
  })

  const suggestedTournaments: SuggestedTournament[] = openTournaments.map((t) => ({
    id: t.id,
    name: t.name,
    date: t.date,
    type: t.type,
    playerCount: t._count.registrations,
  }))

  // ── 4. Performance insight ────────────────────────────────────────────────

  let performanceInsight: PerformanceInsight | null = null

  // Regular matches count as playing too: checking tournament matches alone
  // told people with a full season of games that they had "never played".
  const recentSessionGames =
    recentMatches.length === 0
      ? await db.sessionParticipant.count({
          where: { playerId, session: { status: "COMPLETED", date: { gte: since(28) } } },
        })
      : 0

  if (recentMatches.length === 0 && recentSessionGames > 0) {
    performanceInsight = null
  } else if (recentMatches.length === 0) {
    // Nothing at all in 28 days — never played, or been away?
    const [lastMatch, anySession] = await Promise.all([
      db.matchPlayer.findFirst({
        where: { playerId, match: { isCompleted: true } },
        orderBy: { match: { updatedAt: "desc" } },
      }),
      db.sessionParticipant.findFirst({
        where: { playerId, session: { status: "COMPLETED" } },
        select: { id: true },
      }),
    ])
    if (!lastMatch && !anySession) {
      performanceInsight = { kind: "inactive", label: "Non hai ancora giocato — salta in campo! 🏐" }
    } else {
      performanceInsight = { kind: "inactive", label: "Nessuna partita nelle ultime 4 settimane — è ora di tornare! 🌟" }
    }
  } else {
    // Check win streak in the 5 most recent matches
    const recentResults = recentMatches.slice(0, 5).map((mp) => {
      const myTeam = mp.match.players.find((p) => p.playerId === playerId)?.team
      if (myTeam === undefined) return null
      const aScore = mp.match.teamAScore ?? 0
      const bScore = mp.match.teamBScore ?? 0
      return (myTeam === 0 ? aScore > bScore : bScore > aScore) ? "win" : "loss"
    }).filter(Boolean) as ("win" | "loss")[]

    const wins = recentResults.filter((r) => r === "win").length

    if (recentResults[0] === "win" && recentResults[1] === "win" && recentResults[2] === "win") {
      performanceInsight = {
        kind: "streak",
        label: `Sei in serie positiva: ${recentResults.filter((r) => r === "win").length} vittorie di fila! 🔥`,
      }
    } else if (wins >= 3) {
      performanceInsight = {
        kind: "improving",
        label: `In forma: ${wins}/${recentResults.length} vittorie recenti 💪`,
      }
    } else if (wins <= 1 && recentResults.length >= 3) {
      performanceInsight = {
        kind: "improving",
        label: `Momento difficile — continua ad allenarti, ci vuole perseveranza! 🎯`,
      }
    }
  }

  return { suggestedSessions, suggestedTournaments, performanceInsight }
}
