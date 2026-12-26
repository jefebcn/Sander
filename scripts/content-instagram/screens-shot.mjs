// Retakes the app screens in screens/ (390×844 @2x) from a local app filled by
// screens-seed.mjs. Usage: BASE_URL=http://localhost:3123 CHROME=… node screens-shot.mjs [name…]
import { mkdir } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
const { chromium } = await import(process.env.PLAYWRIGHT ?? "playwright")

const BASE = process.env.BASE_URL ?? "http://localhost:3123"
if (!/\/\/(localhost|127\.0\.0\.1)[:/]/.test(`${BASE}/`)) throw new Error("screens: BASE_URL must be localhost")
const OUT = process.env.OUT ?? join(dirname(fileURLToPath(import.meta.url)), "screens")
await mkdir(OUT, { recursive: true })

// name → [path, sport, where]. «fipav» is the public calendar of the live site.
const SCREENS = {
  home: ["/"], partite: ["/sessions"], scopri: ["/scopri"], crea: ["/sessions/new"], chat: ["/messaggi"],
  classifica: ["/players"], storico: ["/profile?tab=attivita"], tornei: ["/tournaments?fonte=sander"], torneo: ["/tournaments/t1"],
  "padel-partite": ["/sessions", "PADEL"], fipav: ["https://www.sanderbv.it/tournaments/fipav"],
}
const only = process.argv.slice(2)
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {})
const device = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "it-IT", timezoneId: "Europe/Rome", colorScheme: "dark" }
async function context(storageState) {
  const ctx = await browser.newContext({ ...device, storageState })
  await ctx.addInitScript(() => {
    for (const [k, v] of [["cookie_consent", "accepted"], ["pwa_install_dismissed", "1"], ["sander_onboarded", "1"], ["sander_has_profile", "1"], ["sander_level_celebrated", "99"], ["scopri-welcome-v1", "1"]]) localStorage.setItem(k, v)
  })
  return ctx
}
const login = await context()
const p = await login.newPage()
await p.goto(`${BASE}/auth/signin`, { waitUntil: "networkidle" })
await p.fill('input[type="email"]', "me@e2e.local")
await p.fill('input[type="password"]', "sander123")
await p.click('button[type="submit"]')
await p.waitForURL((u) => !u.pathname.startsWith("/auth"), { timeout: 30_000 })
const signedIn = await login.storageState()

async function take([name, [path, sport = "BEACH"]]) {
  const ctx = await context(signedIn)
  await ctx.addCookies([{ name: "sander_sport", value: sport, url: BASE }])
  const page = await ctx.newPage()
  await page.goto(path.startsWith("http") ? path : BASE + path, { waitUntil: "load" })
  await page.waitForTimeout(2500)
  await page.screenshot({ path: join(OUT, `${name}.jpg`), type: "jpeg", quality: 88 })
  console.log(name, new URL(page.url()).pathname)
  await ctx.close()
}
// Four at a time: fast, without choking the local app.
const queue = Object.entries(SCREENS).filter(([name]) => !only.length || only.includes(name))
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await take(queue.shift()) }))
await browser.close()
