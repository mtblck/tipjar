// tipjar, round 2: sketches 1 (the jar) and 7 (the coin-dot wordmark), drawn properly.
// Three jars, one wordmark, locked up on cream and on the dark, at 512 and 32 px.
//
//   BRAND_KIT=<path to brand-kit/skills/logo> node draw.mjs
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const KIT = process.env.BRAND_KIT
const { loadFont, text, svg, write, rect } = await import(join(KIT, 'scripts/brand.mjs'))
const { union, subtract, intersect, bounds, solid, C } = await import(join(KIT, 'scripts/geometry.mjs'))
const { browser } = await import(join(KIT, 'scripts/render.mjs'))

const here = dirname(fileURLToPath(import.meta.url))
const out = (f) => join(here, f)

// The landing page's café colours, and the widget's own paper.
const K = { green: '#1f5c45', gold: '#e0a526', paper: '#f4f1ea', dark: '#1b2a22' }

// A coin, as in tipjar's coin icon: an ink rim around a gold face. The rim carries
// the shape on any ground (gold alone is 1.9:1 on paper); the face is the accent.
const coinRim = (cx, cy, r, w) => subtract(C(cx, cy, r).d, C(cx, cy, r - w).d)
const coinFace = (cx, cy, r, w) => C(cx, cy, r - w).d

// ── Three jars on the 256 grid. One radius family, one band (32), coin radius 30. ──
const jars = {
  // A: sketch 1 cleaned up. Lid band, round-shouldered body, highlight, coin above.
  A: () => ({
    ink: union(rect(68, 84, 120, 32, 12), subtract(rect(44, 128, 168, 120, 40), rect(76, 156, 20, 60, 10))),
    coin: [128, 44, 30],
  }),
  // B: taller, with a neck: the lid narrower than the body, like the jar on the landing page.
  B: () => ({
    ink: union(rect(80, 76, 96, 32, 12), rect(92, 100, 72, 24), subtract(rect(48, 116, 160, 132, 44), rect(80, 148, 20, 64, 10))),
    coin: [128, 38, 30],
  }),
  // C: the coin half into a slot in the lid, mid-drop (the 2.0 drop, frozen).
  C: () => ({
    ink: subtract(union(rect(60, 92, 136, 32, 12), subtract(rect(44, 136, 168, 112, 40), rect(76, 162, 20, 56, 10))), rect(92, 100, 72, 12, 6)),
    coin: [128, 70, 30],
  }),
}

function markBody(key, ink, rim) {
  const j = jars[key]()
  const [cx, cy, r] = j.coin
  let inkD = j.ink
  // In C the coin sits in front of the lid: clear a gap around it so the two read apart.
  if (key === 'C') inkD = subtract(inkD, C(cx, cy, r + 8).d)
  const b = bounds(union(inkD, C(cx, cy, r).d))
  const body = `<path d="${inkD}" fill="${ink}" fill-rule="evenodd"/><path d="${coinRim(cx, cy, r, 9)}" fill="${rim}" fill-rule="evenodd"/><path d="${coinFace(cx, cy, r, 9)}" fill="${K.gold}"/>`
  return { body: `<g transform="translate(${-b.x} ${-b.y})">${body}</g>`, w: b.w, h: b.h }
}

// ── The wordmark: Fredoka 600, the j's dot a coin. ──
const font = await loadFont('Fredoka', 600)
const SIZE = 100, TRACK = -0.01
const word = (s) => { const t = text(font, s, { size: SIZE, tracking: TRACK }); return { ...t, d: solid(t.d) } }
const all = word('tipjar')
const XH = all.xHeight * 1.12
const dotCut = (pre, ch) => {
  const x = word(pre).width + TRACK * SIZE, b = word(ch).bbox
  return rect(x + b.x1 - 2, -SIZE * 2, b.w + 4, SIZE * 2 - XH)
}
const iCut = dotCut('t', 'i'), jCut = dotCut('tip', 'j')
const iDot = bounds(intersect(all.d, iCut)), jDot = bounds(intersect(all.d, jCut))
const letters = subtract(all.d, jCut) // keeps the i's own dot
const jr = jDot.w / 2 + 7, jx = jDot.x + jDot.w / 2, jy = jDot.y + jDot.h / 2 - 5
function wordBody(ink, rim) {
  const d = `<path d="${letters}" fill="${ink}"/><path d="${coinRim(jx, jy, jr, 6)}" fill="${rim}" fill-rule="evenodd"/><path d="${coinFace(jx, jy, jr, 6)}" fill="${K.gold}"/>`
  const b = bounds(union(letters, C(jx, jy, jr).d))
  return { body: `<g transform="translate(${-b.x} ${-b.y})">${d}</g>`, w: b.w, h: b.h, xh: all.xHeight, base: -b.y }
}

// Horizontal lockup: the word's x-height centred on the jar body, the gap a third of the mark.
function lockup(key, ink, rim) {
  const m = markBody(key, ink, rim)
  const w0 = wordBody(ink, rim)
  const s = (m.h * 0.42) / w0.xh // x-height 42 % of the mark's height (Fredoka is all lower case)
  const gap = m.h * 0.3
  const baseline = m.h - m.h * 0.06 // sits near the jar's bottom, so the word lines up with the body
  const wy = baseline - w0.base * s
  const W = m.w + gap + w0.w * s
  const top = Math.min(0, wy), H = Math.max(m.h, wy + w0.h * s) - top
  return { w: W, h: H, body: `<g transform="translate(0 ${-top})">${m.body}<g transform="translate(${m.w + gap} ${wy}) scale(${s})">${w0.body}</g></g>` }
}

const files = []
for (const key of Object.keys(jars)) {
  for (const [suffix, ink, rim] of [['', K.green, K.green], ['-dark', K.paper, K.paper]]) {
    const m = markBody(key, ink, rim)
    write(out(`mark-${key}${suffix}.svg`), svg({ w: m.w, h: m.h, title: 'tipjar', body: m.body }))
    const l = lockup(key, ink, rim)
    write(out(`logo-${key}${suffix}.svg`), svg({ w: l.w, h: l.h, title: 'tipjar', body: l.body }))
    files.push({ key, suffix, m, l })
  }
}

// ── The comparison sheet ──
const card = (key, dark) => {
  const f = files.find((x) => x.key === key && x.suffix === (dark ? '-dark' : ''))
  const bg = dark ? K.dark : K.paper, fg = dark ? K.paper : K.dark
  const s = (o, h) => `<svg viewBox="0 0 ${o.w} ${o.h}" height="${h}">${o.body}</svg>`
  return `<div class="c" style="background:${bg};color:${fg}"><div class="row">${s(f.m, 220)}${s(f.l, 120)}</div>
  <div class="row small">${s(f.m, 32)}${s(f.m, 16)}${s(f.l, 32)}<span class="tab" style="background:${dark ? '#2b2b30' : '#fff'};color:${dark ? '#eee' : '#333'}">${s(f.m, 16)} tipjar</span></div></div>`
}
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:40px;background:#e9e6df;font:600 18px system-ui;width:1520px}
h1{font-size:24px;margin:0 0 6px} p{margin:0 0 24px;color:#555;font-weight:400}
.grid{display:grid;grid-template-columns:40px 1fr 1fr;gap:16px;align-items:stretch}
.k{font-size:28px;align-self:center}.c{border-radius:16px;padding:28px}
.row{display:flex;gap:40px;align-items:center}.small{margin-top:24px;gap:24px}
.tab{display:inline-flex;gap:8px;align-items:center;padding:6px 12px;border-radius:8px;font:400 13px system-ui}
</style><h1>tipjar · round 2 · sketch 1 + 7, drawn three ways</h1><p>Each jar on the café cream and on the dark, the lockup beside it, then at 32 and 16 px and in a browser tab. Pick A, B or C (or a mix) and say what to change.</p>
<div class="grid">${['A', 'B', 'C'].map((k) => `<div class="k">${k}</div>${card(k, false)}${card(k, true)}`).join('')}</div>`
write(out('round-2.html'), html)
const b = await browser()
const page = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 })
await page.goto('file://' + out('round-2.html'))
await page.screenshot({ path: out('round-2.png'), fullPage: true })
await b.close()
console.log(out('round-2.png'))
