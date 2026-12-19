/**
 * Real photos for the post covers (Alex, 03/12/2026: «foto più vere», the AI ones were not liked).
 * photos-real.json lists free photos chosen by eye on Openverse (public domain, CC0 or CC BY:
 * no sponsor walls, no big logos), each with one topic tag:
 *   action, net, friends, sunset, court, ball.
 * A post takes the first unused photo whose tag fits its topic, it is saved in
 * work/photos-new/<slot id>.jpg (so render.mjs uses it like any new photo) and marked used with
 * the slot id: every photo goes out once, ever. The credit goes at the end of the caption
 * (required for CC BY, kind for the others).
 *
 * When Unsplash approves the app, its photos can be added to the same list.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, statSync } from "fs"
import { execFileSync } from "child_process"
import { join, dirname } from "path"
import { fileURLToPath } from "url"

const KIT = dirname(fileURLToPath(import.meta.url))
const LIST = join(KIT, "photos-real.json")

// Topic of each post format → tags in order of preference.
const TOPIC = {
  "fipav-weekend": ["action", "net"],
  "scopri-poster": ["friends", "action"],
  frase: ["sunset", "friends"],
  curiosita: ["court", "ball", "net", "action"],
  "glossario-poster": ["net", "action"],
}

const CACHE = join(KIT, "work", "real-cache")
const cachePath = (p) => join(CACHE, `${p.id}.jpg`)
const sleep = (s) => execFileSync("sleep", [String(s)])
/** Downloads a photo into work/real-cache, through Openverse first, then from its source. */
function fetchPhoto(p) {
  const f = cachePath(p)
  if (existsSync(f) && statSync(f).size > 20000) return true
  mkdirSync(CACHE, { recursive: true })
  for (let t = 0; t < 2; t++) {
    // Openverse serves the full-size image itself (Flickr refuses this machine with 429).
    const url = t === 0 ? `https://api.openverse.org/v1/images/${p.id}/thumb/?full_size=true&compressed=false` : p.url
    try { execFileSync("curl", ["-sSL", "--fail", "--max-time", "60", "-o", f, url], { stdio: "pipe" }); if (statSync(f).size > 20000) return true } catch { /* retry */ }
    sleep(5)
  }
  return false
}

const credit = (p) => {
  const who = (p.creator || "").trim()
  const site = p.source === "flickr" ? "Flickr" : p.source === "wikimedia" ? "Wikimedia Commons" : p.source
  if (!who) return `Foto: ${site}, pubblico dominio`
  return p.license === "by" ? `Foto: ${who} su ${site} (CC BY)` : `Foto: ${who} su ${site}`
}

/** The photo a slot takes: the first unused one whose tag fits its topic (no download, no write). */
function choose(slot, list) {
  const tags = TOPIC[slot.kind] ?? ["action", "net", "friends"]
  // curiosità rotates its first choice, so two curiosità in a row do not get the same kind of photo
  const k = (slot.week * 5 + ({ lun: 0, mer: 1, gio: 2, ven: 3, dom: 4 }[slot.day] ?? 0)) % tags.length
  const order = slot.kind === "curiosita" ? [...tags.slice(k), ...tags.slice(0, k)] : tags
  return order.map((t) => list.find((p) => !p.used && p.tag === t)).find(Boolean) ?? list.find((p) => !p.used)
}

/** A real photo for a post slot: { file, credit } or null when none is left for its topic. */
export function realPhoto(slot) {
  const list = JSON.parse(readFileSync(LIST, "utf8"))
  const file = join(KIT, "work", "photos-new", `${slot.id}.jpg`)
  const mine = list.find((p) => p.used === slot.id)
  if (mine && existsSync(file)) return { file, credit: credit(mine) }
  const pick = mine ?? choose(slot, list) // a fresh machine fetches the slot's own photo again
  if (!pick) return null
  if (!fetchPhoto(pick)) { console.error(`[realphoto] ${slot.id}: download non riuscito (${pick.id}), riprova più tardi`); return null }
  mkdirSync(dirname(file), { recursive: true })
  copyFileSync(cachePath(pick), file)
  if (!mine) { pick.used = slot.id; writeFileSync(LIST, JSON.stringify(list, null, 1)) }
  console.error(`[realphoto] ${slot.id}: ${pick.tag} ${pick.id}`)
  return { file, credit: credit(pick) }
}

/** Marks as used the photos of the posts already on Buffer ([{ id, kind, week, day }], in
 * publishing order) that this machine does not know yet: the nightly refill starts from the
 * committed list, and without this it would hand out again a photo already published. */
export function replayUsed(slots) {
  const list = JSON.parse(readFileSync(LIST, "utf8"))
  let changed = false
  for (const s of slots) {
    // A slot with its own photo (plan.mjs SPECIALS) never takes a real one.
    if (s.ownPhoto || list.some((p) => p.used === s.id)) continue
    const p = choose(s, list)
    if (p) { p.used = s.id; changed = true }
  }
  if (changed) writeFileSync(LIST, JSON.stringify(list, null, 1))
}

/** The credit of the photo a slot already uses, if it is a real one. */
export function creditFor(slotId) {
  const p = JSON.parse(readFileSync(LIST, "utf8")).find((x) => x.used === slotId)
  return p ? credit(p) : null
}

// node realphoto.mjs --prefetch: downloads every unused photo into the cache, slowly.
if (process.argv[2] === "--prefetch") {
  for (const p of JSON.parse(readFileSync(LIST, "utf8")).filter((x) => !x.used)) { console.log(p.id, fetchPhoto(p) ? "ok" : "NO"); sleep(7) }
}
