// Demo data for the app screens in screens/ (no real people). Dates are always
// computed from today, so the screens can be retaken at any time.
// Wipes the database first: refuses anything but localhost.
import pg from "pg"
import bcrypt from "bcryptjs"

const url = process.env.DATABASE_URL ?? ""
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  console.error("screens seed: DATABASE_URL must point to localhost")
  process.exit(1)
}
const c = new pg.Client({ connectionString: url })
await c.connect()

/** Inserts a row. Prisma timestamps have no zone and hold UTC: dates go in as ISO. */
async function put(table, row) {
  const k = Object.keys(row)
  await c.query(`INSERT INTO ${table} (${k.map((x) => `"${x}"`).join(",")}) VALUES (${k.map((_, i) => `$${i + 1}`).join(",")})`, Object.values(row).map((v) => (v instanceof Date ? v.toISOString() : v)))
}
const NOW = new Date()
/** Today + n days at h:m, Italian time (run with TZ=Europe/Rome). */
const day = (n, h = 18, m = 0) => { const d = new Date(NOW); d.setDate(d.getDate() + n); d.setHours(h, m, 0, 0); return d }
const ago = (min) => new Date(NOW.getTime() - min * 60_000)
/** Days from today to the Saturday that is at least n days away. */
const saturday = (n) => { let d = n; while (day(d).getDay() !== 6) d++; return d }

await c.query("TRUNCATE users, players, tournaments, fipav_events RESTART IDENTITY CASCADE")
const hash = await bcrypt.hash("sander123", 10)

// id, name, surname, city, role, gender, rating, won, lost
const PEOPLE = [
  ["me", "Marco", "Bassi", "Rimini", "DEFENDER", "Uomo", 1612, 15, 9],
  ["giorgia", "Giorgia", "Riva", "Rimini", "DEFENDER", "Donna", 1689, 21, 7],
  ["andrea", "Andrea", "Fontana", "Rimini", "BLOCKER", "Uomo", 1654, 18, 8],
  ["elena", "Elena", "Galli", "Rimini", "DEFENDER", "Donna", 1650, 17, 9],
  ["chiara", "Chiara", "Neri", "Riccione", "DEFENDER", "Donna", 1620, 15, 8],
  ["sara", "Sara", "Pini", "Riccione", "DEFENDER", "Donna", 1592, 14, 10],
  ["davide", "Davide", "Villa", "Rimini", "BLOCKER", "Uomo", 1573, 13, 11],
  ["luca", "Luca", "Moretti", "Rimini", "BLOCKER", "Uomo", 1558, 12, 10],
  ["matteo", "Matteo", "Conti", "Cattolica", "BLOCKER", "Uomo", 1541, 11, 10],
  ["marta", "Marta", "Leoni", "Rimini", "DEFENDER", "Donna", 1527, 10, 10],
  ["filippo", "Filippo", "Serra", "Riccione", "BLOCKER", "Uomo", 1510, 9, 10],
]
const PROMPTS = [["best_shot", "La diagonale stretta"], ["partner_who", "Ride anche sul 20 pari"], ["after_match", "Spritz al bagno"]]
for (const [id, first, last, city, role, gender, rating, won, lost] of PEOPLE) {
  await put("users", { id: `u_${id}`, name: `${first} ${last}`, email: `${id}@e2e.local`, password: hash })
  await put("players", {
    id, updatedAt: NOW, name: `${first} ${last}`, firstName: first, lastName: last, homeCity: city, preferredRole: role, gender,
    birthDate: "1998-05-20", userId: `u_${id}`, glickoRating: rating, glickoRD: 70, matchesWon: won, matchesLost: lost,
    winRatePct: Math.round((won / (won + lost)) * 100), sessionsPlayed: won + lost, avatarUrl: `/demo-faces/${id === "me" ? "marco" : id}-1.webp`,
    level: 3, xp: 640,
  })
  await put("player_photos", { id: `ph_${id}`, playerId: id, url: `/demo-faces/${id === "me" ? "marco" : id}-1.webp`, position: 0 })
  for (const [i, [promptKey, answer]] of PROMPTS.entries()) await put("player_prompts", { id: `pr_${id}_${i}`, playerId: id, promptKey, answer, position: i, updatedAt: NOW })
  await put("discover_profiles", { playerId: id, updatedAt: NOW, readyAt: NOW })
}

// ── Matches: two to come, the rest played ────────────────────────────────────
async function match(id, title, location, city, date, status, players, sets = [], sport = "BEACH") {
  await put("sessions", {
    id, updatedAt: date < NOW ? date : NOW, createdAt: ago(60 * 24 * 40), organizerId: players[0], title, location, city, date, maxPlayers: 4, status, sport,
    ...(status === "COMPLETED" ? { scoreSubmittedById: players[0], scoreSubmittedAt: date, scoreConfirmedAt: date } : {}),
  })
  for (const [i, playerId] of players.entries()) await put("session_participants", { id: `${id}_${i}`, sessionId: id, playerId, team: i < 2 ? 0 : 1 })
  for (const [i, [teamAScore, teamBScore]] of sets.entries()) await put("session_sets", { id: `${id}_s${i}`, sessionId: id, setNumber: i + 1, teamAScore, teamBScore })
}
await match("s1", "2v2 al 30", "Bagno 30", "Rimini", day(2, 18, 30), "FULL", ["me", "giorgia", "andrea", "elena"])
await match("s2", "Cerchiamo il quarto", "Bagno 26", "Rimini", day(1, 19), "OPEN", ["luca", "sara", "marta"])
await match("s3", "Sabbia indoor", "Beach Arena", "Riccione", day(3, 20), "OPEN", ["chiara", "filippo"])
await match("s4", "2v2 livello medio", "Bagno 62", "Rimini", day(4, 18), "OPEN", ["davide", "giorgia", "matteo"])
await match("d1", "Doppio serale", "Padel Club Rimini", "Rimini", day(1, 20), "OPEN", ["andrea", "chiara", "luca"], [], "PADEL")
await match("d2", "Livello intermedio", "Circolo Riviera", "Riccione", day(2, 19), "OPEN", ["elena", "matteo"], [], "PADEL")
await match("d3", "Doppio misto", "Padel Club Rimini", "Rimini", day(3, 18, 30), "OPEN", ["sara", "davide", "marta"], [], "PADEL")
const PLAYED = [
  [1, "2v2 al 26", "Bagno 26", ["me", "luca", "andrea", "sara"], [[21, 17], [18, 21], [15, 12]]],
  [5, "2v2 al tramonto", "Bagno 30", ["me", "giorgia", "davide", "elena"], [[21, 19], [21, 16]]],
  [8, "Allenamento 2v2", "Bagno 42", ["me", "marta", "chiara", "matteo"], [[17, 21], [19, 21]]],
  [12, "Rivincita", "Bagno 60", ["me", "luca", "andrea", "giorgia"], [[21, 18], [21, 19]]],
  [15, "Sabbia indoor", "Beach Arena", ["me", "elena", "filippo", "sara"], [[21, 14], [21, 17]]],
  [19, "2v2 al 42", "Bagno 42", ["me", "giorgia", "davide", "chiara"], [[19, 21], [21, 18], [13, 15]]],
  [22, "2v2 classico", "Bagno 30", ["me", "giorgia", "luca", "marta"], [[21, 15], [21, 19]]],
]
for (const [n, title, loc, players, sets] of PLAYED) await match(`p${n}`, title, loc, loc === "Beach Arena" ? "Riccione" : "Rimini", day(-n, 18, 30), "COMPLETED", players, sets)

// ── Tournaments ──────────────────────────────────────────────────────────────
async function tournament(id, name, inDays, row, players) {
  await put("tournaments", { id, name, updatedAt: NOW, date: day(inDays, 10), type: "BRACKETS", ...row })
  for (const playerId of players) await put("tournament_registrations", { id: `${id}_${playerId}`, tournamentId: id, playerId, paymentStatus: "PAID" })
}
const all = PEOPLE.map((p) => p[0]).filter((id) => id !== "me")
const t1 = saturday(14), t2 = saturday(28)
await tournament("t1", "Sabbia d'Inverno 2v2", t1, { location: "Beach Arena Indoor · Milano", priceCents: 1500, gender: "Misto", skillLevel: "Open", maxTeams: 12, isOpenForRegistration: true, registrationDeadline: day(t1 - 4, 20) }, all.slice(0, 10))
await tournament("t2", "Winter Cup 2v2", t2, { location: "Sabbia Indoor · Bologna", priceCents: 2000, gender: "Maschile", skillLevel: "B/C", maxTeams: 16, isOpenForRegistration: true, registrationDeadline: day(t2 - 4, 20) }, all.slice(4, 10))

// The «Su SANDER | Calendario FIPAV» switch shows only when FIPAV data exists.
await put("fipav_events", { code: "DEMO1", season: day(t1).getFullYear(), gender: "M", girone: "A", category: "Serie Beach", city: "Milano", region: "Lombardia", startDate: day(t1), endDate: day(t1 + 1), path: "/demo", updatedAt: NOW })

// ── Chats ────────────────────────────────────────────────────────────────────
async function thread(id, row, players, messages) {
  const last = messages.at(-1)
  await put("chat_threads", { id, updatedAt: ago(last[0]), lastMessageAt: ago(last[0]), ...row })
  for (const p of players) await put("chat_participants", { id: `${id}_${p}`, threadId: id, playerId: p, lastReadAt: p === "me" && row.unread !== true ? NOW : null })
  for (const [i, [min, senderId, body]] of messages.entries()) await put("chat_messages", { id: `${id}_m${i}`, threadId: id, senderId, body, createdAt: ago(min) })
}
const dm = (p) => ({ kind: "DM", dmKey: ["me", p].sort().join(":") })
await thread("c1", { kind: "SESSION", sessionId: "s1" }, ["me", "giorgia", "andrea", "elena"], [[26, "giorgia", "Io porto il pallone"], [11, "andrea", "18:30 al 30, campo due"], [4, "elena", "Perfetto, ci siamo tutti e 4"]])
await c.query(`UPDATE chat_participants SET "lastReadAt" = $1 WHERE id = 'c1_me'`, [ago(20).toISOString()])
await thread("c2", dm("giorgia"), ["me", "giorgia"], [[22, "giorgia", "Ti va una rivincita domenica?"]])
await c.query(`UPDATE chat_participants SET "lastReadAt" = $1 WHERE id = 'c2_me'`, [ago(60).toISOString()])
await thread("c3", dm("andrea"), ["me", "andrea"], [[125, "andrea", "Grande partita ieri, 15-12 al terzo!"]])
await thread("c4", { kind: "GROUP", name: "Torneo Sabbia d'Inverno", createdById: "chiara" }, ["me", "chiara", "luca"], [[310, "chiara", "Iscritti! Ci vediamo in campo"]])
await thread("c5", dm("sara"), ["me", "sara"], [[1500, "sara", "Allenamento a due confermato"]])

await put("player_swipes", { id: "sw1", fromId: "chiara", toId: "me", liked: true, target: "PROMPT", targetId: "pr_me_0", targetLabel: "Il mio colpo migliore è… La diagonale stretta", comment: "Giochiamo sabato?", isAce: true })

console.log("screens seed ok")
await c.end()
