/**
 * «Poster» look of @sanderbeachvolley (Alex, 30/11/2026): like running-club event posters.
 * Photos with motion blur and heavy grain (muted film colour, sometimes black and white), big white brush lettering
 * (Caveat Brush, Permanent Marker for the loud words), halftone dots, small condensed
 * info blocks (Archivo Narrow), almost no colour: lime only as a small accent or as
 * the background of the FIPAV poster. Replaces the «bacheca» chat and the glow covers.
 *
 * Four formats: curiosita (Lo sapevi?), scopri (modalità Scopri), fipav (weekend of
 * FIPAV tournaments), frase (Frasi da rete, Thursday). Inner slides: infoPoster and
 * ctaPoster in the same look. Posts are 1080×1350.
 */
import { readFileSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"

const KIT = dirname(fileURLToPath(import.meta.url))
const font = (f) => `data:font/woff2;base64,${readFileSync(join(KIT, "fonts", f)).toString("base64")}`
const ICON = `data:image/png;base64,${readFileSync(join(KIT, "assets", "icon.png")).toString("base64")}`
const L = "#c6f736"
const INK = "#0b0b0b"
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const arr = (x) => (Array.isArray(x) ? x : [x]).filter((v) => v !== undefined && v !== null && v !== "")

const CSS = `
@font-face{font-family:Brush;src:url(${font("CaveatBrush.woff2")})}
@font-face{font-family:Mark;src:url(${font("PermanentMarker.woff2")})}
@font-face{font-family:Nar;src:url(${font("ArchivoNarrow700.woff2")});font-weight:700}
@font-face{font-family:Nar;src:url(${font("ArchivoNarrow400.woff2")});font-weight:400}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;position:relative;background:#111;color:#fff;font-family:Nar,sans-serif}
.B{font-family:Brush;line-height:.86;white-space:nowrap}
.M{font-family:Mark;line-height:.95;text-transform:uppercase;white-space:nowrap}
.n{font-weight:700;font-size:24px;letter-spacing:.06em;text-transform:uppercase;line-height:1.25}
.n4{font-weight:400;font-size:24px;letter-spacing:.02em;line-height:1.35}
.ph{position:absolute;inset:-40px;background-size:cover;background-position:center}
.grain{position:absolute;inset:0;opacity:.24;mix-blend-mode:overlay;pointer-events:none;z-index:60;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
.row{position:absolute;left:56px;right:56px;display:flex;justify-content:space-between;gap:24px}
.box{display:inline-block;padding:4px 16px 6px;font-family:Brush;line-height:1}
.ink{color:${INK}}
`
const FIT = `<script>window.__fit=()=>{document.querySelectorAll('[data-fit]').forEach(box=>{const max=+box.dataset.fit||1e9;const hs=[...box.querySelectorAll('.B,.M')];let g=60;const over=()=>box.scrollHeight>max||hs.some(h=>h.scrollWidth>box.clientWidth+2);while(over()&&g--)hs.forEach(h=>{h.style.fontSize=(parseFloat(getComputedStyle(h).fontSize)*.95)+'px'})})}</script>`
const SVG = `<svg width="0" height="0" style="position:absolute"><filter id="mb" x="-10%" y="0" width="120%" height="100%"><feGaussianBlur stdDeviation="26 0"/></filter></svg>`
const page = (body, bg = "#111") => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body style="background:${bg}">${SVG}${body}<div class="grain"></div>${FIT}</body></html>`

/**
 * Photo tones (Alex, 30/11/2026: «non sono sempre in bianco e nero»): like the moodboard,
 * most covers keep a muted film colour (warm sand, cold teal, natural), some are black and white.
 * render.mjs picks one per post with tone(); the cover and its closing slide share it.
 */
const TONES = {
  warm: { f: "saturate(.8) sepia(.28) contrast(1.15)", tint: "rgba(120,72,30,.22)" },
  teal: { f: "saturate(.7) contrast(1.18) hue-rotate(-6deg)", tint: "rgba(20,70,70,.28)" },
  natural: { f: "saturate(.92) contrast(1.1)", tint: "" },
  bw: { f: "grayscale(1) contrast(1.25)", tint: "" },
}
let TONE = "warm"
export const tone = (t) => { if (TONES[t]) TONE = t; return TONE }
export const TONE_NAMES = Object.keys(TONES)

/** The photo in the current tone, with a horizontal motion blur over it (shot at a slow shutter). */
const mono = (src, { dark = 0.62, streak = 0.55 } = {}) => {
  if (!src) return `<div style="position:absolute;inset:0;background:#141414"></div>`
  const t = TONES[TONE], b = TONE === "bw" ? dark : dark + 0.1
  return `<div class="ph" style="background-image:url(${src});filter:${t.f} brightness(${b})"></div>
<div class="ph" style="background-image:url(${src});filter:url(#mb) ${t.f} brightness(${b + 0.1});opacity:${streak};transform:translateX(-40px)"></div>
${t.tint ? `<div style="position:absolute;inset:0;background:${t.tint};mix-blend-mode:soft-light"></div>` : ""}
<div style="position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 45%,rgba(0,0,0,0) 40%,rgba(0,0,0,.65) 100%)"></div>`
}
/** Halftone: the photo in black and white seen through a dot screen, edges faded out. Works with any photo. */
const halftone = (src, pos, { dot = 11, bright = 1.1, inv = false } = {}) => src ? `<div style="position:absolute;${pos};-webkit-mask-image:radial-gradient(circle,#000 50%,transparent 58%),radial-gradient(ellipse 50% 50% at 50% 50%,#000 60%,transparent 100%);-webkit-mask-size:${dot}px ${dot}px,100% 100%;-webkit-mask-repeat:repeat,no-repeat;-webkit-mask-composite:source-in;mask-composite:intersect">
<div style="position:absolute;inset:0;background:url(${src}) center/cover;filter:grayscale(1) contrast(1.45) brightness(${bright})${inv ? " invert(1) contrast(1.3)" : ""}"></div></div>` : ""
const lines = (a, cls, size, extra = "") => arr(a).map((t) => `<div class="${cls}" style="font-size:${size}px;${extra}">${esc(t)}</div>`).join("")
const brand = (pos = "right:56px;bottom:52px", ink = false) => `<div style="position:absolute;${pos};display:flex;align-items:center;gap:12px"><img src="${ICON}" style="width:40px;height:40px;border-radius:9px"><span class="n${ink ? " ink" : ""}" style="font-size:22px">SANDER</span></div>`
const meta = (cols, top = 52, ink = false) => `<div class="row n${ink ? " ink" : ""}" style="top:${top}px;font-size:21px">${cols.map((c, i) => `<span style="text-align:${i === 0 ? "left" : i === cols.length - 1 ? "right" : "center"};max-width:${Math.floor(100 / cols.length) + 6}%">${c}</span>`).join("")}</div>`

// ─── Covers ──────────────────────────────────────────────────────────────────

/** Curiosità: «Lo sapevi?» over the blurred photo, one number or word in marker, a short explanation. */
export function curiosita({ n, big, line, text, img, label = "Curiosità", kicker = "Lo sapevi?" }) {
  return page(`${mono(img)}
${meta([`${esc(label)}<br>n. ${String(n).padStart(2, "0")}`, "Beach<br>volley", "Salvalo<br>per dopo"])}
<div class="B" style="position:absolute;left:52px;top:190px;font-size:150px;transform:rotate(-4deg);transform-origin:left">${esc(kicker)}</div>
<div data-fit="440" style="position:absolute;left:52px;right:52px;top:400px">${lines(big, "M", 250)}</div>
<div data-fit="140" style="position:absolute;left:58px;right:52px;top:820px">${lines(line, "B", 104, `color:${L}`)}</div>
<div class="n4" style="position:absolute;left:58px;width:620px;bottom:120px;font-size:30px">${esc(text)}</div>
<div class="row n" style="bottom:56px;font-size:21px;right:180px"><span>Swipe →</span></div>
${brand()}`)
}

/** Modalità Scopri: black poster, the players as halftone dots, brush title, info in the corners. */
export function scopri({ title, kicker, foot, info, img }) {
  return page(`<div style="position:absolute;inset:0;background:#0d0d0d"></div>
${halftone(img, "right:-60px;top:440px;width:720px;height:720px", { dot: 12, inv: true })}
${meta(["Scopri<br>su Sander", "Beach volley<br>2v2", "Gratis<br>18+"])}
<div class="B" style="position:absolute;left:52px;top:150px;font-size:70px;color:${L};transform:rotate(-3deg);transform-origin:left">${esc(kicker)}</div>
<div data-fit="330" style="position:absolute;left:52px;right:52px;top:240px">${lines(title, "B", 150)}</div>
<div class="n4" style="position:absolute;left:58px;width:440px;bottom:120px">${arr(info).map((t, i) => `<div style="${i === 0 ? "font-weight:700;text-transform:uppercase;letter-spacing:.06em" : ""}">${esc(t)}</div>`).join("")}</div>
<div class="M" style="position:absolute;right:56px;bottom:116px;font-size:46px;text-align:right;line-height:1.05">${arr(foot).map(esc).join("<br>")}</div>
${brand("left:56px;bottom:52px")}`)
}

/** FIPAV weekend: black poster, lime court lines, the players as halftone dots, the number in lime marker. */
export function fipav({ count, dates, cities, more, img, head = ["Weekend", "da torneo"] }) {
  const courts = `<div style="position:absolute;left:-80px;right:-80px;top:420px;height:600px;transform:rotate(-8deg);border-top:4px solid ${L};border-bottom:4px solid ${L};opacity:.85"><div style="position:absolute;left:0;right:0;top:50%;border-top:4px dashed ${L}"></div><div style="position:absolute;left:48%;top:0;bottom:0;border-left:4px solid ${L}"></div></div>`
  return page(`<div style="position:absolute;inset:0;background:#0d0d0d"></div>
${halftone(img, "left:-40px;right:-40px;top:360px;height:700px", { dot: 10, bright: 1.25 })}
${courts}
${meta([dates, `${esc(count)} tornei<br>Tutta Italia`, "Calendario<br>FIPAV"])}
<div data-fit="330" style="position:absolute;left:46px;right:46px;top:140px">${lines(head, "B", 170)}</div>
<div class="M" style="position:absolute;right:50px;top:820px;font-size:300px;line-height:.8;color:${L}">${esc(count)}</div>
<div class="n" style="position:absolute;left:56px;bottom:120px;width:600px;font-size:24px">${cities.slice(0, 5).map(esc).join(" · ")}${more > 0 ? ` · +${more}` : ""}</div>
<div class="row n" style="bottom:56px;font-size:21px;right:180px"><span>Fonte: FIPAV · Swipe →</span></div>
${brand()}`)
}

/** Frasi da rete: the line in big brush over the blurred photo, two small boxed labels. */
export function frase({ n, d, h, img }) {
  return page(`${mono(img, { dark: 0.55 })}
<div style="position:absolute;left:52px;top:56px;display:flex;gap:12px;transform:rotate(-2deg)"><span class="box" style="background:#fff;color:${INK};font-size:44px">Frasi da rete</span><span class="box" style="background:${L};color:${INK};font-size:44px">n. ${String(n).padStart(2, "0")}</span></div>
<div data-fit="760" style="position:absolute;left:52px;right:52px;top:250px">${lines(d, "B", 170)}<div style="margin-top:22px">${lines(h, "B", 130, `color:${L}`)}</div></div>
<div class="row n" style="bottom:56px;font-size:21px;right:180px"><span>Ogni giovedì · Salvala</span></div>
${brand()}`)
}

// ─── Inner slides ────────────────────────────────────────────────────────────

/** Info poster: brush title, then a list in condensed type, the photo as a halftone strip. */
export function infoPoster({ kicker, title, items, note, img }) {
  return page(`<div style="position:absolute;inset:0;background:#0d0d0d"></div>
${halftone(img, "left:0;right:0;bottom:0;height:430px", { dot: 10 })}
<div style="position:absolute;left:0;right:0;bottom:0;height:430px;background:linear-gradient(180deg,#0d0d0d 0%,rgba(13,13,13,0) 45%)"></div>
${meta([esc(kicker), "", "Sander"])}
<div data-fit="300" style="position:absolute;left:52px;right:52px;top:130px">${lines(title, "B", 150)}</div>
<div style="position:absolute;left:58px;right:58px;top:470px">${arr(items).map((t, i) => `<div style="display:flex;gap:26px;align-items:baseline;padding:20px 0;border-top:2px solid rgba(255,255,255,.18)"><span class="M" style="font-size:44px;color:${L};width:60px">${i + 1}</span><span class="n4" style="font-size:36px;font-weight:700;white-space:normal">${esc(t)}</span></div>`).join("")}${note ? `<div class="n" style="padding-top:22px;border-top:2px solid rgba(255,255,255,.18);font-size:21px;opacity:.75">${esc(note)}</div>` : ""}</div>
${brand()}`)
}

/** Closing poster: blurred photo, brush title, the app in a small condensed footer. */
export function ctaPoster({ title, img }) {
  return page(`${mono(img, { dark: 0.5, streak: 0.7 })}
${meta(["Beach volley<br>2v2", "App<br>gratis", "Link<br>in bio"])}
<div data-fit="520" style="position:absolute;left:52px;right:52px;top:420px;text-align:center">${lines(title, "B", 190)}</div>
<div style="position:absolute;left:56px;right:56px;bottom:120px;border-top:2px solid rgba(255,255,255,.4)"></div>
<div class="row n" style="bottom:56px;font-size:22px;align-items:center"><span style="display:flex;align-items:center;gap:14px"><img src="${ICON}" style="width:46px;height:46px;border-radius:10px">Scarica Sander</span><span>App Store · Google Play</span></div>`)
}
