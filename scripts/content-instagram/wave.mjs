/**
 * «Wave» look of @sanderbeachvolley (Alex, 03/12/2026): street posters pasted on a wall.
 * Crumpled paper, one thick SANDER-lime ribbon that sweeps across the page, heavy italic
 * capitals (Archivo, with an outlined echo of the key word), the photo cut into a soft
 * blob with a thin contour, the SANDER crest in a corner. Replaces the running-club
 * poster look (poster.mjs) with the same functions, so render.mjs only swaps the import.
 *
 * Three grounds rotate (SANDER colours): dark (nero + lime ribbon), lime (lime + nero
 * ribbon), cream (bianco + lime ribbon). tone() picks the cover ground; the inner
 * slides take the next ones, so a carousel never shows the same ground twice in a row.
 * Posts are 1080×1350.
 */
import { readFileSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"

const KIT = dirname(fileURLToPath(import.meta.url))
const font = (f) => `data:font/woff2;base64,${readFileSync(join(KIT, "fonts", f)).toString("base64")}`
const LOGO = `data:image/png;base64,${readFileSync(join(KIT, "assets", "logo.png")).toString("base64")}`
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const arr = (x) => (Array.isArray(x) ? x : [x]).filter((v) => v !== undefined && v !== null && v !== "")

// SANDER colours (src/app/globals.css): accent lime, nero, bianco.
const LIME = "#c6f736", NERO = "#1a1b1e", CREAM = "#efece4"
const GROUNDS = {
  dark: { bg: NERO, rib: LIME, ink: "#fff", hi: LIME, logo: "" },
  lime: { bg: LIME, rib: NERO, ink: NERO, hi: NERO, logo: "brightness(0)" },
  cream: { bg: CREAM, rib: LIME, ink: NERO, hi: NERO, logo: "brightness(0)" },
}
export const TONE_NAMES = Object.keys(GROUNDS)
let TONE = "dark"
export const tone = (t) => { if (GROUNDS[t]) TONE = t; return TONE }
const next = (k = 1) => TONE_NAMES[(TONE_NAMES.indexOf(TONE) + k) % TONE_NAMES.length]

let SEED = 1
const seedOf = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 997; return h + 1 }

const CSS = `
@font-face{font-family:Arc;src:url(${font("ArchivoItalic.woff2")});font-style:italic;font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Arc;src:url(${font("Archivo.woff2")});font-style:normal;font-weight:100 900;font-stretch:62% 125%}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1080px;height:1350px;overflow:hidden;position:relative;font-family:Arc,sans-serif}
.H{font-style:italic;font-weight:900;font-stretch:100%;text-transform:uppercase;line-height:.86;letter-spacing:-.015em;white-space:nowrap}
.O{-webkit-text-stroke-width:3px}
.s{font-weight:700;font-size:24px;letter-spacing:.04em;text-transform:uppercase;line-height:1.2}
.si{font-style:italic;font-weight:800;font-size:26px;text-transform:uppercase;line-height:1.1}
.p{font-weight:500;font-size:30px;line-height:1.3}
.L{position:absolute;inset:0;pointer-events:none}
`
// Shrinks the headlines in a [data-fit] box until they fit its width and its max height.
const FIT = `<script>window.__fit=()=>{document.querySelectorAll('[data-fit]').forEach(box=>{const max=+box.dataset.fit||1e9;const hs=[...box.querySelectorAll('.H')];let g=60;const over=()=>box.scrollHeight>max||hs.some(h=>h.scrollWidth>box.clientWidth+2);while(over()&&g--)hs.forEach(h=>{h.style.fontSize=(parseFloat(getComputedStyle(h).fontSize)*.95)+'px'})})}</script>`

/** Crumpled paper: soft folds lit from the top left, plus a fine grain. */
const paper = (g) => {
  const light = g === "dark" ? 0.5 : 0.6
  return `<div class="L" style="z-index:50;mix-blend-mode:${g === "dark" ? "screen" : "multiply"};opacity:${g === "dark" ? 0.16 : 0.5};background-image:url(&quot;data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='1080' height='1350'><filter id='w'><feTurbulence type='fractalNoise' baseFrequency='.0045 .007' numOctaves='5' seed='${SEED}'/><feDiffuseLighting lighting-color='white' surfaceScale='9' diffuseConstant='${light + 0.6}'><feDistantLight azimuth='225' elevation='42'/></feDiffuseLighting></filter><rect width='100%' height='100%' filter='url(%23w)'/></svg>&quot;)"></div>
<div class="L" style="z-index:51;opacity:.18;mix-blend-mode:overlay;background-image:url(&quot;data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>&quot;)"></div>`
}

const page = (g, body) => {
  const G = GROUNDS[g]
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body style="background:${G.bg};color:${G.ink}">${body}${paper(g)}${FIT}</body></html>`
}

/** The ribbon: one thick stroke with round ends, path in page coordinates (1080×1350). */
const ribbon = (g, d, { w = 150, z = 1, op = 1 } = {}) => `<svg class="L" style="z-index:${z};opacity:${op}" viewBox="0 0 1080 1350"><path d="${d}" fill="none" stroke="${GROUNDS[g].rib}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const RIB = {
  // big S from the top right to the bottom left
  s: "M1180,140 C860,40 640,260 760,470 C880,680 1060,760 860,960 C660,1160 300,1000 120,1180 C40,1260 -20,1300 -120,1290",
  // loop through the middle, like a lace
  loop: "M-120,1000 C200,1080 420,1180 640,1040 C900,880 820,620 620,660 C400,700 520,980 820,1060 C1000,1110 1120,1060 1200,1000",
  // sweep along the bottom and up the right edge
  sweep: "M-120,1210 C200,1100 520,1260 760,1120 C980,990 900,760 1040,600 C1100,530 1160,520 1200,520",
  // wave across the top
  top: "M-120,330 C120,140 360,120 520,260 C700,420 900,380 1000,200 C1040,130 1100,80 1200,70",
  // diagonal swoosh behind the title
  corner: "M640,-120 C600,160 980,200 960,460 C950,600 1060,660 1200,620",
  diag: "M-120,760 C180,640 300,420 560,470 C820,520 760,860 1000,880 C1080,886 1140,860 1200,820",
}

/** The photo cut into a soft blob, with a thin contour slightly off the edge. */
const BLOBS = [
  "M.1,.16 C.24,-.02 .62,.02 .84,.1 C1.02,.17 1.01,.48 .95,.68 C.88,.9 .64,1.01 .4,.97 C.15,.93 -.02,.74 .02,.5 C.04,.34 .03,.26 .1,.16Z",
  "M.18,.05 C.4,-.03 .78,.0 .92,.18 C1.03,.33 .96,.55 .98,.74 C1.0,.92 .8,1.0 .55,.98 C.3,.96 .06,.95 .02,.72 C-.02,.5 .06,.4 .04,.26 C.03,.15 .1,.08 .18,.05Z",
  "M.22,.02 C.5,-.02 .86,.04 .96,.3 C1.04,.52 .9,.62 .94,.8 C.98,.98 .7,1.02 .46,.97 C.2,.92 .0,.84 .03,.56 C.05,.36 .0,.2 .08,.1 C.12,.05 .16,.03 .22,.02Z",
]
let blobN = 0
const blob = (g, src, pos, { shape = 0, ring = true, sat = 1 } = {}) => {
  if (!src) return ""
  const id = `b${blobN++}`, d = BLOBS[shape % BLOBS.length]
  return `<svg width="0" height="0" style="position:absolute"><clipPath id="${id}" clipPathUnits="objectBoundingBox"><path d="${d}"/></clipPath></svg>
<div style="position:absolute;${pos};z-index:3">
${ring ? `<svg style="position:absolute;inset:-22px;width:calc(100% + 44px);height:calc(100% + 44px);overflow:visible" viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="${GROUNDS[g].ink}" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>` : ""}
<div style="position:absolute;inset:0;clip-path:url(#${id});background:url(${src}) center/cover;filter:saturate(${sat}) contrast(1.06)"></div></div>`
}

const crest = (g, pos = "right:50px;bottom:44px", h = 150) => `<img src="${LOGO}" style="position:absolute;${pos};height:${h}px;z-index:40;filter:${GROUNDS[g].logo}">`
const vert = (text, pos = "left:44px;bottom:70px") => `<div class="s" style="position:absolute;${pos};transform:rotate(-90deg);transform-origin:left bottom;white-space:nowrap;font-size:20px;letter-spacing:.14em;z-index:30;translate:24px 0">${esc(text)}</div>`
/** A short bold arrow pointing up-left (↖) or down-right (↘), drawn as a stroke. */
const arrow = (color, pos, dir = "ul", s = 64) => `<svg style="position:absolute;${pos};width:${s}px;height:${s}px;z-index:30" viewBox="0 0 10 10"><path d="${dir === "ul" ? "M8.5,8.5 L2,2 M2,7 L2,2 L7,2" : "M1.5,1.5 L8,8 M8,3 L8,8 L3,8"}" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="square"/></svg>`
const lines = (a, size, extra = "", cls = "H") => arr(a).map((t) => `<div class="${cls}" style="font-size:${size}px;${extra}">${esc(t)}</div>`).join("")
/** Headline with the last line repeated in outline right under it («HOY / HOY»). */
const echo = (a, size, color, extra = "") => {
  const L = arr(a)
  return `${lines(L, size, `color:${color};${extra}`)}<div class="H O" style="font-size:${size}px;color:transparent;-webkit-text-stroke-color:${color};${extra}">${esc(L[L.length - 1])}</div>`
}

// ─── Covers ──────────────────────────────────────────────────────────────────

/** Curiosità: «Lo sapevi?», one huge number or word with its outline echo, photo blob, short text. */
export function curiosita({ n, big, line, text, img, label = "Curiosità", kicker = "Lo sapevi?" }) {
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(big + n)
  return page(g, `${ribbon(g, RIB.sweep, { w: 160 })}
${blob(g, img, "right:60px;top:560px;width:500px;height:560px", { shape: n })}
<div class="si" style="position:absolute;left:64px;top:64px;z-index:10">${esc(label)} · n. ${String(n).padStart(2, "0")}</div>
${arrow(G.hi, "right:64px;top:56px", "ul", 58)}
<div data-fit="240" style="position:absolute;left:58px;right:60px;top:120px;z-index:10">${lines(kicker, 130, `color:${G.ink}`)}</div>
<div data-fit="330" style="position:absolute;left:52px;right:60px;top:262px;z-index:10">${echo(big, 190, G.hi)}</div>
<div data-fit="130" style="position:absolute;left:62px;width:450px;top:640px;z-index:10">${lines(line, 60, `color:${G.ink};white-space:normal`)}</div>
<div class="p" style="position:absolute;left:64px;width:440px;top:800px;z-index:10;font-size:27px">${esc(text)}</div>
<div class="si" style="position:absolute;left:64px;bottom:64px;z-index:10;font-size:24px">Salvalo · Swipe</div>
${crest(g, "right:50px;bottom:40px", 140)}`)
}

/** Modalità Scopri: photo blob on top wrapped by the ribbon, title in heavy italic, small info list. */
export function scopri({ title, kicker, foot, info, img }) {
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(arr(title).join())
  return page(g, `${ribbon(g, RIB.top, { w: 150, z: 4 })}
${blob(g, img, "left:150px;top:70px;width:800px;height:560px", { shape: 1 })}
<div class="si" style="position:absolute;left:64px;top:660px;z-index:10;color:${G.hi}">${esc(kicker)} · 18+</div>
<div data-fit="330" style="position:absolute;left:58px;right:60px;top:706px;z-index:10">${lines(title, 112, `color:${G.ink}`)}</div>
<div style="position:absolute;left:64px;width:560px;top:1060px;z-index:10">${arr(info).map((t, i) => `<div class="${i ? "p" : "si"}" style="font-size:${i ? 24 : 24}px;line-height:1.3">${i ? "· " : ""}${esc(t)}</div>`).join("")}</div>
${crest(g, "right:50px;bottom:44px", 160)}
${vert("Beach volley · 2v2 · Gratis", "left:40px;top:600px")}`)
}

/** FIPAV weekend: «Weekend da torneo», the count with its outline echo, cities, ribbon underneath. */
export function fipav({ count, dates, cities, more, img, head = ["Weekend", "da torneo"] }) {
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(dates + count)
  return page(g, `${ribbon(g, RIB.s, { w: 165 })}
${blob(g, img, "right:70px;top:430px;width:440px;height:500px", { shape: 2 })}
<div class="si" style="position:absolute;left:64px;top:64px;z-index:10">Calendario FIPAV · ${dates.replace(/<br>/g, " ")}</div>
<div data-fit="250" style="position:absolute;left:58px;right:60px;top:116px;z-index:10">${echo(head, 120, G.hi)}</div>
<div style="position:absolute;left:58px;top:470px;z-index:10;display:flex;align-items:flex-end;gap:18px"><div class="H" style="font-size:330px;line-height:.8;color:${G.ink}">${esc(count)}</div>${arrow(G.hi, "position:relative", "ul", 70)}</div>
<div class="H" style="position:absolute;left:62px;top:760px;font-size:110px;z-index:10;color:${G.ink}">Tornei</div>
<div class="s" style="position:absolute;left:64px;width:520px;top:900px;z-index:10;font-size:26px;line-height:1.35">${cities.slice(0, 5).map(esc).join(" · ")}${more > 0 ? ` · +${more}` : ""}</div>
<div class="si" style="position:absolute;left:64px;bottom:64px;z-index:10;font-size:22px">Fonte: FIPAV · Swipe</div>
${crest(g, "right:50px;bottom:44px", 150)}`)
}

/** Frasi da rete: the line huge in italic capitals, the punch line in the accent, a small round photo. */
export function frase({ n, d, h, img }) {
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(arr(d).join() + n)
  return page(g, `${ribbon(g, RIB.loop, { w: 150 })}
<div class="si" style="position:absolute;left:64px;top:64px;z-index:10">Frasi da rete · n. ${String(n).padStart(2, "0")}</div>
${arrow(G.hi, "right:64px;top:56px", "ul", 58)}
<div data-fit="600" style="position:absolute;left:58px;right:70px;top:140px;z-index:10">${lines(d, 160, `color:${G.ink}`)}<div style="height:30px"></div>${lines(h, 80, `color:${G.hi}`)}</div>
${blob(g, img, "right:70px;top:760px;width:300px;height:300px", { shape: 0 })}
<div class="si" style="position:absolute;left:64px;bottom:64px;z-index:10;font-size:22px">Ogni giovedì · Salvala</div>
${crest(g, "right:50px;bottom:44px", 130)}`)
}

// ─── Inner slides ────────────────────────────────────────────────────────────

/** Info slide (next ground): title with echo, numbered list, ribbon in the corner. */
export function infoPoster({ kicker, title, items, note, img }) {
  const g = next(1), G = GROUNDS[g]; SEED = seedOf(arr(items).join())
  void img
  return page(g, `${ribbon(g, RIB.diag.replace("M-120,760", "M-120,1250").replace(/C180,640 300,420 560,470 C820,520 760,860 1000,880/, "C200,1180 380,1320 640,1250 C880,1185 960,1060 1060,1060"), { w: 130 })}
<div class="si" style="position:absolute;left:64px;top:64px;z-index:10;color:${G.hi}">${esc(kicker)}</div>
<div data-fit="230" style="position:absolute;left:58px;right:60px;top:116px;z-index:10">${echo(title, 120, G.ink)}</div>
<div style="position:absolute;left:64px;right:64px;top:440px;z-index:10">${arr(items).map((t, i) => `<div style="display:flex;gap:26px;align-items:baseline;padding:30px 0;border-top:3px solid ${G.ink}">
<span class="H" style="font-size:72px;width:80px;color:${G.hi === G.ink ? G.ink : G.hi}">${i + 1}</span><span class="p" style="font-weight:700;font-size:40px">${esc(t)}</span></div>`).join("")}
${note ? `<div class="s" style="padding-top:20px;border-top:3px solid ${G.ink};font-size:21px;opacity:.8">${esc(note)}</div>` : ""}</div>
${crest(g, "right:50px;bottom:44px", 130)}`)
}

/** Closing slide (next-but-one ground): photo blob, title, «Scarica Sander · Link in bio». */
export function ctaPoster({ title, img }) {
  const g = next(2), G = GROUNDS[g]; SEED = seedOf(arr(title).join() + g)
  return page(g, `${ribbon(g, RIB.corner, { w: 150 })}
${blob(g, img, "left:70px;top:90px;width:560px;height:620px", { shape: 1 })}

<div data-fit="300" style="position:absolute;left:58px;right:60px;top:770px;z-index:10">${lines(title, 120, `color:${G.ink}`)}</div>
<div class="si" style="position:absolute;left:64px;bottom:120px;z-index:10;font-size:30px;color:${G.hi}">Scarica Sander</div>
<div class="s" style="position:absolute;left:64px;bottom:70px;z-index:10;font-size:22px">App gratis · Link in bio</div>
${crest(g, "right:50px;bottom:44px", 170)}`)
}
