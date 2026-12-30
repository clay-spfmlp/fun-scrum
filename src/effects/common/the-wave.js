// A stadium wave by a full house of desk ducks, mugs and plants. One of them has a slow connection.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playSqueak, playWhoosh } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#5cc8f2'

const [START, CROSS, LATE] = [150, 950, 1580]
const EXCUSES = ['STILL BUFFERING', 'ON ANOTHER TAB', 'WAITING FOR APPROVAL', 'IN A DIFFERENT TIME ZONE']
const TIERS = ['#ff8c61', '#7a6ff0', '#f2577d', '#22b08c', '#f6a821', '#3f7be0', '#d95fb4']

// Each stands on y 0 and is about 120 wide.
const face = (y) => `<circle cx="-15" cy="${y}" r="6" fill="#2b1a2e"/><circle cx="15" cy="${y}" r="6" fill="#2b1a2e"/><path d="M-9 ${y + 11}Q0 ${y + 21} 9 ${y + 11}" fill="none" stroke="#2b1a2e" stroke-width="5" stroke-linecap="round"/>`
const THINGS = {
  duck: () => `<path d="M-62 -62Q-46 -50 -24 -56H36Q62 -52 58 -28Q52 0 0 0Q-58 0 -62 -62Z" fill="#ffd23f"/><path d="M-22 -34Q4 -48 26 -30Q8 -10 -22 -34Z" fill="#f0a91c"/>
    <circle cx="18" cy="-84" r="38" fill="#ffd23f"/><path d="M46 -92Q80 -92 82 -78Q66 -66 44 -70Z" fill="#ff7a2f"/><circle cx="28" cy="-94" r="7" fill="#2b1a2e"/><circle cx="30" cy="-97" r="2.5" fill="#fff"/>`,
  mug: (color) => `<path d="M44 -86H60Q82 -84 80 -56Q78 -26 40 -26" fill="none" stroke="${color}" stroke-width="13"/><path d="M-50 -104H50V-18Q50 0 32 0H-32Q-50 0 -50 -18Z" fill="${color}"/><path d="M-42 -96H-28V-12H-34Q-42 -14 -42 -22Z" fill="#fff" opacity=".4"/><ellipse cy="-104" rx="50" ry="12" fill="#fff"/><ellipse cy="-103" rx="41" ry="8" fill="#6b3a1e"/>${face(-62)}`,
  plant: (color) => `<g fill="#2f9e4f"><path d="M0 -58Q-70 -84 -62 -128Q-14 -120 0 -58Z"/><path d="M0 -58Q70 -84 62 -128Q14 -120 0 -58Z"/><path d="M0 -58Q-34 -120 0 -158Q34 -120 0 -58Z" fill="#53c86b"/></g><path d="M-46 -66H46L36 -8Q34 0 26 0H-26Q-34 0 -36 -8Z" fill="${color}"/><rect x="-52" y="-74" width="104" height="20" rx="8" fill="${color}"/><rect x="-52" y="-58" width="104" height="5" fill="#2b1a2e" opacity=".2"/>${face(-38)}`,
}
const KINDS = ['duck', 'mug', 'plant']
const PAINT = ['#ffffff', '#ff6b57', '#3fd0c9', '#ffb3d1', '#ffe08a']

export function run(container, { winner } = {}) {
  const who = (winner ?? 'the winner').toUpperCase()
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // One line on a wide screen, two on a phone.
  const rowsOf = (first, second) => (wide ? [`${first} ${second}`] : [first, second])
  const cheer = rowsOf('EVERYBODY UP FOR', who)
  const excuse = rowsOf('THE ONE IN THE BACK:', EXCUSES[Math.floor(Math.random() * EXCUSES.length)])
  const rows = wide ? 5 : 7
  const top = wide ? 372 : 520
  const mid = W / 2

  // Back to front, each row bigger and lower. The late one is a duck in the middle of the back.
  const floor = (r) => top + (H + 10 - top) * (r / (rows - 1)) ** 1.15
  const crowd = Array.from({ length: rows }, (_, r) => {
    const size = 0.72 + (r / (rows - 1)) * 0.6
    const gap = 165 * size
    const half = Math.ceil(mid / gap)
    const seats = Array.from({ length: half * 2 + 1 }, (_, i) => {
      const x = mid + (i - half) * gap + (r % 2 ? gap / 2 : 0)
      const late = r === 0 && i === half
      const thing = THINGS[KINDS[r % 3]](PAINT[(i * 2 + r) % PAINT.length])
      return `<g transform="translate(${x} ${floor(r)}) scale(${size})"><g class="${late ? 'wave-late' : 'wave-fan'}" data-at="${START + (x / W) * CROSS + r * 25}">${thing}</g></g>`
    }).join('')
    return `${seats}<rect x="-20" y="${floor(r) - 4}" width="${W + 40}" height="${H}" fill="${TIERS[r]}"/><rect x="-20" y="${floor(r) - 4}" width="${W + 40}" height="14" fill="#fff" opacity=".35"/>`
  }).join('')
  const dots = Array.from({ length: 8 }, (_, i) => `<circle cx="${Math.cos((i * Math.PI) / 4) * 24}" cy="${Math.sin((i * Math.PI) / 4) * 24}" r="7" opacity="${0.15 + i * 0.12}"/>`).join('')
  const words = (id, parts, color) =>
    `<g class="${id}">${parts.map((part, i) => `<text class="${id}${i}" x="${mid}" y="${(wide ? 118 : 160) + i * 96}" text-anchor="middle" font-size="${fitSize(part, 84, W - 60)}" style="fill:${color};stroke:#17355e;stroke-width:14px;paint-order:stroke;stroke-linejoin:round"></text>`).join('')}</g>`

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs><linearGradient id="wave-sky" x2="0" y2="1"><stop stop-color="#2f9fe0"/><stop offset="1" stop-color="#bdeeff"/></linearGradient></defs>
      <rect y="-60" width="${W}" height="${H + 60}" fill="url(#wave-sky)"/>
      ${crowd}
      <g class="wave-wait"><g transform="translate(${mid} ${top - 150})"><circle r="44" fill="#17355e"/><g class="wave-spin" fill="#fff">${dots}</g></g></g>
      ${words('wave-cheer', cheer, '#fff')}${words('wave-excuse', excuse, '#ffe14d')}`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  cheer.forEach((part, i) => write(`.wave-cheer${i}`, part))
  excuse.forEach((part, i) => write(`.wave-excuse${i}`, part))

  const up = (height) => [{ transform: 'none' }, { transform: `translateY(${-height}px) rotate(-7deg)`, offset: 0.4 }, { transform: `translateY(${8 - height}px) rotate(6deg)`, offset: 0.55 }, { transform: 'none' }]
  root.querySelectorAll('.wave-fan').forEach((fan, i) => {
    fan.id = `wave-fan${i}`
    move(`#wave-fan${i}`, up(78), { ms: 480, at: +fan.dataset.at, easing: 'ease-in-out' })
  })
  // Everybody is back in their seat when the message finally arrives.
  move('.wave-wait', [{ opacity: 0 }, { opacity: 1 }], { ms: 120, at: START + CROSS * 0.6 })
  move('.wave-spin', [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { ms: 700, repeat: 4, easing: 'steps(8)' })
  move('.wave-wait', [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: LATE + 330, fill: 'forwards' })
  move('.wave-late', up(150), { ms: 520, at: LATE + 330, repeat: 2, easing: 'ease-in-out' })
  move('.wave-cheer', [{ opacity: 1 }, { opacity: 0 }], { ms: 80, at: START + CROSS + 120 })
  move('.wave-excuse', [{ opacity: 0 }, { opacity: 1 }], { ms: 100, at: START + CROSS + 180 })
  playWhoosh(1.1)
  later(playSqueak, LATE + 330)
}
