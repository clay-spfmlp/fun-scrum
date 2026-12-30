// Frank Reynolds: a fairground shooting gallery, where the targets are the sprint's problems.
import { later } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playChaChing, playPop, playSample } from '../sound'

const CLIP = '/images/danny-devito-guns.gif'
const SHOTS = '/sounds/tink-ability-laser.mp3'

export const duration = 3800
export const assets = [CLIP, SHOTS]
export const stage = '#3a1a10'

// The sound has five shots. Four hit a target and the last, longest one wins the prize.
const SOUND = 780
const HITS = [200, 800, 1400, 1600].map((ms) => SOUND + ms)
const PRIZE = SOUND + 1800

const TARGETS = ['BLOCKERS', 'BUGS', 'SCOPE CREEP', 'REPLY ALL']
const PRIZES = ['ONE QUIET AFTERNOON', 'A MEETING-FREE FRIDAY', 'A TICKET WITH DETAILS']

// The clip is 220x201 with a channel's logo along the bottom edge, which the frame hides.
const SHOWN = 0.965

const target = (label) => `<path d="M-13 60H13V330H-13Z" fill="#7a4a22" stroke="#2b120a" stroke-width="5"/>
  <circle r="112" fill="#fff6e0" stroke="#2b120a" stroke-width="7"/><circle r="88" fill="#d6312b"/><circle r="62" fill="#fff6e0"/><circle r="36" fill="#d6312b"/>
  <rect x="-172" y="82" width="344" height="80" rx="12" fill="#ffd257" stroke="#2b120a" stroke-width="7"/><text y="139" text-anchor="middle" font-size="${fitSize(label, 52, 330)}" style="fill:#2b120a">${label}</text>`

const HOLE = '<path d="M0-54 14-18 50-30 24 2 52 34 12 24-4 58-16 20-54 28-24-4-46-34-12-20Z" fill="#fff" stroke="#2b120a" stroke-width="5"/><circle r="17" fill="#170a06"/>'
const BANG = 'M0-150 34-58 118-112 72-24 158 8 68 40 104 122 22 74-14 156-42 66-128 104-78 26-156-12-68-40-100-122-24-66Z'

export function run(container, { winner } = {}) {
  const name = (winner || 'Our winner').toUpperCase()
  const prize = PRIZES[Math.floor(Math.random() * PRIZES.length)]
  const tall = window.innerHeight > window.innerWidth
  // Spots are in the order they get hit.
  const at = tall
    ? { W: 860, H: 1560, clip: [90, 425, 680], awning: 60, spots: [[225, 212], [635, 1185], [635, 212], [225, 1185]], sign: [430, 1470, 810] }
    : { W: 1600, H: 900, clip: [440, 120, 720], awning: 70, spots: [[215, 255], [1385, 585], [215, 585], [1385, 255]], sign: [800, 775, 790] }
  const { W, H } = at
  const [x, y, w] = at.clip
  const h = (w / 220) * 201
  const seen = h * SHOWN
  const [sx, sy, sw] = at.sign
  const stripes = Array.from({ length: 34 }, (_, i) => {
    const left = W / 2 - 1700 + i * 100
    return `<path d="M${left} -1600H${left + 100}V${at.awning - 30}a50 46 0 0 1-100 0Z" fill="${i % 2 ? '#fff3dc' : '#c9282d'}"/>`
  }).join('')
  const bulbs = (cls, odd) => Array.from({ length: 13 }, (_, i) => (i % 2 === odd ? [`${x + (w * i) / 12} ${y - 20}`, `${x + (w * i) / 12} ${y + seen + 20}`] : [])).flat().map((p) => `<circle class="${cls}" transform="translate(${p})" r="11"/>`).join('')

  // The top row first, so its posts pass behind the bottom row.
  const byRow = at.spots.map(([tx, ty], i) => [tx, ty, i]).sort((a, b) => a[1] - b[1])

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `<defs><pattern id="frk-wood" width="160" height="1000" patternUnits="userSpaceOnUse"><path d="M0 0H160V1000H0Z" fill="#7c3f22"/><path d="M0 0H8V1000H0Z" fill="#4d2412"/><path d="M50 0C70 300 34 600 56 1000M112 0C96 250 130 700 108 1000" fill="none" stroke="#6a341b" stroke-width="6"/></pattern>
        <radialGradient id="frk-light"><stop stop-color="#ffd27a" stop-opacity=".55"/><stop offset="1" stop-color="#200b05" stop-opacity=".6"/></radialGradient>
        <clipPath id="frk-crop"><path d="M${x} ${y}h${w}v${seen}h${-w}Z"/></clipPath></defs>
      <path d="M-1600 -1600H3200V3200H-1600Z" fill="url(#frk-wood)"/><ellipse cx="${W / 2}" cy="${H / 2}" rx="1700" ry="1500" fill="url(#frk-light)"/>
      ${byRow.map(([tx, ty, i]) => `<g transform="translate(${tx} ${ty})"><g class="frk-up${i}"><g class="frk-tip${i}" style="transform-origin:0 300px">${target(TARGETS[i])}<g class="frk-hole${i}"><g transform="translate(${i % 2 ? 22 : -18} -14)">${HOLE}</g></g></g></g></g>`).join('')}
      <rect x="${x - 40}" y="${y - 40}" width="${w + 80}" height="${seen + 80}" rx="20" fill="#a81f25" stroke="#2b120a" stroke-width="7"/>
      <g clip-path="url(#frk-crop)"><image href="${CLIP}" x="${x}" y="${y}" width="${w}" height="${h}"/></g>
      <g fill="#fff0a0">${bulbs('frk-bulb0', 0)}${bulbs('frk-bulb1', 1)}</g>
      ${at.spots.map(([tx, ty], i) => `<g class="frk-bang${i}"><path transform="translate(${tx} ${ty})" d="${BANG}" fill="#ffe14d" stroke="#ff6a1f" stroke-width="14"/></g>`).join('')}
      <g stroke="#2b120a" stroke-width="5">${stripes}</g>
      <g class="frk-sign" style="transform-box:fill-box;transform-origin:center"><rect x="${sx - sw / 2}" y="${sy - 92}" width="${sw}" height="200" rx="22" fill="#ffd257" stroke="#2b120a" stroke-width="9"/><rect x="${sx - sw / 2 + 14}" y="${sy - 78}" width="${sw - 28}" height="172" rx="14" fill="none" stroke="#c9282d" stroke-width="6"/>
        <text class="frk-name" x="${sx}" y="${sy - 8}" text-anchor="middle" font-size="${fitSize(`${name} WINS`, 66, sw - 70)}" style="fill:#2b120a"></text>
        <text x="${sx}" y="${sy + 70}" text-anchor="middle" font-size="${fitSize(prize, 74, sw - 70)}" style="fill:#c9282d">${prize}</text></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.frk-name', `${name} WINS`)

  HITS.forEach((hit, i) => {
    const up = 80 + i * 130
    move(`.frk-up${i}`, [{ opacity: 0, transform: 'translateY(240px)' }, { opacity: 1, transform: 'none' }], { ms: 240, at: up, easing: 'cubic-bezier(.2,1.6,.5,1)' })
    later(playPop, up)
    move(`.frk-hole${i}`, [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: hit })
    move(`.frk-bang${i}`, [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { ms: 190, at: hit, fill: 'none' })
    move(`.frk-bang${i}`, [{ opacity: 0 }, { opacity: 0 }], { ms: 1 })
    // Knocked over, but not so far that its name can't be read.
    move(`.frk-tip${i}`, [{ transform: 'none' }, { transform: `rotate(${i % 3 ? 17 : -17}deg)`, offset: 0.4 }, { transform: `rotate(${i % 3 ? 9 : -9}deg)` }], { ms: 380, at: hit })
  })
  for (const odd of [0, 1]) move(`.frk-bulb${odd}`, [{ opacity: odd ? 1 : 0.35 }, { opacity: odd ? 0.35 : 1 }], { ms: 340, repeat: 11, alternate: true })
  move('.frk-sign', [{ opacity: 0, transform: 'scale(.3) rotate(-8deg)' }, { opacity: 1, transform: 'none' }], { ms: 300, at: PRIZE, easing: 'cubic-bezier(.2,1.6,.5,1)' })

  later(() => playSample(SHOTS), SOUND)
  later(playChaChing, PRIZE + 700)
}
