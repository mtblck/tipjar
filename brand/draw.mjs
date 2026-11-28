// tipjar's logo: the jar from tipjar's own icon, a coin above it about to drop in,
// and "tipjar" in Fredoka 600 with a coin for the j's dot. Locked from round 2, A.
//
// On a 256 grid: a lid pill 120 × 32, a body 168 × 120 with corner radius 40 and a
// highlight pill 20 × 60 cut from it, and a coin of radius 30 (a 9 rim round a gold
// face) on the centre line. The coin, the lid and the body sit 12 apart.
//
//   BRAND_KIT=<path to brand-kit/skills/logo> node draw.mjs
//   node $BRAND_KIT/scripts/export.mjs brand.json
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const KIT = process.env.BRAND_KIT
if (!KIT) throw new Error('Set BRAND_KIT to the brand-kit plugin\'s skills/logo folder')
const { loadFont, text, svg, write, rect } = await import(join(KIT, 'scripts/brand.mjs'))
const { union, subtract, intersect, bounds, solid, C } = await import(join(KIT, 'scripts/geometry.mjs'))

const here = dirname(fileURLToPath(import.meta.url))
const out = (f) => join(here, f)

export const K = { green: '#1f5c45', gold: '#e0a526', paper: '#f4f1ea', dark: '#1b2a22', mint: '#e6efe8' }

// ── The mark ──
const LID = rect(68, 84, 120, 32, 16)
const BODY = subtract(rect(44, 128, 168, 120, 40), rect(76, 156, 20, 60, 10))
const JAR = union(LID, BODY)
const COIN = { cx: 128, cy: 42, r: 30, rim: 9 }
const rim = (c) => subtract(C(c.cx, c.cy, c.r).d, C(c.cx, c.cy, c.r - c.rim).d)
const face = (c) => C(c.cx, c.cy, c.r - c.rim).d
const MB = bounds(union(JAR, C(COIN.cx, COIN.cy, COIN.r).d)) // 44,12 → 212,248

// A one-colour version (mono) draws each coin as one solid disc, so no seam shows between rim and face.
const coinPaths = (c, ink, mono) => mono
  ? `<path d="${C(c.cx, c.cy, c.r).d}" fill="${ink}"/>`
  : `<path d="${rim(c)}" fill="${ink}" fill-rule="evenodd"/><path d="${face(c)}" fill="${K.gold}"/>`
const markBody = (ink, mono) =>
  `<g transform="translate(${-MB.x} ${-MB.y})"><path d="${JAR}" fill="${ink}" fill-rule="evenodd"/>${coinPaths(COIN, ink, mono)}</g>`
const mark = (ink, mono) => ({ body: markBody(ink, mono), w: MB.w, h: MB.h })

// ── The wordmark ──
const font = await loadFont('Fredoka', 600)
const SIZE = 100, TRACK = -0.01
const word = (s) => { const t = text(font, s, { size: SIZE, tracking: TRACK }); return { ...t, d: solid(t.d) } }
const all = word('tipjar')
const XH = all.xHeight * 1.12
const b0 = word('j').bbox, jx0 = word('tip').width + TRACK * SIZE
const jCut = rect(jx0 + b0.x1 - 2, -SIZE * 2, b0.w + 4, SIZE * 2 - XH)
const jDot = bounds(intersect(all.d, jCut))
const LETTERS = subtract(all.d, jCut)
const WCOIN = { cx: jDot.x + jDot.w / 2, cy: jDot.y + jDot.h / 2 - 5, r: jDot.w / 2 + 7, rim: 6 }
const WB = bounds(union(LETTERS, C(WCOIN.cx, WCOIN.cy, WCOIN.r).d))
const wordBody = (ink, mono) =>
  `<g transform="translate(${-WB.x} ${-WB.y})"><path d="${LETTERS}" fill="${ink}"/>${coinPaths(WCOIN, ink, mono)}</g>`
const wordmark = (ink, mono) => ({ body: wordBody(ink, mono), w: WB.w, h: WB.h, base: -WB.y })

// ── Lockups ──
// Horizontal: x-height 42 % of the mark, baseline level with the jar's foot less 6 %, gap 30 %.
function horizontal(ink, mono) {
  const m = mark(ink, mono), w = wordmark(ink, mono)
  const s = (m.h * 0.42) / all.xHeight, gap = m.h * 0.3
  const wy = m.h * 0.94 - w.base * s
  const top = Math.min(0, wy), bottom = Math.max(m.h, wy + w.h * s)
  return { w: m.w + gap + w.w * s, h: bottom - top, body: `<g transform="translate(0 ${-top})">${m.body}<g transform="translate(${m.w + gap} ${wy}) scale(${s})">${w.body}</g></g>` }
}
// Stacked: the word centred under the mark, its width 1.5 × the mark's, gap 18 %.
function stacked(ink, mono) {
  const m = mark(ink, mono), w = wordmark(ink, mono)
  const s = (m.w * 1.5) / w.w, W = w.w * s, gap = m.h * 0.18
  return { w: W, h: m.h + gap + w.h * s, body: `<g transform="translate(${(W - m.w) / 2} 0)">${m.body}</g><g transform="translate(0 ${m.h + gap}) scale(${s})">${w.body}</g>` }
}

for (const [suffix, ink, mono] of [['', K.green], ['-dark', K.paper], ['-black', '#000000', true]]) {
  const m = mark(ink, mono), h = horizontal(ink, mono), st = stacked(ink, mono), w = wordmark(ink, mono)
  write(out(`mark${suffix}.svg`), svg({ w: m.w, h: m.h, title: 'tipjar', body: m.body }))
  write(out(`logo-horizontal${suffix}.svg`), svg({ w: h.w, h: h.h, title: 'tipjar', body: h.body }))
  write(out(`logo-stacked${suffix}.svg`), svg({ w: st.w, h: st.h, title: 'tipjar', body: st.body }))
  write(out(`wordmark${suffix}.svg`), svg({ w: w.w, h: w.h, title: 'tipjar', body: w.body }))
}

// Favicon: at 16 px the rim and highlight are under a pixel, so the cream jar and a plain
// gold coin sit on a green tile, which holds in light and dark tabs alike.
{
  const fav = `<rect width="256" height="256" rx="56" fill="${K.green}"/><g transform="translate(128 130) scale(0.86) translate(-128 -130)"><path d="${JAR}" fill="${K.paper}" fill-rule="evenodd"/><path d="${C(128, 42, 30).d}" fill="${K.gold}"/></g>`
  write(out('favicon.svg'), svg({ w: 256, h: 256, title: 'tipjar', body: fav }))
}
