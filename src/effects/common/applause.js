// The studio audience does what the sign says. Then the other sign lights up.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playSample, playThump } from '../sound'

export const duration = 2700
export const assets = ['/sounds/applause.mp3']
export const stage = '#1d0712'

const [LIT, ENOUGH] = [120, 1250]
const CLAP = 150
const ORDERS = [
  ["OK, THAT'S ENOUGH", (who) => `YOUR UPDATE, ${who}`],
  ['STOP CLAPPING', (who) => `${who} HAS TO TALK NOW`],
  ['PRETEND TO LISTEN', (who) => `${who} IS ON`],
  ['QUIET, PLEASE', (who) => `${who} HAS ONE SMALL THING`],
]

const HAND = 'M-22 74C-34 34 -32 -6 -27 -46Q-25 -66 -13 -66Q-8 -80 3 -76Q14 -76 16 -62Q27 -58 26 -40L27 -4Q41 -22 51 -14Q58 -6 46 14L28 46L24 74Z'
const HAIR = [
  '<circle cy="-92" r="58"/>',
  '<circle cy="-92" r="56"/><circle cy="-158" r="28"/>',
  '<path d="M-64 -20V-92A64 66 0 0 1 64 -92V-20Q0 -2 -64 -20Z"/>',
  '<circle cy="-92" r="56"/><path d="M-66 -84A66 72 0 0 1 66 -84" fill="none" stroke-width="13" class="appl-band"/><rect x="-78" y="-112" width="24" height="52" rx="11"/><rect x="54" y="-112" width="24" height="52" rx="11"/>',
  '<circle cx="-34" cy="-122" r="32"/><circle cx="34" cy="-122" r="32"/><circle cy="-134" r="38"/><circle cx="-42" cy="-86" r="32"/><circle cx="42" cy="-86" r="32"/><circle cy="-84" r="48"/>',
]
const person = (i) => `<path d="M-128 170V62Q-124 4 -56 -6L-24 -22V-60H24V-22L56 -6Q124 4 128 62V170Z"/>${HAIR[i % HAIR.length]}`
const hands = (i) =>
  `<g class="appl-hands"><g transform="rotate(${((i * 7) % 5) * 4 - 8})"><g class="appl-left appl-beat${i % 3}"><path transform="translate(-34 0)" d="${HAND}"/></g><g class="appl-right appl-beat${i % 3}"><path transform="translate(34 0) scale(-1 1)" d="${HAND}"/></g></g></g>`

// On a phone a long line goes on two rows, or it would be too small to read.
const halves = (text) => {
  const cut = text.indexOf(' ', text.length / 2 - 4)
  return cut < 0 ? [text] : [text.slice(0, cut), text.slice(cut + 1)]
}

export function run(container, { winner } = {}) {
  const [order, about] = ORDERS[Math.floor(Math.random() * ORDERS.length)]
  const call = about((winner ?? 'you').toUpperCase())
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const mid = W / 2
  const calls = wide ? [call] : halves(call)
  const sign = wide ? { w: 980, h: 210, y: 70 } : { w: 780, h: 190, y: 230 }
  const second = { w: sign.w * 0.94, h: wide ? 176 : 270, y: sign.y + sign.h + 34 }

  const row = (count, scale, y, fill, rim, shift) =>
    Array.from({ length: count }, (_, i) => {
      const x = ((i + shift) * W) / (count - 1)
      return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${fill}" stroke="${rim}" stroke-width="4"><g transform="translate(${(W / (count - 1) / scale) * 0.5} -150)">${hands(i)}</g>${person(i * 3 + count)}</g>`
    }).join('')
  const box = ({ w, h, y }, glass, id, body) =>
    `<path d="M${mid - w * 0.36} ${-H}V${y}M${mid + w * 0.36} ${-H}V${y}" stroke="#6d6f7c" stroke-width="9"/>
     <rect x="${mid - w / 2}" y="${y}" width="${w}" height="${h}" rx="22" fill="url(#appl-metal)"/>
     <rect x="${mid - w / 2 + 14}" y="${y + 14}" width="${w - 28}" height="${h - 28}" rx="12" fill="#20141c"/>
     <g class="${id}"><ellipse cx="${mid}" cy="${y + h / 2}" rx="${w * 0.85}" ry="${h * 1.9}" fill="url(#${id}-glow)"/>
       <rect x="${mid - w / 2 + 14}" y="${y + 14}" width="${w - 28}" height="${h - 28}" rx="12" fill="${glass}"/>
       <rect x="${mid - w / 2 + 24}" y="${y + 22}" width="${w - 48}" height="${h * 0.24}" rx="10" fill="#fff" opacity=".16"/>${body}</g>`
  const glow = (id, color) => `<radialGradient id="${id}-glow"><stop offset=".2" stop-color="${color}" stop-opacity=".6"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <style>.appl-left,.appl-right{transform-box:fill-box;transform-origin:50% 100%}.appl-band{stroke:#4a3350}</style>
      <defs>
        <linearGradient id="appl-metal" x2="0" y2="1"><stop stop-color="#e9ebf2"/><stop offset=".5" stop-color="#7d808e"/><stop offset="1" stop-color="#b9bcc9"/></linearGradient>
        <linearGradient id="appl-fold"><stop stop-color="#4d0c1c"/><stop offset=".45" stop-color="#a11d35"/><stop offset="1" stop-color="#4d0c1c"/></linearGradient>
        <linearGradient id="appl-dim" x2="0" y2="1"><stop stop-color="#12030b" stop-opacity=".75"/><stop offset=".4" stop-color="#12030b" stop-opacity=".2"/><stop offset="1" stop-color="#12030b" stop-opacity=".9"/></linearGradient>
        <pattern id="appl-curtain" width="86" height="10" patternUnits="userSpaceOnUse"><rect width="86" height="10" fill="url(#appl-fold)"/></pattern>
        ${glow('appl-on', '#ff3b3b')}${glow('appl-stop', '#ffb52e')}
      </defs>
      <rect width="${W}" height="${H}" fill="url(#appl-curtain)"/><rect width="${W}" height="${H}" fill="url(#appl-dim)"/>
      ${box(second, '#ffb52e', 'appl-stop', `<text class="appl-order" x="${mid}" y="${second.y + (wide ? 88 : 98)}" text-anchor="middle" font-size="${fitSize(order, wide ? 74 : 66, second.w - 70)}" style="fill:#2b1200"></text>${calls.map((_, i) => `<text class="appl-call${i}" x="${mid}" y="${second.y + (wide ? 141 : 166) + i * 62}" text-anchor="middle" font-size="${Math.min(...calls.map((c) => fitSize(c, wide ? 46 : 54, second.w - 70)))}" style="fill:#7a1f00"></text>`).join('')}`)}
      ${box(sign, '#e01f2d', 'appl-on', `<text x="${mid}" y="${sign.y + sign.h / 2 + (wide ? 50 : 42)}" text-anchor="middle" font-size="${wide ? 142 : 118}" letter-spacing="${wide ? 8 : 2}">APPLAUSE</text>`)}
      ${wide ? '' : row(4, 0.95, H - 560, '#3a1a33', '#8d3a4e', 0)}
      ${row(wide ? 9 : 5, wide ? 0.8 : 1, H - (wide ? 190 : 330), '#2a1230', '#a8445a', wide ? 0 : -0.5)}
      ${row(wide ? 7 : 4, wide ? 1.12 : 1.25, H - 40, '#150a1f', '#c9566a', wide ? -0.5 : 0)}`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.appl-order', order)
  calls.forEach((part, i) => write(`.appl-call${i}`, part))

  // One flicker as the tube warms up, then steady.
  move('.appl-on', [{ opacity: 0 }, { opacity: 0.8, offset: 0.3 }, { opacity: 0.35, offset: 0.5 }, { opacity: 1 }], { ms: 220, at: LIT })
  move('.appl-on', [{ opacity: 1 }, { opacity: 0.08 }], { ms: 90, at: ENOUGH, fill: 'forwards' })
  move('.appl-stop', [{ opacity: 0 }, { opacity: 1 }], { ms: 90, at: ENOUGH })
  move('.appl-hands', [{ transform: 'translateY(330px)' }, { transform: 'none' }], { ms: 240, at: LIT + 60, easing: 'cubic-bezier(.2,1.4,.4,1)' })
  for (const [side, turn] of [['left', -1], ['right', 1]])
    for (let i = 0; i < 3; i++)
      move(`.appl-${side}.appl-beat${i}`, [{ transform: `rotate(${turn * 24}deg)` }, { transform: `rotate(${turn * -3}deg)` }], { ms: CLAP / 2 + i * 12, at: LIT + i * 40, repeat: 12, alternate: true, easing: 'ease-in' })
  move('.appl-hands', [{ transform: 'none' }, { transform: 'translateY(330px)' }], { ms: 260, at: ENOUGH + 130, easing: 'ease-in', fill: 'forwards' })

  // The clip takes a second and a half to get going.
  later(() => playSample('/sounds/applause.mp3', { start: 1.6, maxDuration: ENOUGH + 250 - LIT }), LIT)
  later(playThump, ENOUGH)
}
