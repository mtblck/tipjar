// tipjar's portfolio covers: one scene, drawn twice (2400 × 800 and 1000 × 800).
//
// Verb: tipjar *collects* tips. Picture: front-on, a café counter against a mint
// wall, a glass jar of coins in the middle and one gold coin about to drop in, a
// cup on one side and a potted sprig on the other. The jar is the mark's jar drawn
// as glass, so the logo is part of the scene rather than a badge on it.
//
//   BRAND_KIT=<path to brand-kit/skills/logo> node draw.mjs
//   node $BRAND_KIT/scripts/portfolio.mjs ../brand.json
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const KIT = process.env.BRAND_KIT
const { rect, circle, ellipse, poly, svg, write } = await import(join(KIT, 'scripts/brand.mjs'))

const here = dirname(fileURLToPath(import.meta.url))
const P = {
  wall: '#e6efe8', panel: '#d9e6dd', green: '#1f5c45', counter: '#184a37', ink: '#1b2a22',
  gold: '#e0a526', glass: '#f4f8f5', cream: '#f4f1ea', clay: '#b8674a', clayDark: '#9c5640',
}
const ALT = 'A gold coin drops toward a glass jar of coins on a green café counter, between a steaming cup and a small potted sprig, against a pale mint wall.'
const TOP = 640 // the counter's top edge
const LINE = 10 // one structural stroke, drawn as filled outlines

/** A coin seen face on: ink rim, gold face, as in the logo. */
const coin = (x, y, r, w = LINE) => `<path d="${circle(x, y, r)}" fill="${P.ink}"/><path d="${circle(x, y, r - w)}" fill="${P.gold}"/>`
/** A coin seen part-way through a turn, for the one in the air. */
const turning = (x, y, r, tilt) =>
  `<g transform="rotate(${tilt} ${x} ${y})"><path d="${ellipse(x, y, r * 0.62, r)}" fill="${P.ink}"/><path d="${ellipse(x, y, r * 0.62 - LINE, r - LINE)}" fill="${P.gold}"/></g>`

/** The mark's jar as glass, its foot on the counter, `s` × the mark's 256 grid. */
function jar(cx, s) {
  const k = (n) => n * s
  const x = cx - k(84), y = TOP - k(120) // body
  const body = rect(x, y, k(168), k(120), k(40))
  const inner = rect(x + LINE, y + LINE, k(168) - 2 * LINE, k(120) - 2 * LINE, k(40) - LINE)
  const lid = rect(cx - k(60), y - k(44), k(120), k(32), k(16))
  let coins = ''
  // A heap of coins inside the glass, clipped to it.
  const heap = [[-48, 92], [-16, 96], [16, 94], [48, 92], [-32, 70], [0, 72], [32, 70], [-14, 50], [18, 50]]
  for (const [dx, dy] of heap) coins += coin(cx + k(dx), y + k(dy), k(17), 6)
  return `<defs><clipPath id="glass"><path d="${inner}"/></clipPath></defs>` +
    `<path d="${body}" fill="${P.ink}"/><path d="${inner}" fill="${P.glass}"/>` +
    `<g clip-path="url(#glass)">${coins}</g>` +
    `<path d="${rect(x + k(32), y + k(28), k(20), k(44), k(10))}" fill="#ffffff"/>` +
    `<path d="${lid}" fill="${P.green}"/>`
}

/** tipjar's coffee icon as a cup on a saucer, with two wisps of steam. */
function cup(cx, s) {
  const k = (n) => n * s
  const y = TOP - k(16)
  const saucer = rect(cx - k(80), y, k(160), k(16), k(8))
  const bowl = `M${cx - k(60)} ${y - k(96)}h${k(120)}v${k(40)}a${k(56)} ${k(56)} 0 0 1 ${-k(56)} ${k(56)}h${-k(8)}a${k(56)} ${k(56)} 0 0 1 ${-k(56)} ${-k(56)}z`
  const handle = `M${cx + k(56)} ${y - k(84)}h${k(14)}a${k(28)} ${k(28)} 0 0 1 0 ${k(56)}h${-k(22)}v${-k(16)}h${k(22)}a${k(12)} ${k(12)} 0 0 0 0 ${-k(24)}h${-k(14)}z`
  const wisp = (dx, h) => `<path d="M${cx + k(dx)} ${y - k(112)}c${-k(14)} ${-k(12)} ${k(14)} ${-k(24)} 0 ${-k(h)}" fill="none" stroke="#a9bdb1" stroke-width="${LINE}" stroke-linecap="round"/>`
  // The handle first, then the bowl over it, so the handle's inner end is hidden behind the cup.
  const outlined = (d) => `<path d="${d}" fill="${P.cream}" stroke="${P.ink}" stroke-width="${LINE}" stroke-linejoin="round"/>`
  return `<path d="${saucer}" fill="${P.ink}"/>` + outlined(handle) + outlined(bowl) + wisp(-20, 44) + wisp(20, 56)
}

/** A clay pot with a three-leaf sprig. */
function sprig(cx, s) {
  const k = (n) => n * s
  const pot = poly([[cx - k(52), TOP - k(96)], [cx + k(52), TOP - k(96)], [cx + k(40), TOP], [cx - k(40), TOP]])
  const rim = rect(cx - k(60), TOP - k(112), k(120), k(24), k(6))
  const stem = rect(cx - k(4), TOP - k(220), k(8), k(110), k(4))
  const leaf = (dx, dy, rot) => `<path d="${ellipse(cx + k(dx), TOP - k(dy), k(22), k(44))}" fill="${P.green}" transform="rotate(${rot} ${cx + k(dx)} ${TOP - k(dy)})"/>`
  return `<path d="${stem}" fill="${P.green}"/>` + leaf(-34, 180, -50) + leaf(34, 160, 50) + leaf(0, 236, 0) + `<path d="${pot}" fill="${P.clay}"/><path d="${rim}" fill="${P.clayDark}"/>`
}

function scene(W, { jarS, sideS, cupX, sprigX }) {
  const H = 800, cx = W / 2
  const parts = [
    `<rect width="${W}" height="${H}" fill="${P.wall}"/>`,
    `<rect y="470" width="${W}" height="12" fill="${P.panel}"/>`, // the wall's dado rail
    `<rect y="${TOP}" width="${W}" height="${H - TOP}" fill="${P.green}"/>`,
    `<rect y="${TOP}" width="${W}" height="22" fill="${P.counter}"/>`, // the counter's lip
    cup(cx + cupX, sideS),
    sprig(cx + sprigX, sideS),
    jar(cx, jarS),
    turning(cx + 20, TOP - jarS * 164 - 110, 50, 18),
  ]
  return svg({ w: W, h: H, title: ALT, body: parts.join('') })
}

write(join(here, 'cover.svg'), scene(2400, { jarS: 2, sideS: 1.3, cupX: -560, sprigX: 560 }))
write(join(here, 'cover-mobile.svg'), scene(1000, { jarS: 1.8, sideS: 0.95, cupX: -320, sprigX: 320 }))
