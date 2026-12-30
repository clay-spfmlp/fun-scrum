// The record scratch, the freeze frame, and the voice that explains how we got here.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playSample } from '../sound'

export const duration = 2800
export const assets = ['/sounds/record-scratch.mp3']
export const stage = '#0e7f86'

const [SCRATCH, FREEZE] = [480, 1060]
const LINES = [
  "You're probably wondering how they got picked.",
  'It was a wheel. It is always the wheel.',
  'Ten seconds ago, they were safe.',
  'They thought they were going last.',
]

// On a phone a long line goes on two rows, or it would be too small to read.
const halves = (text) => {
  const cut = text.indexOf(' ', text.length / 2 - 4)
  return cut < 0 ? [text] : [text.slice(0, cut), text.slice(cut + 1)]
}

export function run(container, { winner } = {}) {
  const who = winner ?? 'you'
  const yep = `Yep, that's ${who}.`
  const line = LINES[Math.floor(Math.random() * LINES.length)]
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // The things on a wide screen are laid out 1600 across, and this puts them in the middle.
  const side = wide ? (W - 1600) / 2 : 0
  const lines = wide ? [line] : halves(line)
  const R = wide ? 420 : 400
  const [x, y] = wide ? [side + 680, H / 2 - 70] : [W / 2, H * 0.43]
  const arm = wide ? [side + 1310, 170] : [W - 110, y - R - 150]
  // The needle rests on the outer grooves, to the right of the label.
  const tip = [x + R * 0.66, y + R * 0.3]
  const groove = (r) => `<circle r="${R * r}" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="3"/>`
  const knob = (kx, ky, r) => `<circle cx="${kx}" cy="${ky + 6}" r="${r}" fill="#064a50"/><circle cx="${kx}" cy="${ky}" r="${r}" fill="url(#djsc-metal)"/><path d="M${kx} ${ky}V${ky - r + 8}" stroke="#ff7a2f" stroke-width="8" stroke-linecap="round"/>`
  const controls = wide
    ? `${knob(1330, 560, 44)}${knob(1470, 560, 44)}<rect x="1290" y="670" width="230" height="22" rx="11" fill="#064a50"/><rect x="1385" y="645" width="42" height="72" rx="10" fill="url(#djsc-metal)"/><rect x="60" y="760" width="110" height="80" rx="16" fill="#ff7a2f"/><text x="115" y="811" text-anchor="middle" font-size="28">START</text>`
    : `${knob(110, H - 330, 52)}${knob(260, H - 330, 52)}<rect x="400" y="${H - 341}" width="360" height="22" rx="11" fill="#064a50"/><rect x="560" y="${H - 368}" width="46" height="76" rx="10" fill="url(#djsc-metal)"/><rect x="60" y="${H - 210}" width="150" height="90" rx="16" fill="#ff7a2f"/><text x="135" y="${H - 153}" text-anchor="middle" font-size="36">START</text>`

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="djsc-deck" x2="1" y2="1"><stop stop-color="#19b3b1"/><stop offset="1" stop-color="#0a6570"/></linearGradient>
        <linearGradient id="djsc-metal" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".5" stop-color="#a7adba"/><stop offset="1" stop-color="#e8ebf2"/></linearGradient>
        <linearGradient id="djsc-shine" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient>
        <linearGradient id="djsc-dark" x2="0" y2="1"><stop stop-color="#000" stop-opacity="0"/><stop offset=".4" stop-color="#000" stop-opacity=".82"/><stop offset="1" stop-color="#000" stop-opacity=".9"/></linearGradient>
      </defs>
      <g class="djsc-room">
        <rect y="-60" width="${W}" height="${H + 120}" fill="url(#djsc-deck)"/><g transform="translate(${side} 0)">${controls}</g>
        <circle cx="${x + 10}" cy="${y + 16}" r="${R + 24}" fill="#05383d" opacity=".6"/>
        <circle cx="${x}" cy="${y}" r="${R + 22}" fill="url(#djsc-metal)"/>
        <g transform="translate(${x} ${y})"><g class="djsc-record">
          <circle r="${R + 11}" fill="none" stroke="#3a3f4b" stroke-width="10" stroke-dasharray="10 14"/>
          <circle r="${R}" fill="#14131a"/>${[0.94, 0.88, 0.8, 0.75, 0.69, 0.61, 0.55, 0.48].map(groove).join('')}
          <circle r="${R * 0.39}" fill="#ff7a2f"/><circle r="${R * 0.36}" fill="none" stroke="#ffe1b8" stroke-width="5"/>
          <text y="${-R * 0.16}" text-anchor="middle" font-size="40">STAND-UP</text>
          <text class="djsc-label" y="${R * 0.15}" text-anchor="middle" font-size="${fitSize(who, 46, R * 0.66)}" style="fill:#3a1204"></text>
          <text y="${R * 0.25}" text-anchor="middle" font-size="20" style="fill:#ffe1b8">EXTENDED MIX</text>
          <circle r="12" fill="#e8ebf2"/>
        </g>
        <path d="M0 0L${-R * 0.8} ${-R * 0.55}A${R * 0.97} ${R * 0.97} 0 0 1 ${-R * 0.5} ${-R * 0.83}ZM0 0L${R * 0.8} ${R * 0.55}A${R * 0.97} ${R * 0.97} 0 0 1 ${R * 0.5} ${R * 0.83}Z" fill="url(#djsc-shine)"/></g>
        <circle cx="${arm[0]}" cy="${arm[1]}" r="84" fill="#064a50"/><circle cx="${arm[0]}" cy="${arm[1]}" r="66" fill="url(#djsc-metal)"/>
        <g class="djsc-arm" style="transform-origin:${arm[0]}px ${arm[1]}px">
          <path d="M${arm[0]} ${arm[1]}L${arm[0] - 20} ${tip[1] - 170}L${tip[0]} ${tip[1]}" fill="none" stroke="#4d5362" stroke-width="30" stroke-linejoin="round" stroke-linecap="round"/>
          <path d="M${arm[0]} ${arm[1]}L${arm[0] - 20} ${tip[1] - 170}L${tip[0]} ${tip[1]}" fill="none" stroke="#eef0f6" stroke-width="18" stroke-linejoin="round" stroke-linecap="round"/>
          <circle cx="${tip[0]}" cy="${tip[1]}" r="30" fill="#ff7a2f" stroke="#2a2d36" stroke-width="8"/><circle cx="${arm[0]}" cy="${arm[1]}" r="32" fill="#2a2d36"/>
        </g>
      </g>
      <g class="djsc-freeze">
        <rect y="${H - (wide ? 330 : 620)}" width="${W}" height="${wide ? 390 : 680}" fill="url(#djsc-dark)"/>
        <path d="M${wide ? W - 120 : 60} 60h22v80h-22Zm40 0h22v80h-22Z" fill="#fff"/>
        <text class="djsc-yep" x="${W / 2}" y="${H - (wide ? 135 : 280)}" text-anchor="middle" font-size="${fitSize(yep, wide ? 96 : 76, W - 80)}" style="fill:#ffd166"></text>
        ${lines.map((_, i) => `<text class="djsc-line${i}" x="${W / 2}" y="${H - (wide ? 58 : 190) + i * 68}" text-anchor="middle" font-size="${Math.min(54, (W - 60) / Math.max(...lines.map((l) => l.length)) / 0.6)}"></text>`).join('')}
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.djsc-label', who)
  write('.djsc-yep', yep)
  lines.forEach((part, i) => write(`.djsc-line${i}`, part))

  // Round it goes, back and forth under the scratch, and still with the name the right way up.
  const turn = (deg) => ({ transform: `rotate(${deg}deg)` })
  move('.djsc-record', [turn(-190), turn(0)], { ms: SCRATCH, easing: 'linear' })
  move('.djsc-record', [turn(0), turn(-75), turn(20), turn(-50), turn(-6)], { ms: FREEZE - SCRATCH, at: SCRATCH, easing: 'ease-in-out', fill: 'forwards' })
  move('.djsc-arm', [turn(0), turn(7), turn(2), turn(9)], { ms: 420, at: SCRATCH, fill: 'forwards' })
  move('.djsc-room', [{ transform: 'none' }, { transform: 'translate(-14px,6px)' }, { transform: 'translate(12px,-6px)' }, { transform: 'none' }], { ms: 260, at: SCRATCH, repeat: 2, fill: 'none' })
  move('.djsc-room', [{ filter: 'none' }, { filter: 'grayscale(.85) brightness(.8)' }], { ms: 60, at: FREEZE, fill: 'forwards' })
  move('.djsc-freeze', [{ opacity: 0 }, { opacity: 1 }], { ms: 90, at: FREEZE })
  later(() => playSample('/sounds/record-scratch.mp3'), SCRATCH)
}
