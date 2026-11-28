// tipjar, round 1: nine sketches on a 3 × 3 grid, in black.
// Rows are structures (symbol, lettermark, wordmark); columns are weirdness 2, 3 and 4.
// Built from tipjar's own look: the jar and coin icons, the 2.0 motion (a coin
// dropping in, a coin turning), the pill button in the corner, and the pixel icons.
//
//   BRAND_KIT=<path to brand-kit/skills/logo> node draw.mjs
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const KIT = process.env.BRAND_KIT
const { loadFont, text, svg, write, rect, ellipse } = await import(join(KIT, 'scripts/brand.mjs'))
const { union, subtract, intersect, bounds, solid, transform, C } = await import(join(KIT, 'scripts/geometry.mjs'))

const here = dirname(fileURLToPath(import.meta.url))
const out = (f) => join(here, f)

const font = await loadFont('Fredoka', 600)
const word = (str, size) => {
  const t = text(font, str, { size, tracking: -0.01 })
  return { ...t, d: solid(t.d) }
}
// The word without the dots on i and j, plus where each dot was.
function dotless(size) {
  const all = word('tipjar', size)
  const xh = all.xHeight * 1.12
  // A tall box over one letter's column, above the x-height, catches just its dot.
  const cut = (pre, ch) => {
    const x = word(pre, size).width - 0.01 * size, b = word(ch, size).bbox
    return rect(x + b.x1 - 2, -size * 2, b.w + 4, size * 2 - xh)
  }
  const iCut = cut('t', 'i'), jCut = cut('tip', 'j')
  const iDot = bounds(intersect(all.d, iCut)), jDot = bounds(intersect(all.d, jCut))
  return { d: subtract(all.d, iCut, jCut), iDot, jDot, xh: all.xHeight }
}
const ctr = (b) => [b.x + b.w / 2, b.y + b.h / 2]
const coin = (cx, cy, r) => subtract(C(cx, cy, r).d, C(cx, cy, r * 0.62).d) + C(cx, cy, r * 0.42).d

// The jar, from the icon set: a lid band over a round-shouldered body with a highlight cut.
function jar({ x = 128, y = 0 } = {}) {
  const lid = rect(x - 64, y + 72, 128, 32, 12)
  const body = rect(x - 84, y + 116, 168, 128, 36)
  const shine = rect(x - 52, y + 148, 20, 56, 10)
  return { lid, body: subtract(body, shine), all: union(lid, subtract(body, shine)) }
}

const cells = []

// 1 · Symbol · 2: the jar from tipjar's icon, with the coin about to drop in.
{
  const j = jar()
  cells.push(union(j.all, C(128, 36, 26).d))
}

// 2 · Symbol · 3: the corner of your site. A page, and the coin waiting in its corner.
{
  const page = subtract(rect(8, 8, 216, 216, 36), rect(36, 36, 160, 160, 12))
  cells.push(union(subtract(page, C(200, 200, 76).d), coin(200, 200, 56)))
}

// 3 · Symbol · 4: the jar tips its lid like a hat; a coin drops through the gap.
{
  const j = jar()
  const lid = transform(rect(64, 72, 128, 32, 12), { rotate: 24, about: [192, 104], y: 10 })
  cells.push(union(j.body, lid, C(96, 84, 22).d))
}

// 4 · Lettermark · 2: a j whose dot is a coin falling into the curl.
{
  const j = word('j', 300)
  const b = j.bbox
  const stem = subtract(j.d, rect(b.x1 - 10, b.y1 - 10, b.w + 20, -b.y1 + 10 - j.xHeight * 1.12))
  const sb = bounds(stem)
  const top = sb.y
  const cx = sb.x + sb.w - 22
  cells.push(union(stem, coin(cx, top - 58, 42)))
}

// 5 · Lettermark · 3: the button itself. tipjar's pill, its ring, and a t j inside.
{
  const pill = subtract(rect(0, 0, 320, 168, 84), rect(14, 14, 292, 140, 70))
  const tj = word('tj', 120)
  const placed = transform(tj.d, { x: 160 - (tj.bbox.x1 + tj.bbox.w / 2), y: 106 })
  const fill = rect(24, 24, 272, 120, 60)
  cells.push(union(pill, subtract(fill, placed)))
}

// 6 · Lettermark · 4: a pixel j, from the 12 × 12 pixel icons, the dot a pixel coin.
{
  const px = 20
  const rows = [
    '.......###..',
    '......#...#.',
    '......#.#.#.',
    '......#...#.',
    '.......###..',
    '............',
    '.......##...',
    '.......##...',
    '.......##...',
    '.##....##...',
    '.##...##....',
    '..#####.....',
  ]
  let d = ''
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') d += rect(x * px, y * px, px, px) }))
  cells.push(union(d))
}

// 7 · Wordmark · 2: tipjar in Fredoka 600, the j's dot a coin.
{
  const w = dotless(120)
  const [ix, iy] = ctr(w.iDot), [jx, jy] = ctr(w.jDot)
  cells.push(union(w.d, C(ix, iy, w.iDot.w / 2 + 1).d, coin(jx, jy - 4, w.jDot.w / 2 + 8)))
}

// 8 · Wordmark · 3: both dots are coins, the j's mid-turn, dropping (the 2.0 coin motion).
{
  const w = dotless(120)
  const [ix, iy] = ctr(w.iDot), [jx, jy] = ctr(w.jDot)
  const r = w.iDot.w / 2 + 6
  const turning = subtract(ellipse(jx, jy - 10, r * 0.6, r), ellipse(jx, jy - 10, r * 0.6 - 7, r - 7))
  cells.push(union(w.d, coin(ix, iy - 10, r), transform(turning, { rotate: 20, about: [jx, jy - 10] })))
}

// 9 · Wordmark · 4: the a is a jar, lidded, with a coin for the j's dot.
{
  const w = dotless(120)
  const tipj = word('tipj', 120)
  const ax = tipj.width - 1.2
  const aCut = rect(ax, -200, 400, 400)
  const base = subtract(w.d, aCut)
  const r = word('r', 120)
  const rr = transform(r.d, { x: ax + 76 })
  const jarA = union(
    rect(ax + 10, -w.xh + 4, 60, w.xh - 4, 18),
    rect(ax + 18, -w.xh - 10, 44, 16, 5),
  )
  const slot = rect(ax + 30, -w.xh + 22, 28, 12, 6)
  const stemA = rect(ax + 56, -w.xh + 20, 14, w.xh - 20, 0)
  const [jx, jy] = ctr(w.jDot)
  const [ix9, iy9] = ctr(w.iDot)
  cells.push(union(base, C(ix9, iy9, w.iDot.w / 2 + 1).d, subtract(union(jarA, stemA), slot), rr, coin(jx, jy - 6, w.jDot.w / 2 + 8)))
}

cells.forEach((d, i) => {
  const b = bounds(d), p = 2
  write(out(`${i + 1}.svg`), svg({ w: b.w + p * 2, h: b.h + p * 2, title: `tipjar sketch ${i + 1}`, body: `<path d="${d}" fill="#000" fill-rule="evenodd" transform="translate(${p - b.x} ${p - b.y})"/>` }))
})
execFileSync('node', [join(KIT, 'scripts/render.mjs'), ...cells.map((_, i) => out(`${i + 1}.svg`)), '--sheet', out('round-1.png'), '--rows', 'Symbol,Lettermark,Wordmark', '--cols', 'Weirdness 2,Weirdness 3,Weirdness 4', '--title', 'tipjar · round 1 · nine unrefined sketches, pick one to three', '--mono'], { stdio: 'inherit' })
