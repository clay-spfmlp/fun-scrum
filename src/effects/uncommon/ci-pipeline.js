// A wall of four big signal lamps goes green one by one. The last one thinks about it.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playCountdownBlip, playPowerUp, playThump } from '../sound'

export const duration = 3800
export const assets = []
export const stage = '#12161f'

const GREEN_AT = [350, 720, 1090, 2350]
const HESITATE = 1400
const FLICKER = 3250
const LAMPS = [
  ['BUILD', 'on my machine'],
  ['LINT', 'rules: off'],
  ['TEST', '1,204 skipped'],
  ['DEPLOY', 'fine.'],
]
const GLASS = { off: ['#4a5160', '#2a303c', '#161a22'], yellow: ['#fffbe0', '#ffc928', '#b86a00'], green: ['#eafff0', '#2ee66b', '#04803a'] }

const bolt = (x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="#8b95a8"/><path d="M${x - 6} ${y - 4}l12 8" stroke="#2b313d" stroke-width="4"/>`
const glass = (kind) => `<circle r="122" fill="url(#cip-${kind})"/><path d="M-82-46Q-54-98 6-100Q-40-76-60-28Q-68-14-78-20Q-88-28-82-46Z" fill="#fff" opacity="${kind === 'off' ? 0.16 : 0.6}"/>`
const lit = (kind, i) => `<g class="cip-${kind}${i}"><circle r="260" fill="url(#cip-halo-${kind})"/>${glass(kind)}</g>`

const lamp = ([label, result], i, x, y) => `
  <g transform="translate(${x} ${y})">
    <rect x="-176" y="-176" width="352" height="500" rx="34" fill="#0b0e14"/><rect x="-168" y="-176" width="336" height="486" rx="30" fill="url(#cip-steel)"/>
    ${bolt(-140, -148)}${bolt(140, -148)}
    <circle r="148" fill="#0b0e14"/><circle r="138" fill="none" stroke="#6b7588" stroke-width="12"/>
    ${glass('off')}${lit('yellow', i)}${lit('green', i)}
    <path d="M-150 0A150 150 0 0 1 150 0L132-14A134 134 0 0 0-132-14Z" fill="#1c212c"/>
    <rect x="-146" y="168" width="292" height="74" rx="10" fill="#f3efe2"/><text y="224" text-anchor="middle" style="fill:#1a1f2a;font-size:56px;letter-spacing:2px">${label}</text>
    <text class="cip-result${i}" y="288" text-anchor="middle" style="fill:#7dffa8;font-size:34px">${result}</text>
    ${i === 3 ? '<text class="cip-think" y="288" text-anchor="middle" style="fill:#ffd45c;font-size:34px">hmm…</text>' : ''}
  </g>`

export function run(container, { winner } = {}) {
  const title = winner ? `${winner.toUpperCase()}’S PIPELINE` : 'THE PIPELINE'
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // Four across, or two by two on a phone.
  const spot = (i) => (wide ? [W / 2 + (i - 1.5) * 470, H * 0.4] : [225 + (i % 2) * 410, H * 0.23 + Math.floor(i / 2) * 545])
  const plateY = H * (wide ? 0.88 : 0.865)
  const stops = (colors) => colors.map((color, i) => `<stop offset="${[0, 0.5, 1][i]}" stop-color="${color}"/>`).join('')
  const halo = (kind, color) => `<radialGradient id="cip-halo-${kind}"><stop offset=".42" stop-color="${color}" stop-opacity=".65"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`
  // The cable that carries the good news from lamp to lamp.
  const cable = wide ? `M-20 ${H * 0.4}H${W + 20}` : `M${spot(0)[0]} ${spot(0)[1]}H${spot(1)[0]}V${spot(1)[1] + 400}H${spot(2)[0]}V${spot(2)[1]}H${spot(3)[0]}`

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        ${Object.entries(GLASS).map(([kind, colors]) => `<radialGradient id="cip-${kind}" cx=".45" cy=".4" r=".65">${stops(colors)}</radialGradient>`).join('')}
        ${halo('yellow', '#ffb300')}${halo('green', '#19e65e')}
        <linearGradient id="cip-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#566074"/><stop offset=".5" stop-color="#363e4e"/><stop offset="1" stop-color="#232936"/></linearGradient>
        <radialGradient id="cip-room" gradientUnits="userSpaceOnUse" cx="${W / 2}" cy="${H * 0.4}" r="${Math.max(W, H) * 0.7}"><stop offset="0" stop-color="#12d65a" stop-opacity=".5"/><stop offset="1" stop-color="#04401d" stop-opacity=".45"/></radialGradient>
        <pattern id="cip-wall" width="200" height="200" patternUnits="userSpaceOnUse"><path d="M0 0H200V200H0Z" fill="#1d2330"/><path d="M0 0H200V5H5V200H0Z" fill="#2c3445"/><path d="M200 0V200H0V195H195V0Z" fill="#0f131b"/><g fill="#3a4459"><circle cx="22" cy="22" r="6"/><circle cx="178" cy="22" r="6"/><circle cx="22" cy="178" r="6"/><circle cx="178" cy="178" r="6"/></g></pattern>
        <pattern id="cip-hazard" width="80" height="80" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)"><path d="M0 0H80V80H0Z" fill="#14171d"/><path d="M0 0H40V80H0Z" fill="#f2b90f"/></pattern>
      </defs>
      <path d="M0 0H${W}V${H}H0Z" fill="url(#cip-wall)"/>
      <path class="cip-flood" d="M0 0H${W}V${H}H0Z" fill="url(#cip-room)"/>
      <path d="M0 0H${W}V34H0ZM0 ${H - 34}H${W}V${H}H0Z" fill="url(#cip-hazard)"/>
      <path d="${cable}" fill="none" stroke="#090b10" stroke-width="44"/><path d="${cable}" fill="none" stroke="#525d72" stroke-width="12"/>
      ${LAMPS.map((item, i) => lamp(item, i, ...spot(i))).join('')}
      <text class="cip-title" x="${W / 2}" y="${wide ? 100 : 122}" text-anchor="middle" style="fill:#ffd166;font-size:${fitSize(title, wide ? 58 : 64, W * 0.8)}px;letter-spacing:3px"></text>
      <g class="cip-end"><text x="${W / 2}" y="${plateY}" text-anchor="middle" style="fill:#eafff0;stroke:#04260f;stroke-width:22px;paint-order:stroke;font-size:${wide ? 150 : 128}px">ALL GREEN</text></g>
      <text class="cip-freeze" x="${W / 2}" y="${plateY + (wide ? 66 : 96)}" text-anchor="middle" style="stroke:#04260f;stroke-width:14px;paint-order:stroke;font-size:${wide ? 56 : 64}px">Nobody move.</text>
      <style>.cip-end{transform-box:fill-box;transform-origin:center}</style>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.cip-title', title)

  const on = (selector, at, ms = 90, fill = 'both') => move(selector, [{ opacity: 0 }, { opacity: 1 }], { ms, at, fill })
  const off = (selector, at) => move(selector, [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at, fill: 'forwards' })
  GREEN_AT.forEach((at, i) => {
    const wait = i === 3 ? HESITATE : at - 230
    on(`.cip-yellow${i}`, wait)
    off(`.cip-yellow${i}`, at)
    on(`.cip-green${i}`, at)
    on(`.cip-result${i}`, at)
    later(() => {
      playThump()
      playChime([523.25 * [1, 1.26, 1.5, 2][i]], 0.3)
    }, at)
  })
  on('.cip-think', HESITATE)
  off('.cip-think', GREEN_AT[3])
  // Slow enough to be a worry and not a strobe.
  move('.cip-yellow3', [{ opacity: 1 }, { opacity: 0.35 }], { ms: 230, at: HESITATE + 100, repeat: 4, alternate: true, fill: 'none' })
  for (const at of [HESITATE, HESITATE + 460]) later(() => playCountdownBlip(), at)

  const all = GREEN_AT[3]
  on('.cip-flood', all, 200)
  on('.cip-end', all + 60)
  move('.cip-end', [{ transform: 'scale(1.7)' }, { transform: 'none' }], { ms: 240, at: all + 60, easing: 'cubic-bezier(.3,1.4,.5,1)' })
  on('.cip-freeze', all + 520)
  later(playPowerUp, all + 60)
  // Somebody moved.
  move('.cip-green3', [{ opacity: 0 }, { opacity: 0 }], { ms: 170, at: FLICKER, fill: 'none' })
  move('.cip-yellow3', [{ opacity: 1 }, { opacity: 1 }], { ms: 170, at: FLICKER, fill: 'none' })
  later(() => playCountdownBlip(), FLICKER)
}
