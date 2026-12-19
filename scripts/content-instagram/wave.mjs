/**
 * «Wave» look of @sanderbeachvolley (Alex, 03/12/2026): street posters pasted on a wall.
 * Crumpled paper, one thick SANDER-lime ribbon that sweeps across the page, heavy italic
 * capitals (Archivo; the outline line is another word, never a doubled one, Alex 05/12), the photo cut into a soft
 * blob with a thin contour, the SANDER crest in a corner. Replaces the running-club
 * poster look (poster.mjs) with the same functions, so render.mjs only swaps the import.
 *
 * Three grounds rotate (SANDER colours): dark (nero + lime ribbon), lime (lime + nero
 * ribbon), cream (bianco + lime ribbon). tone() picks the cover ground; the inner
 * slides take the next ones, so a carousel never shows the same ground twice in a row.
 * Posts are 1080×1350.
 */
import { readFileSync, writeFileSync, mkdirSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"

const KIT = dirname(fileURLToPath(import.meta.url))
const font = (f) => `data:font/woff2;base64,${readFileSync(join(KIT, "fonts", f)).toString("base64")}`
const LOGO = `data:image/png;base64,${readFileSync(join(KIT, "assets", "logo.png")).toString("base64")}`
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const arr = (x) => (Array.isArray(x) ? x : [x]).filter((v) => v !== undefined && v !== null && v !== "")

// SANDER colours (src/app/globals.css): accent lime, nero, bianco.
const LIME = "#c6f736", NERO = "#1a1b1e", CREAM = "#efece4"
const BEACH_GROUNDS = {
  dark: { bg: NERO, rib: LIME, ink: "#fff", hi: LIME, logo: "" },
  lime: { bg: LIME, rib: NERO, ink: NERO, hi: NERO, logo: "brightness(0)" },
  cream: { bg: CREAM, rib: LIME, ink: NERO, hi: NERO, logo: "brightness(0)" },
}
// Padel (Alex, 19/12/2026): light blue wherever beach volley has lime (app: --padel), never lime.
const AZZURRO = "#5aa9ff"
const PADEL_GROUNDS = {
  dark: { bg: NERO, rib: AZZURRO, ink: "#fff", hi: AZZURRO, logo: "brightness(0) invert(1)" },
  lime: { bg: AZZURRO, rib: NERO, ink: NERO, hi: NERO, logo: "brightness(0)" },
  cream: { bg: CREAM, rib: AZZURRO, ink: NERO, hi: NERO, logo: "brightness(0)" },
}
let GROUNDS = BEACH_GROUNDS
/** Colours of the slot's sport: "PADEL" swaps every lime for light blue. */
export const sport = (s) => { GROUNDS = s === "PADEL" ? PADEL_GROUNDS : BEACH_GROUNDS }
export const TONE_NAMES = Object.keys(BEACH_GROUNDS)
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
.H{text-shadow:var(--halo);font-style:italic;font-weight:900;font-stretch:100%;text-transform:uppercase;line-height:.86;letter-spacing:-.015em;white-space:nowrap}
.O{-webkit-text-stroke-width:3px}
.s{text-shadow:var(--halo-s);font-weight:700;font-size:24px;letter-spacing:.04em;text-transform:uppercase;line-height:1.2}
.si{text-shadow:var(--halo-s);font-style:italic;font-weight:800;font-size:26px;text-transform:uppercase;line-height:1.1}
.p{text-shadow:var(--halo-s);font-weight:500;font-size:30px;line-height:1.3}
.L{position:absolute;inset:0;pointer-events:none}
`
// Shrinks the headlines in a [data-fit] box until they fit its width and its max height.
const FIT = `<script>window.__fit=()=>{document.querySelectorAll('[data-fit]').forEach(box=>{const max=+box.dataset.fit||1e9;const hs=[...box.querySelectorAll('.H')];let g=60;const over=()=>box.scrollHeight>max||hs.some(h=>h.scrollWidth>box.clientWidth+2);while(over()&&g--)hs.forEach(h=>{h.style.fontSize=(parseFloat(getComputedStyle(h).fontSize)*.95)+'px'})})}</script>`

/** Crumpled paper: soft folds lit from the top left, plus a fine grain. */
const paper = (g) => {
  const light = g === "dark" ? 0.5 : 0.6
  return `<div class="L" style="z-index:50;mix-blend-mode:${g === "dark" ? "screen" : "multiply"};opacity:${g === "dark" ? 0.16 : 0.5};background-image:url(&quot;data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='1080' height='${PH}'><filter id='w'><feTurbulence type='fractalNoise' baseFrequency='.0045 .007' numOctaves='5' seed='${SEED}'/><feDiffuseLighting lighting-color='white' surfaceScale='9' diffuseConstant='${light + 0.6}'><feDistantLight azimuth='225' elevation='42'/></feDiffuseLighting></filter><rect width='100%' height='100%' filter='url(%23w)'/></svg>&quot;)"></div>
<div class="L" style="z-index:51;opacity:.18;mix-blend-mode:overlay;background-image:url(&quot;data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>&quot;)"></div>`
}

/** A solid outline in the ground colour around the letters (8 directions). */
const halo = (c, w) => [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].map(([x, y]) => `${(x * w).toFixed(1)}px ${(y * w).toFixed(1)}px 0 ${c}`).join(",")
const page = (g, body) => {
  const G = GROUNDS[g]
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body style="height:${PH}px;background:${G.bg};color:${G.ink};--halo:${halo(G.bg, 6)};--halo-s:${halo(G.bg, 3)}">${body}${paper(g)}${FIT}</body></html>`
}

/**
 * The ribbon (Alex, 03/12/2026, from the PARIS-style moodboard): one fluid line that runs
 * through the whole profile grid, entering and leaving each post at random points on any side.
 *
 * In the profile grid the post published right after another sits on its left, and the post
 * published three later sits right above it; this stays true when the grid shifts, except at
 * the end of a row. So each post inherits where the ribbon crosses its right edge (from the
 * previous post's left edge) and its bottom edge (from the top edge of the post three back),
 * and picks new random crossings on its left and top edges for the posts still to come.
 * Inside the post the crossings are joined in random pairs by smooth curves that keep
 * clear of the text where they can. Crossings are saved in work/ribbon-edges.json.
 * Carousel slides draw their own ribbon, entering and leaving where their text leaves room.
 * The grid crops 34 px off each side (3:4): on left and right the ribbon leaves the edge
 * square, so it still meets its neighbour.
 */
const RW = 150
let PH = 1350 // page height: 1350 for posts, 1920 for stories
/** Seeded random numbers, so a re-render draws the same ribbon. */
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const bez = (p0, c1, c2, p1, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * p0[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * p1[k]) }

// Per layout: free zones [x0, y0, x1, y1] where a curve may bend, and the text boxes it should
// keep clear of, each with a weight (headlines count more than small labels).
const CREST = [900, 30, 1060, 180, 4], LABEL = [40, 40, 720, 100, 0.4]
// Where each layout's photo sits: a ribbon with an odd number of ends finishes hidden behind it.
const PHOTO_AT = { curio: [800, 790], scopri: [550, 330], fipav: [790, 650], frase: [240, 910], cta: [350, 390] }
const hiddenEnd = (layout, r) => PHOTO_AT[layout] && { p: PHOTO_AT[layout], n: [Math.cos(r() * 6.28), Math.sin(r() * 6.28)], hidden: true }
const ZONES = {
  curio: { zones: [[560, 540, 1020, 1060], [880, 300, 1030, 520], [60, 1130, 1020, 1300]], keep: [CREST, LABEL, [40, 110, 820, 240, 8], [40, 250, 870, 590, 8], [40, 600, 520, 760, 8], [40, 760, 520, 1070, 8]] },
  scopri: { zones: [[150, 70, 950, 590], [700, 1000, 1030, 1110], [60, 1150, 1020, 1300]], keep: [CREST, [40, 620, 1040, 975, 8], [40, 980, 640, 1110, 6], [20, 540, 80, 1010, 0.4]] },
  fipav: { zones: [[640, 400, 1010, 900], [860, 220, 1030, 380], [620, 920, 1030, 1110], [60, 1130, 1020, 1300]], keep: [CREST, LABEL, [40, 100, 800, 370, 8], [40, 430, 620, 740, 8], [40, 720, 480, 860, 8], [40, 860, 560, 1010, 6]] },
  frase: { zones: [[70, 740, 410, 1080], [480, 760, 1030, 1110], [60, 1130, 1020, 1300]], keep: [CREST, LABEL, [40, 130, 1050, 700, 8]] },
  info: { zones: [[60, 1120, 1020, 1300], [840, 230, 1030, 1300]], keep: [CREST, LABEL, [40, 100, 820, 360, 8], [40, 380, 790, 1080, 5]] },
  cta: { zones: [[70, 90, 630, 690], [700, 200, 1030, 700], [840, 700, 1030, 1300], [60, 1150, 1020, 1300]], keep: [CREST, [40, 740, 720, 1030, 10], [40, 1030, 800, 1085, 6]] },
}

/** Cost of a set of sampled points: text covered (weighted) and wandering out of the page. */
const cost = (pts, keep, ends) => {
  const m = RW / 2 + 6
  let c = 0
  for (const [x, y] of pts) {
    for (const [x0, y0, x1, y1, w] of keep) if (x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m) c += w
    const nearEnd = ends.some(([ex, ey]) => Math.hypot(x - ex, y - ey) < 160)
    if (!nearEnd && (x < 60 || x > 1020 || y < 60 || y > PH - 60)) c += 50 // would look like an extra crossing
  }
  return c
}
const endpoint = (side, v) => ({ left: { p: [0, v], n: [1, 0] }, right: { p: [1080, v], n: [-1, 0] }, top: { p: [v, 0], n: [0, 1] }, bottom: { p: [v, PH], n: [0, -1] } })[side]

/** How dull a stretch of ribbon looks (Alex, 05/12/2026: curves, soft and flowing, never straight bars):
 * nearly straight, nearly flat, or lying along the bottom edge all cost, a sweep through the post is free. */
const COVERS = new Set(["curio", "scopri", "fipav", "frase"])
function flat({ A, B, parts }, cover = false) {
  if (A.hidden || B.hidden) return 0
  const pts = parts.flatMap((sg) => Array.from({ length: 21 }, (_, i) => bez(...sg, i / 20)))
  let len = 0
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  const chord = Math.hypot(B.p[0] - A.p[0], B.p[1] - A.p[1]) || 1
  const ys = pts.map((q) => q[1]), spread = Math.max(...ys) - Math.min(...ys)
  const low = pts.filter((q) => q[1] > PH - 230).length / pts.length
  if (cover) return 14 * Math.max(0, 1 - (len / chord - 1) / 0.6) + 22 * Math.max(0, 1 - spread / 950) + 14 * low
  return 14 * Math.max(0, 1 - (len / chord - 1) / 0.5) + 12 * Math.max(0, 1 - spread / 560) + 10 * low
}

/** Tight elbows: points where the ribbon turns on a radius smaller than its own width (soft curves only). */
function bends(segs) {
  let n = 0
  for (const { parts } of segs) {
    const P = parts.flatMap((sg) => Array.from({ length: 25 }, (_, i) => bez(...sg, i / 24)))
    for (let i = 3; i + 3 < P.length; i += 2) {
      const a = P[i - 3], b = P[i], c = P[i + 3]
      const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ca = Math.hypot(a[0] - c[0], a[1] - c[1])
      const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2
      const rad = area < 1e-6 ? Infinity : (ab * bc * ca) / (4 * area)
      if (rad < RW * 1.1) n += rad < RW * 0.6 ? 2 : 1
    }
  }
  return n
}
/** Times the ribbon crosses itself (Alex: elaborate, but without too many knots). */
function knots(segs) {
  const L = segs.map(({ parts }) => parts.flatMap((sg) => Array.from({ length: 17 }, (_, i) => bez(...sg, i / 16))))
  const hit = (p, q, a, b) => { const d = (x, y, z) => (y[0] - x[0]) * (z[1] - x[1]) - (y[1] - x[1]) * (z[0] - x[0]); return d(p, q, a) * d(p, q, b) < 0 && d(a, b, p) * d(a, b, q) < 0 }
  let n = 0
  for (let s1 = 0; s1 < L.length; s1++) for (let s2 = s1; s2 < L.length; s2++) {
    const P = L[s1], Q = L[s2]
    for (let i = 1; i < P.length; i++) for (let j = s1 === s2 ? i + 2 : 1; j < Q.length; j++) if (hit(P[i - 1], P[i], Q[j - 1], Q[j])) n++
  }
  return n
}

/** Joins the crossings two by two with smooth curves; the cheapest of many random tries wins. */
function route(ends, layout, r) {
  const { zones, keep } = typeof layout === "string" ? ZONES[layout] : layout
  // Covers (Alex, 05/12/2026: full-height sweeps, in from the top, out at mid height, zigzags through
  // the whole post): the ribbon may run behind the text, which sits on top with its halo; only the
  // crest stays clear, and a short crossing of a headline is cheaper than a dull, flat ribbon.
  const cover = COVERS.has(layout), soft = keep.map((k) => (k === CREST ? [...k.slice(0, 4), 30] : k))
  const zs = cover ? [...zones, [120, 160, 960, 1200]] : zones
  let best = null
  for (let n = 0; n < 1400; n++) {
    const e = [...ends].sort(() => r() - 0.5), segs = [], pts = []
    for (let i = 0; i + 1 < e.length; i += 2) {
      const A = e[i], B = e[i + 1], L1 = 300 + r() * 380, L2 = 300 + r() * 380
      const a1 = [A.p[0] + A.n[0] * L1, A.p[1] + A.n[1] * L1], b1 = [B.p[0] + B.n[0] * L2, B.p[1] + B.n[1] * L2]
      let parts
      const way = () => {
        const [x0, y0, x1, y1] = zs[Math.floor(r() * zs.length)]
        return [x0 + r() * (x1 - x0), y0 + r() * (y1 - y0)]
      }
      const nW = r() < 0.15 ? 0 : r() < 0.5 ? 1 : 2
      if (nW) {
        // one or two waypoints in the free zones (behind the photo too): a sweep, or a soft double wave
        const W = Array.from({ length: nW }, way), P = [A.p, ...W, B.p]
        const D = W.map((w, i) => { const ang = Math.atan2(P[i + 2][1] - P[i][1], P[i + 2][0] - P[i][0]) + (r() - 0.5) * 1.6, k = 170 + r() * 230; return [Math.cos(ang) * k, Math.sin(ang) * k] })
        parts = []
        for (let j = 0; j <= nW; j++) {
          const p0 = P[j], p1 = P[j + 1]
          const c1 = j === 0 ? a1 : [p0[0] + D[j - 1][0], p0[1] + D[j - 1][1]]
          const c2 = j === nW ? b1 : [p1[0] - D[j][0], p1[1] - D[j][1]]
          parts.push([p0, c1, c2, p1])
        }
      } else parts = [[A.p, a1, b1, B.p]]
      segs.push({ A, B, parts })
      for (const sg of parts) for (let t = 0; t <= 1; t += 1 / 28) pts.push(bez(...sg, t))
    }
    const c = (cover ? 0.5 : 4) * cost(pts, cover ? soft : keep, ends.map((x) => x.p)) + segs.reduce((t, sg) => t + flat(sg, cover), 0) + 14 * knots(segs) + (cover ? 2.5 * bends(segs) : 0) + r() * 0.5
    if (!best || c < best.c) best = { c, segs }
  }
  return best.segs.map(({ A, B, parts }) => {
    const out = (E) => (E.hidden ? E.p : [E.p[0] - E.n[0] * 140, E.p[1] - E.n[1] * 140])
    return `M${out(A).map(Math.round)} L${A.p.map(Math.round)} ` + parts.map(([, c1, c2, p]) => `C${c1.map(Math.round)} ${c2.map(Math.round)} ${p.map(Math.round)}`).join(" ") + ` L${out(B).map(Math.round)}`
  })
}

// ─── Crossings saved across posts ────────────────────────────────────────────
// The grid chain must survive a fresh machine (the nightly refill starts with an empty work/):
// ribbon-anchor.json (tracked) fixes the crossings of the first wave posts, already on Buffer;
// every later post picks its own crossings from its slot id alone (not from its text), so
// seedChain() can redo them from the Buffer history before each render.
const EDGES = process.env.RIBBON_EDGES || join(KIT, "work", "ribbon-edges.json")
const ANCHOR = join(KIT, "ribbon-anchor.json")
const readJ = (f) => { try { return JSON.parse(readFileSync(f, "utf8")) } catch { return {} } }
const readE = () => readJ(EDGES)
const writeE = (all) => { try { mkdirSync(dirname(EDGES), { recursive: true }); writeFileSync(EDGES, JSON.stringify(all, null, 1)) } catch { /* preview runs */ } }
let CUR = null // { id, when } of the post being drawn
let DECK = null // right-edge crossings of the last slide drawn, for the next slide
/** render.mjs calls this before each post (any look), so the grid order counts every post. */
export const chain = (id, when) => { DECK = null; if (!id) { CUR = null; return } CUR = { id, when }; const all = readE(); all[id] = { ...(all[id] ?? {}), when }; writeE(all) }
/** A post that was not rendered after all leaves the chain. */
export const unchain = (id) => { const all = readE(); delete all[id]; writeE(all) }

/** Random crossings on one side: 0, 1 or 2 points in [lo, hi], at least 260 px apart, avoiding the text near that side. */
function pick(r, side, lo, hi, count, keep, force = false, extra = () => 0) {
  const out = []
  for (let k = 0; k < count; k++) {
    let bestV = null, bestC = Infinity
    for (let t = 0; t < 24; t++) {
      const v = Math.round(lo + r() * (hi - lo))
      if (out.some((o) => Math.abs(o - v) < 260)) continue
      const E = endpoint(side, v), pts = [0, 60, 120, 180].map((d) => [E.p[0] + E.n[0] * d, E.p[1] + E.n[1] * d])
      const c = cost(pts, keep, [E.p]) + extra(v) + r() * 1.5
      if (c < bestC) { bestC = c; bestV = v }
    }
    if (bestV !== null && (bestC < 4 || (force && !out.length))) out.push(bestV) // no clean spot: one crossing fewer (never none when forced)
  }
  return out
}
const TOP_OK = new Set(["scopri"])
const count = (r) => { const x = r(); return x < 0.38 ? 0 : x < 0.95 ? 1 : 2 }

/** Crossings of one post: right and bottom inherited from the grid, left and top new.
 * layout null = a post drawn in another look: it passes nothing on. */
function edgesOf(id, when, layout, all) {
  const A = readJ(ANCHOR)[id]
  if (A) return { ...A, when }
  const before = Object.entries(all).filter(([k, v]) => k !== id && v.when && v.when < when).sort((a, b) => (a[1].when < b[1].when ? 1 : -1))
  const right = before[0]?.[1].left ?? [], bottom = before[2]?.[1].top ?? []
  if (!layout) return { when, left: [], top: [], right, bottom }
  const r = rng(seedOf(id) * 131 + 7), keep = ZONES[layout].keep
  // A top crossing runs down into this post's own top: only where the photo is on top (Scopri),
  // never through a headline. The others link upward through their bottom edge instead.
  // Every post hands the ribbon on to its left neighbour (Alex, 05/12/2026: side by side, every post joins the next).
  const nl = r() < 0.85 ? 1 : 2, ntop = r() < 0.5 ? 1 : 0
  // The left crossing is the next post's right crossing: clear of the text of both, and not level
  // with this post's own right crossing (that would draw a flat bar across the post).
  // Any height (the ribbon may pass behind text), but far from this post's right crossing, so it
  // crosses the post on a diagonal; a top crossing on about half the covers, to the post above.
  const soft = keep.map((k) => (k === CREST ? k : [...k.slice(0, 4), k[4] * 0.12]))
  const nk = (ZONES[nextLayout(id)]?.keep ?? []).map((k) => (k === CREST ? k : [...k.slice(0, 4), k[4] * 0.12])), rp = (v) => [0, 60, 120, 180].map((d) => [1080 - d, v])
  const extra = (v) => cost(rp(v), nk, [[1080, v]]) + (right.some((w) => Math.abs(w - v) < 450) ? 6 : 0)
  const left = pick(r, "left", 200, 1240, nl, soft, true, extra), top = pick(r, "top", 160, 880, ntop, soft)
  return { when, left, top, right, bottom }
}

/** Layout of the post published after this one (the weekly plan: lun, mer, gio, ven, dom). */
const NEXT_DAY = { lun: "mer", mer: "gio", gio: "ven", ven: "dom", dom: "lun" }, DAY_LAYOUT = { lun: "fipav", mer: "scopri", gio: "frase", ven: "curio", dom: "curio" }
const nextLayout = (id) => DAY_LAYOUT[NEXT_DAY[String(id).split("-")[3]]] ?? "curio"

/** Kind of post → its wave layout (the others carry no ribbon). */
export const LAYOUT_OF = { "padel-launch": "scopri", curiosita: "curio", "glossario-poster": "curio", "scopri-poster": "scopri", "fipav-weekend": "fipav", frase: "frase" }
/** Rebuilds the chain from the anchor and the posts already on Buffer ([{ id, when, layout }]). */
export function seedChain(posts) {
  const all = { ...readJ(ANCHOR) }
  for (const p of [...posts].sort((a, b) => (a.when < b.when ? -1 : 1))) if (!all[p.id]) all[p.id] = edgesOf(p.id, p.when, p.layout, all)
  writeE(all)
  return all
}

/** Crossings of a cover, with the ends to route. */
function coverEdges(layout) {
  const all = readE(), id = CUR?.id ?? `preview-${SEED}`, when = CUR?.when ?? ""
  const { left: lft, top, right, bottom } = edgesOf(id, when, layout, all)
  if (CUR) { all[id] = { when, left: lft, top, right, bottom }; writeE(all) }
  const r = rng(seedOf(id) * 131 + SEED)
  DECK = right
  const ends = [...lft.map((v) => endpoint("left", v)), ...top.map((v) => endpoint("top", v)), ...right.map((v) => endpoint("right", v)), ...bottom.map((v) => endpoint("bottom", v))]
  // odd number of ends: the last one hides behind the photo (or, with no photo, one is left out)
  if (ends.length % 2) { const h = hiddenEnd(layout, r); h ? ends.push(h) : ends.pop() }
  return { ends, r }
}
/** Crossings of an inner slide: its own, left and right, where the text leaves room (the slide's
 * text sits right at the left edge, so inheriting the cover's crossings would cover it). */
function slideEdges(layout) {
  const r = rng(seedOf((CUR?.id ?? "p") + layout) + SEED), keep = ZONES[layout].keep
  const left = pick(r, "left", 230, 1240, 1, keep), right = pick(r, "right", 230, 1240, 1 + Math.floor(r() * 2), keep)
  DECK = right
  const ends = [...left.map((v) => endpoint("left", v)), ...right.map((v) => endpoint("right", v))]
  if (ends.length % 2) { const h = hiddenEnd(layout, r); h ? ends.push(h) : ends.pop() }
  return { ends, r }
}
const ribbonSvg = (g, layout, { ends, r }) => ends.length < 2 ? "" : `<svg class="L" style="z-index:1" viewBox="0 0 1080 ${PH}">${route(ends, layout, r).map((d) => `<path d="${d}" fill="none" stroke="${GROUNDS[g].rib}" stroke-width="${RW}" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}</svg>`
const ribbon = (g, layout) => ribbonSvg(g, layout, coverEdges(layout))
const slideRibbon = (g, layout) => ribbonSvg(g, layout, slideEdges(layout))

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
/** Outline accent under a headline: another word, never one already on the slide (Alex, 05/12/2026). */
const ACCENTS = { curio: [], anno: ["Storia"], glossario: ["In campo", "2 vs 2"], fipav: ["In campo", "Si gioca"], info: ["2 vs 2", "In campo"], story: ["In campo", "2 vs 2"] }
const words = (s) => String(s).toUpperCase().replace(/<br>/g, " ").split(/[^A-Z0-9ÀÈÉÌÒÙ]+/).filter(Boolean)
function accent(kind, ...seen) {
  const used = new Set(words(seen.flat(3).filter((v) => typeof v === "string" || typeof v === "number").join(" ")))
  const ok = ACCENTS[kind].filter((w) => !words(w).some((x) => used.has(x)))
  return ok.length ? ok[SEED % ok.length] : null // curio: no accent (the big number runs on into its line)
}
/** Headline, then (if given) the accent word in outline right under it. */
const echo = (a, size, color, alt = null, extra = "") => `${lines(arr(a), size, `color:${color};${extra}`)}${alt ? `<div class="H O" style="font-size:${size}px;color:transparent;-webkit-text-stroke-color:${color};${extra}">${esc(alt)}</div>` : ""}`
const label = (text, extra = "") => `<div class="si" style="position:absolute;left:64px;top:64px;z-index:10;${extra}">${text}</div>`

// ─── Covers ──────────────────────────────────────────────────────────────────

/** Curiosità: «Lo sapevi?», one huge number or word with its outline echo, photo blob, short text. */
export function curiosita({ n, big, line, text, img, label: lab = "Curiosità", kicker = "Lo sapevi?" }) {
  PH = 1350
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(big + n)
  return page(g, `${ribbon(g, "curio")}
${blob(g, img, "right:60px;top:520px;width:480px;height:540px", { shape: n })}
${label(`${esc(lab)} · n. ${String(n).padStart(2, "0")}`)}
<div data-fit="240" style="position:absolute;left:58px;right:200px;top:120px;z-index:10">${lines(kicker, 130, `color:${G.ink}`)}</div>
<div data-fit="330" style="position:absolute;left:52px;right:60px;top:262px;z-index:10">${echo(big, 190, G.hi, accent(/glossario/i.test(lab) ? "glossario" : /^(19|20)\d\d$/.test(String(big)) ? "anno" : "curio", lab, kicker, big, line, text))}</div>
<div data-fit="130" style="position:absolute;left:62px;width:450px;top:620px;z-index:10">${lines(line, 60, `color:${G.ink};white-space:normal`)}</div>
<div class="p" style="position:absolute;left:64px;width:440px;top:770px;z-index:10;font-size:27px">${esc(text)}</div>
${crest(g)}`)
}

/** Modalità Scopri: photo blob on top, title in heavy italic, small info list, a curl on the right. */
export function scopri({ title, kicker, info, img, side = "Beach volley · 2v2 · Gratis", adult = true }) {
  PH = 1350
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(arr(title).join())
  return page(g, `${ribbon(g, "scopri")}
${blob(g, img, "left:150px;top:70px;width:800px;height:520px", { shape: 1 })}
<div class="si" style="position:absolute;left:64px;top:630px;z-index:10;color:${G.hi}">${esc(kicker)}${adult ? " · 18+" : ""}</div>
<div data-fit="300" style="position:absolute;left:58px;right:60px;top:676px;z-index:10">${lines(title, 112, `color:${G.ink}`)}</div>
<div style="position:absolute;left:64px;width:560px;top:990px;z-index:10">${arr(info).map((t, i) => `<div class="${i ? "p" : "si"}" style="font-size:24px;line-height:1.3">${i ? "· " : ""}${esc(t)}</div>`).join("")}</div>
${vert(side, "left:40px;top:560px")}
${crest(g)}`)
}

/** FIPAV weekend: «Weekend da torneo» with its echo, the count, cities, the photo on the right. */
export function fipav({ count, dates, cities, more, img, head = ["Weekend", "da torneo"] }) {
  PH = 1350
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(dates + count)
  return page(g, `${ribbon(g, "fipav")}
${blob(g, img, "right:70px;top:400px;width:440px;height:500px", { shape: 2 })}
${label(`Calendario FIPAV · ${dates.replace(/<br>/g, " ")} · Fonte FIPAV`)}
<div data-fit="250" style="position:absolute;left:58px;right:60px;top:116px;z-index:10">${echo(head, 120, G.hi, accent("fipav", head, "Tornei", cities.slice(0, 5)))}</div>
<div style="position:absolute;left:58px;top:450px;z-index:10;display:flex;align-items:flex-end;gap:18px"><div class="H" style="font-size:310px;line-height:.8;color:${G.ink}">${esc(count)}</div>${arrow(G.hi, "position:relative", "ul", 70)}</div>
<div class="H" style="position:absolute;left:62px;top:730px;font-size:110px;z-index:10;color:${G.ink}">Tornei</div>
<div class="s" style="position:absolute;left:64px;width:480px;top:870px;z-index:10;font-size:26px;line-height:1.35">${cities.slice(0, 5).map(esc).join(" · ")}${more > 0 ? ` · +${more}` : ""}</div>
${crest(g)}`)
}

/** Frasi da rete: the line huge in italic capitals, the punch line in the accent, a small photo on the left. */
export function frase({ n, d, h, img }) {
  PH = 1350
  const g = TONE, G = GROUNDS[g]; SEED = seedOf(arr(d).join() + n)
  return page(g, `${ribbon(g, "frase")}
${label(`Frasi da rete · n. ${String(n).padStart(2, "0")} · ogni giovedì`)}
<div data-fit="540" style="position:absolute;left:58px;right:70px;top:180px;z-index:10">${lines(d, 160, `color:${G.ink}`)}<div style="height:30px"></div>${lines(h, 80, `color:${G.hi}`)}</div>
${blob(g, img, "left:70px;top:740px;width:340px;height:340px", { shape: 0 })}
${crest(g)}`)
}

// ─── Inner slides ────────────────────────────────────────────────────────────

/** Info slide (next ground): title with echo, numbered list, a small curl at the end. */
export function infoPoster({ kicker, title, items, note, img }) {
  PH = 1350
  const g = next(1), G = GROUNDS[g]; SEED = seedOf(arr(items).join())
  void img
  const many = arr(items).length > 3
  return page(g, `${slideRibbon(g, "info")}
${label(esc(kicker), `color:${G.hi}`)}
<div data-fit="230" style="position:absolute;left:58px;right:200px;top:116px;z-index:10">${echo(title, 120, G.ink, accent("info", kicker, title, items, note ?? ""))}</div>
<div style="position:absolute;left:64px;right:290px;top:${many ? 400 : 440}px;z-index:10">${arr(items).map((t, i) => `<div style="display:flex;gap:26px;align-items:baseline;padding:${many ? 18 : 30}px 0;border-top:3px solid ${G.ink}">
<span class="H" style="font-size:${many ? 56 : 72}px;width:80px;color:${G.hi}">${i + 1}</span><span class="p" style="font-weight:700;font-size:${many ? 32 : 40}px">${esc(t)}</span></div>`).join("")}
${note ? `<div class="s" style="padding-top:20px;border-top:3px solid ${G.ink};font-size:21px;opacity:.8">${esc(note)}</div>` : ""}</div>
${crest(g)}`)
}

/** Closing slide (next-but-one ground): photo blob, title, «Scarica Sander · Link in bio». */
export function ctaPoster({ title, img }) {
  PH = 1350
  const g = next(2), G = GROUNDS[g]; SEED = seedOf(arr(title).join() + g)
  return page(g, `${slideRibbon(g, "cta")}
${blob(g, img, "left:70px;top:90px;width:560px;height:600px", { shape: 1 })}
<div data-fit="270" style="position:absolute;left:58px;right:360px;top:750px;z-index:10">${lines(title, 120, `color:${G.ink}`)}</div>
<div class="si" style="position:absolute;left:64px;top:1040px;z-index:10;font-size:30px;color:${G.hi}">Scarica Sander · app gratis · link in bio</div>
${crest(g)}`)
}

// ─── Stories (1080×1920) ─────────────────────────────────────────────────────
// Same look as the posts (Alex, 03/12/2026: «anche le storie tutte nuove»): ground, free ribbon,
// heavy italic, crest; instead of a photo the real app screen in a phone, so the free photos stay
// for the posts. Instagram covers the top ~250 px and the bottom ~380 px: text stays between.

const phone = (img, { left, top, width, rotate = 0 }) => img ? `<div style="position:absolute;left:${left}px;top:${top}px;width:${width}px;height:${Math.round(width * 2.1)}px;border-radius:${Math.round(width * 0.13)}px;background:#0b0b0c;padding:${Math.round(width * 0.035)}px;transform:rotate(${rotate}deg);box-shadow:0 34px 70px rgba(0,0,0,.4);z-index:5"><div style="width:100%;height:100%;border-radius:${Math.round(width * 0.1)}px;background:url(${img}) top center/cover"></div></div>` : ""
const sCrest = (g) => `<img src="${LOGO}" style="position:absolute;right:56px;top:268px;height:120px;z-index:40;filter:${GROUNDS[g].logo}">`
const sLabel = (text, extra = "") => `<div class="si" style="position:absolute;left:64px;top:282px;z-index:10;font-size:30px;${extra}">${text}</div>`
const pill = (g, text = "Link in bio") => { const G = GROUNDS[g]; return `<div class="si" style="position:absolute;left:64px;top:1470px;z-index:12;font-size:34px;padding:16px 30px;border-radius:999px;background:${G.ink};color:${G.bg};text-shadow:none">${esc(text)} ↗</div>` }
/** The story ground rotates by itself (seeded by the text), and the ribbon is free, ends hidden behind the phone. */
const storyGround = (key) => TONE_NAMES[seedOf(key) % TONE_NAMES.length]
function storyRibbon(g, lay, key) {
  const r = rng(seedOf(key) * 17 + 3)
  const left = pick(r, "left", 420, 1700, 1, lay.keep), right = pick(r, "right", 420, 1700, 1 + Math.floor(r() * 2), lay.keep)
  const ends = [...left.map((v) => endpoint("left", v)), ...right.map((v) => endpoint("right", v))]
  if (ends.length % 2) ends.push({ p: lay.hide, n: [Math.cos(r() * 6.28), Math.sin(r() * 6.28)], hidden: true })
  return ribbonSvg(g, lay, { ends, r })
}
const SCREST = [900, 250, 1060, 400, 4], SLABEL = [40, 270, 760, 330, 0.5], SPILL = [40, 1450, 520, 1540, 6]

/** A feature or «stasera» in the hand: title, two short lines, the app in a phone. */
export function storyPhone({ metaItems, title, img }) {
  PH = 1920; const key = arr(title).join(); const g = storyGround(key), G = GROUNDS[g]; SEED = seedOf(key)
  const lay = { zones: [[80, 900, 500, 1400], [560, 760, 1000, 1700], [100, 1580, 1000, 1760]], keep: [SCREST, SLABEL, SPILL, [40, 340, 1040, 720, 8]], hide: [770, 1150] }
  return page(g, `${storyRibbon(g, lay, key)}
${sLabel(esc(metaItems.join(" · ")), `color:${G.hi}`)}
<div data-fit="380" style="position:absolute;left:58px;right:60px;top:410px;z-index:10">${lines([title[0]], 150, `color:${G.ink}`)}${echo([title[1] ?? ""], 130, G.hi, accent("story", metaItems, title))}</div>
${phone(img, { left: 560, top: 760, width: 420, rotate: 6 })}
${pill(g)}${sCrest(g)}`)
}

/** Tutorial step: the giant number with its echo, the step, the screen in a phone. */
export function storyStep({ n, total, heading, text, img, featureName }) {
  PH = 1920; const key = `${featureName}${n}`; const g = TONE_NAMES[(n - 1) % 3], G = GROUNDS[g]; SEED = seedOf(key)
  const lay = { zones: [[60, 1000, 380, 1420], [700, 800, 1040, 1700]], keep: [SCREST, SLABEL, SPILL, [40, 340, 1040, 760, 8]], hide: [560, 1180] }
  return page(g, `${storyRibbon(g, lay, key)}
${sLabel(`Tutorial · ${esc(featureName)} · ${n}/${total}`, `color:${G.hi}`)}
<div style="position:absolute;left:52px;top:330px;z-index:10;display:flex;gap:6px"><div class="H" style="font-size:330px;line-height:.82;color:${G.hi}">${n}</div></div>
<div data-fit="300" style="position:absolute;left:64px;right:60px;top:620px;z-index:10">${lines([heading], 84, `color:${G.ink};white-space:normal`)}<div class="p" style="font-size:34px;margin-top:14px">${esc(text)}</div></div>
${phone(img, { left: 340, top: 900, width: 400, rotate: n % 2 ? 5 : -5 })}
${pill(g, n === total ? "Link in bio" : "Avanti")}${sCrest(g)}`)
}

/** This weekend: a list of tournaments or matches, scoreboard style. */
export function storyList({ metaItems, title, rows, note, img }) {
  PH = 1920; void img; const key = arr(title).join() + (rows?.[0]?.title ?? ""); const g = storyGround(key), G = GROUNDS[g]; SEED = seedOf(key)
  const lay = { zones: [[100, 1580, 1000, 1760], [700, 1300, 1040, 1440]], keep: [SCREST, SLABEL, SPILL, [40, 340, 1040, 1300, 8], [40, 1300, 700, 1440, 4]], hide: [880, 1520] }
  const row = (x) => `<div style="display:flex;gap:26px;align-items:center;padding:22px 0;border-top:3px solid ${G.ink}">
<div style="width:120px;text-align:center"><div class="H" style="font-size:66px;line-height:.9;color:${G.hi}">${esc(x.badge)}</div><div class="s" style="font-size:22px">${esc(x.badgeSub ?? "")}</div></div>
<div style="flex:1;min-width:0"><div class="si" style="font-size:36px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.title)}</div><div class="p" style="font-size:28px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.sub ?? "")}</div></div></div>`
  return page(g, `${storyRibbon(g, lay, key)}
${sLabel(esc(metaItems.join(" · ")), `color:${G.hi}`)}
<div data-fit="260" style="position:absolute;left:58px;right:60px;top:410px;z-index:10">${lines([title[0]], 130, `color:${G.ink}`)}${echo([title[1] ?? ""], 110, G.hi, accent("story", metaItems, title, arr(rows).slice(0, 4).map((x) => x.title)))}</div>
<div style="position:absolute;left:64px;right:64px;top:700px;z-index:10">${arr(rows).slice(0, 4).map(row).join("")}<div style="border-top:3px solid ${G.ink}"></div></div>
${note ? `<div class="s" style="position:absolute;left:64px;width:620px;top:1320px;z-index:10;font-size:26px;line-height:1.3">${esc(note)}</div>` : ""}
${pill(g)}${sCrest(g)}`)
}

/** Countdown: the days to the tournament, huge, with the echo. */
export function storyCountdown({ days, name, sub, source = "SANDER" }) {
  PH = 1920; const key = `${name}${days}`; const g = storyGround(key), G = GROUNDS[g]; SEED = seedOf(key)
  const big = days <= 0 ? "Oggi" : days === 1 ? "Domani" : String(days)
  const lay = { zones: [[600, 600, 1040, 1100], [100, 1580, 1000, 1760]], keep: [SCREST, SLABEL, SPILL, [40, 340, 760, 1100, 8], [40, 1100, 1040, 1420, 8]], hide: [880, 860] }
  return page(g, `${storyRibbon(g, lay, key)}
${sLabel(`Prossimo torneo · ${esc(source)}`, `color:${G.hi}`)}
<div data-fit="620" style="position:absolute;left:52px;right:300px;top:350px;z-index:10">${days > 1 ? `${lines([big], 520, `color:${G.hi};line-height:.8`)}<div class="H O" style="font-size:170px;color:transparent;-webkit-text-stroke-color:${G.hi}">Giorni</div>` : lines([big], 230, `color:${G.hi}`)}</div>
${days > 1 ? `<div class="H" style="position:absolute;left:62px;top:1010px;font-size:80px;z-index:10;color:${G.ink}">al via</div>` : ""}
<div data-fit="170" style="position:absolute;left:58px;right:60px;top:1130px;z-index:10">${lines([name], 96, `color:${G.ink};white-space:normal`)}</div>
<div class="si" style="position:absolute;left:64px;right:60px;top:1330px;z-index:10;font-size:30px">${esc(sub)}</div>
${pill(g)}${sCrest(g)}`)
}
