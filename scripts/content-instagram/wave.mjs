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

/**
 * The ribbon, one thick stroke with round ends, in page coordinates (1080×1350).
 * It always crosses the left and right edges flat at the same height (PORT), so two posts
 * side by side in the profile grid join into one ribbon, whatever the order (Alex, 03/12/2026:
 * «le linee che si connettono da post a post»). It also runs along the bottom band under the
 * footer and the crest, and loops up into the page in the middle, a different loop per format.
 * Carousel slides use the same ports, so the ribbon also runs on when you swipe.
 * The grid crops 34 px off each side (3:4): the ribbon is flat there, so it still meets.
 */
const PORT = 1215, RW = 150
/** Seeded random numbers, so a re-render draws the same ribbon. */
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
/**
 * A free ribbon (Alex, 03/12/2026: «non devono seguire una logica, solo connettersi fra i lati»):
 * it enters flat at PORT on the left, wanders through 2–4 random points picked in the free
 * zones of the layout (behind the photo, empty corners, the bottom band), in any order, so it
 * can loop back on itself, then leaves flat at PORT on the right. Smoothed with Catmull-Rom.
 */
const bez = (p0, c1, c2, p1, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * p1[k]) }
const oneRibbon = (zones, r) => {
  const pts = [[-260, PORT], [-80, PORT], [60, PORT]]
  const k = 2 + Math.floor(r() * 3)
  let last = -1
  for (let i = 0; i < k; i++) {
    let z = Math.floor(r() * zones.length); if (z === last && zones.length > 1) z = (z + 1) % zones.length; last = z
    const [x0, y0, x1, y1] = zones[z], prev = pts[pts.length - 1]
    // points at least 260 px apart, so the curve sweeps instead of making elbows
    let p = null
    for (let tries = 0; tries < 12; tries++) { p = [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)]; if (Math.hypot(p[0] - prev[0], p[1] - prev[1]) >= 260) break }
    pts.push(p)
  }
  pts.push([1020, PORT], [1160, PORT], [1340, PORT])
  const segs = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]
    segs.push([p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2])
  }
  return segs
}
/** True when the ribbon (half width + a margin) touches one of the text boxes. */
const hits = (segs, keep) => segs.some((sg) => {
  for (let t = 0; t <= 1; t += 1 / 30) {
    const [x, y] = bez(...sg, t), m = RW / 2 + 10
    if (keep.some(([x0, y0, x1, y1]) => x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m)) return true
  }
  return false
})
/** Tries random ribbons until one keeps clear of the text (Alex wants the text readable). */
const freeRibbon = ({ zones, keep }, seed) => {
  const r = rng(seed * 7919)
  // Keep up to 12 clear candidates, then pick one that really travels up the page (span ≥ 380 px).
  const ok = []
  for (let n = 0; n < 600 && ok.length < 12; n++) { const c = oneRibbon(zones, r); if (!hits(c, keep)) ok.push(c) }
  const top = (c) => Math.min(...c.flatMap((sg) => sg.map((p) => p[1])))
  const tall = ok.filter((c) => PORT - top(c) >= 380)
  let segs = tall.length ? tall[Math.floor(r() * tall.length)] : ok.sort((a, b) => top(a) - top(b))[0]
  segs ??= oneRibbon([[200, 1200, 900, 1230]], r)
  return segs.reduce((d, [, c1, c2, p], i) => d + ` C${c1.map(Math.round)} ${c2.map(Math.round)} ${p.map(Math.round)}`, `M${segs[0][0]}`)
}
// Per layout: free zones [x0, y0, x1, y1] where the ribbon's random points fall, and the text
// boxes it must keep clear of (crest and footer included). The ribbon may pass behind the photo.
const CREST = [900, 30, 1060, 180], LABEL = [40, 40, 820, 100]
const ZONES = {
  curio: { zones: [[560, 540, 1020, 1060], [700, 260, 1030, 470], [60, 1130, 1020, 1300], [700, 1100, 1040, 1300]], keep: [CREST, LABEL, [40, 110, 820, 240], [40, 250, 640, 590], [40, 600, 520, 1070]] },
  scopri: { zones: [[150, 70, 950, 590], [700, 1000, 1030, 1110], [60, 1150, 1020, 1300]], keep: [CREST, [40, 620, 1040, 975], [40, 980, 640, 1110], [20, 540, 80, 1010]] },
  fipav: { zones: [[640, 400, 1010, 900], [860, 220, 1030, 380], [620, 920, 1030, 1110], [60, 1130, 1020, 1300]], keep: [CREST, LABEL, [40, 100, 800, 370], [40, 430, 620, 740], [40, 720, 480, 860], [40, 860, 560, 1010]] },
  frase: { zones: [[70, 740, 410, 1080], [480, 760, 1030, 1110], [60, 1130, 1020, 1300]], keep: [CREST, LABEL, [40, 130, 1050, 700]] },
  info: { zones: [[60, 1120, 1020, 1300], [840, 230, 1030, 1300]], keep: [CREST, LABEL, [40, 100, 820, 360], [40, 380, 790, 1080]] },
  cta: { zones: [[70, 90, 630, 690], [700, 200, 1030, 700], [840, 700, 1030, 1300], [60, 1150, 1020, 1300]], keep: [CREST, [40, 740, 720, 1030], [40, 1030, 800, 1085]] },
}
const ribbon = (g, zone, { z = 1 } = {}) => `<svg class="L" style="z-index:${z}" viewBox="0 0 1080 1350"><path d="${freeRibbon(ZONES[zone], SEED)}" fill="none" stroke="${GROUNDS[g].rib}" stroke-width="${RW}" stroke-linecap="round" stroke-linejoin="round"/></svg>`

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

/** The crest, top right. */
const crest = (g) => `<img src="${LOGO}" style="position:absolute;right:54px;top:44px;height:120px;z-index:40;filter:${GROUNDS[g].logo}">`
/** Small footer line in the ground's ink, bottom left, under the ribbon's way in. */
const foot = (g, text) => `<div class="si" style="position:absolute;left:64px;bottom:22px;z-index:40;font-size:20px;opacity:.85">${text}</div>`
const vert = (text, pos = "left:44px;bottom:70px") => `<div class="s" style="position:absolute;${pos};transform:rotate(-90deg);transform-origin:left bottom;white-space:nowrap;font-size:20px;letter-spacing:.14em;z-index:30;translate:24px 0">${esc(text)}</div>`
/** A short bold arrow pointing up-left (↖) or down-right (↘), drawn as a stroke. */
const arrow = (color, pos, dir = "ul", s = 64) => `<svg style="position:absolute;${pos};width:${s}px;height:${s}px;z-index:30" viewBox="0 0 10 10"><path d="${dir === "ul" ? "M8.5,8.5 L2,2 M2,7 L2,2 L7,2" : "M1.5,1.5 L8,8 M8,3 L8,8 L3,8"}" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="square"/></svg>`
const lines = (a, size, extra = "", cls = "H") => arr(a).map((t) => `<div class="${cls}" style="font-size:${size}px;${extra}">${esc(t)}</div>`).join("")
/** Headline with the last line repeated in outline right under it («HOY / HOY»). */
const echo = (a, size, color, extra = "") => {
  const L = arr(a)
  return `${lines(L, size, `color:${color};${extra}`)}<div class="H O" style="font-size:${size}px;color:transparent;-webkit-text-stroke-color:${color};${extra}">${esc(L[L.length - 1])}</div>`
}
const label = (text, extra = "") => `<div class="si" style="position:absolute;left:64px;top:64px;z-index:10;${extra}">${text}</div>`

// ─── Covers ──────────────────────────────────────────────────────────────────

/** Curiosità: «Lo sapevi?», one huge number or word with its outline echo, photo blob, short text. */
export function curiosita({ n, big, line, text, img, label: lab = "Curiosità", kicker = "Lo sapevi?" }) {
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(big + n)
  return page(g, `${ribbon(g, "curio")}
${blob(g, img, "right:60px;top:520px;width:480px;height:540px", { shape: n })}
${label(`${esc(lab)} · n. ${String(n).padStart(2, "0")}`)}
<div data-fit="240" style="position:absolute;left:58px;right:60px;top:120px;z-index:10">${lines(kicker, 130, `color:${G.ink}`)}</div>
<div data-fit="330" style="position:absolute;left:52px;right:60px;top:262px;z-index:10">${echo(big, 190, G.hi)}</div>
<div data-fit="130" style="position:absolute;left:62px;width:450px;top:620px;z-index:10">${lines(line, 60, `color:${G.ink};white-space:normal`)}</div>
<div class="p" style="position:absolute;left:64px;width:440px;top:770px;z-index:10;font-size:27px">${esc(text)}</div>
${crest(g)}`)
}

/** Modalità Scopri: photo blob on top, title in heavy italic, small info list, a curl on the right. */
export function scopri({ title, kicker, info, img }) {
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(arr(title).join())
  return page(g, `${ribbon(g, "scopri")}
${blob(g, img, "left:150px;top:70px;width:800px;height:520px", { shape: 1 })}
<div class="si" style="position:absolute;left:64px;top:630px;z-index:10;color:${G.hi}">${esc(kicker)} · 18+</div>
<div data-fit="300" style="position:absolute;left:58px;right:60px;top:676px;z-index:10">${lines(title, 112, `color:${G.ink}`)}</div>
<div style="position:absolute;left:64px;width:560px;top:990px;z-index:10">${arr(info).map((t, i) => `<div class="${i ? "p" : "si"}" style="font-size:24px;line-height:1.3">${i ? "· " : ""}${esc(t)}</div>`).join("")}</div>
${vert("Beach volley · 2v2 · Gratis", "left:40px;top:560px")}
${crest(g)}`)
}

/** FIPAV weekend: «Weekend da torneo» with its echo, the count, cities, the photo on the right. */
export function fipav({ count, dates, cities, more, img, head = ["Weekend", "da torneo"] }) {
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(dates + count)
  return page(g, `${ribbon(g, "fipav")}
${blob(g, img, "right:70px;top:400px;width:440px;height:500px", { shape: 2 })}
${label(`Calendario FIPAV · ${dates.replace(/<br>/g, " ")} · Fonte FIPAV`)}
<div data-fit="250" style="position:absolute;left:58px;right:60px;top:116px;z-index:10">${echo(head, 120, G.hi)}</div>
<div style="position:absolute;left:58px;top:450px;z-index:10;display:flex;align-items:flex-end;gap:18px"><div class="H" style="font-size:310px;line-height:.8;color:${G.ink}">${esc(count)}</div>${arrow(G.hi, "position:relative", "ul", 70)}</div>
<div class="H" style="position:absolute;left:62px;top:730px;font-size:110px;z-index:10;color:${G.ink}">Tornei</div>
<div class="s" style="position:absolute;left:64px;width:480px;top:870px;z-index:10;font-size:26px;line-height:1.35">${cities.slice(0, 5).map(esc).join(" · ")}${more > 0 ? ` · +${more}` : ""}</div>
${crest(g)}`)
}

/** Frasi da rete: the line huge in italic capitals, the punch line in the accent, a small photo on the left. */
export function frase({ n, d, h, img }) {
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(arr(d).join() + n)
  return page(g, `${ribbon(g, "frase")}
${label(`Frasi da rete · n. ${String(n).padStart(2, "0")} · ogni giovedì`)}
<div data-fit="560" style="position:absolute;left:58px;right:70px;top:140px;z-index:10">${lines(d, 160, `color:${G.ink}`)}<div style="height:30px"></div>${lines(h, 80, `color:${G.hi}`)}</div>
${blob(g, img, "left:70px;top:740px;width:340px;height:340px", { shape: 0 })}
${crest(g)}`)
}

// ─── Inner slides ────────────────────────────────────────────────────────────

/** Info slide (next ground): title with echo, numbered list, a small curl at the end. */
export function infoPoster({ kicker, title, items, note, img }) {
  const g = next(1), G = GROUNDS[g]; SEED = seedOf(arr(items).join())
  void img
  const many = arr(items).length > 3
  return page(g, `${ribbon(g, "info")}
${label(esc(kicker), `color:${G.hi}`)}
<div data-fit="230" style="position:absolute;left:58px;right:60px;top:116px;z-index:10">${echo(title, 120, G.ink)}</div>
<div style="position:absolute;left:64px;right:290px;top:${many ? 400 : 440}px;z-index:10">${arr(items).map((t, i) => `<div style="display:flex;gap:26px;align-items:baseline;padding:${many ? 18 : 30}px 0;border-top:3px solid ${G.ink}">
<span class="H" style="font-size:${many ? 56 : 72}px;width:80px;color:${G.hi}">${i + 1}</span><span class="p" style="font-weight:700;font-size:${many ? 32 : 40}px">${esc(t)}</span></div>`).join("")}
${note ? `<div class="s" style="padding-top:20px;border-top:3px solid ${G.ink};font-size:21px;opacity:.8">${esc(note)}</div>` : ""}</div>
${crest(g)}`)
}

/** Closing slide (next-but-one ground): photo blob, title, «Scarica Sander · Link in bio». */
export function ctaPoster({ title, img }) {
  const g = next(2), G = GROUNDS[g]; SEED = seedOf(arr(title).join() + g)
  return page(g, `${ribbon(g, "cta")}
${blob(g, img, "left:70px;top:90px;width:560px;height:600px", { shape: 1 })}
<div data-fit="270" style="position:absolute;left:58px;right:360px;top:750px;z-index:10">${lines(title, 120, `color:${G.ink}`)}</div>
<div class="si" style="position:absolute;left:64px;top:1040px;z-index:10;font-size:30px;color:${G.hi}">Scarica Sander · app gratis · link in bio</div>
${crest(g)}`)
}
