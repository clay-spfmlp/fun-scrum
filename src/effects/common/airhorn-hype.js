// An air horn, much too close, and a sound meter that reports who is awake now.
import { screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playAirhorn } from '../sound'

export const duration = 2700
export const assets = []
export const stage = '#ffb703'

const START = 260
const BLASTS = [0, 400, 720].map((at) => START + at) // when playAirhorn() blows
const LEVELS = [96, 121, 148]
const CASUALTIES = ['NEIGHBORS: AWAKE', 'NOISE CANCELLING: CANCELLED', 'THE CLIENT: HEARD THAT', 'BUILDING SECURITY: ON THE WAY']
const BARS = 18

// The can stands on y 440 and blows to the right from (500, -130).
const HORN = `
  <ellipse cx="0" cy="446" rx="165" ry="22" fill="#7a3b00" opacity=".35"/>
  <path d="M-112 34Q-112 0 -70 -8H70Q112 0 112 34V414Q112 440 80 440H-80Q-112 440 -112 414Z" fill="url(#ahrn-red)"/>
  <path d="M-112 120H112V330H-112Z" fill="#fff6e0"/><path d="M-112 120H112V330H-112Z" fill="url(#ahrn-shade)"/>
  <path d="M-112 108H112V120H-112ZM-112 330H112V342H-112Z" fill="#ffc52e"/>
  <text y="212" text-anchor="middle" font-size="68" style="fill:#d3101f">LOUD</text>
  <text y="254" text-anchor="middle" font-size="24" style="fill:#2b1a12">FOR INDOOR USE*</text>
  <text y="298" text-anchor="middle" font-size="17" style="fill:#6b5345">*please don't</text>
  <path d="M-112 400H112V414Q112 440 80 440H-80Q-112 440 -112 414Z" fill="url(#ahrn-chrome)"/>
  <path d="M-74 -8Q-74 -34 -52 -34H52Q74 -34 74 -8L82 8H-82Z" fill="url(#ahrn-chrome)"/>
  <g class="ahrn-button"><rect x="-44" y="-236" width="88" height="62" rx="16" fill="#d3101f"/><rect x="-34" y="-230" width="68" height="12" rx="6" fill="#fff" opacity=".5"/></g>
  <rect x="-84" y="-196" width="168" height="166" rx="26" fill="#23252d"/><rect x="-70" y="-186" width="140" height="20" rx="10" fill="#fff" opacity=".18"/>
  <g class="ahrn-bell">
    <path d="M70 -158H130C270 -160 380 -190 484 -282V22C380 -70 270 -100 130 -102H70Z" fill="url(#ahrn-chrome-up)"/>
    <path d="M130 -146C280 -148 390 -178 476 -252" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".85"/>
    <rect x="84" y="-170" width="34" height="80" rx="9" fill="#d3101f"/>
    <ellipse cx="484" cy="-130" rx="46" ry="156" fill="url(#ahrn-chrome-up)"/><ellipse cx="490" cy="-130" rx="34" ry="136" fill="#3a0a12"/><ellipse cx="497" cy="-130" rx="20" ry="92" fill="#12040a"/>
  </g>`

export function run(container, { winner } = {}) {
  const who = (winner ?? 'You').toUpperCase()
  const reports = ['WHOLE TEAM: AWAKE', CASUALTIES[Math.floor(Math.random() * CASUALTIES.length)], `${who}: IN THE BUILDING`]
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // The things on a wide screen are laid out 1600 across, and this puts them in the middle.
  const side = wide ? (W - 1600) / 2 : 0
  const can = wide ? { x: side + 250, y: H / 2 - 70, s: 1.12 } : { x: 170, y: H * 0.34, s: 0.98 }
  const mouth = { x: can.x + 500 * can.s, y: can.y - 130 * can.s }
  const panel = wide ? { x: side + 890, y: H / 2 - 20, w: 660 } : { x: 50, y: H * 0.66, w: 760 }
  const inner = panel.w - 70

  const rays = Array.from({ length: 16 }, (_, i) => {
    const [a, b] = [i, i + 0.5].map((n) => (n * Math.PI) / 8)
    return `<path d="M${mouth.x} ${mouth.y}L${mouth.x + Math.cos(a) * 2600} ${mouth.y + Math.sin(a) * 2600}L${mouth.x + Math.cos(b) * 2600} ${mouth.y + Math.sin(b) * 2600}Z"/>`
  }).join('')
  // Arcs that open to the right, like the sound itself.
  const arcs = [130, 220, 310].map((r) => `<path d="M${r * 0.6} ${-r * 0.8}A${r} ${r} 0 0 1 ${r * 0.6} ${r * 0.8}"/>`).join('')
  const bars = Array.from({ length: BARS }, (_, i) => {
    const step = inner / BARS
    return `<rect class="ahrn-bar${i}" x="${panel.x + 35 + i * step}" y="${panel.y + 160}" width="${step - 8}" height="54" rx="6" fill="${i < 7 ? '#3ddc84' : i < 12 ? '#ffc52e' : '#ff3b3b'}"/>`
  }).join('')

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="ahrn-red"><stop stop-color="#7d0713"/><stop offset=".22" stop-color="#ff5a5f"/><stop offset=".34" stop-color="#e31b2b"/><stop offset=".75" stop-color="#b80d1c"/><stop offset="1" stop-color="#5e040d"/></linearGradient>
        <linearGradient id="ahrn-shade"><stop stop-color="#5b2a10" stop-opacity=".5"/><stop offset=".25" stop-color="#fff" stop-opacity=".5"/><stop offset=".6" stop-color="#5b2a10" stop-opacity="0"/><stop offset="1" stop-color="#5b2a10" stop-opacity=".6"/></linearGradient>
        <linearGradient id="ahrn-chrome"><stop stop-color="#5c6270"/><stop offset=".25" stop-color="#fff"/><stop offset=".45" stop-color="#9aa1b0"/><stop offset=".7" stop-color="#e6e9f0"/><stop offset="1" stop-color="#4b505d"/></linearGradient>
        <linearGradient id="ahrn-chrome-up" x2="0" y2="1"><stop stop-color="#c9ced9"/><stop offset=".3" stop-color="#fff"/><stop offset=".5" stop-color="#7c8393"/><stop offset=".62" stop-color="#d3101f"/><stop offset=".8" stop-color="#8d0714"/><stop offset="1" stop-color="#ff8a7a"/></linearGradient>
      </defs>
      <g fill="#ffd34d">${rays}</g>
      <g transform="translate(${mouth.x} ${mouth.y})">${BLASTS.map((_, i) => `<g class="ahrn-rings${i}" fill="none" stroke="${i === 1 ? '#fff' : '#e31b2b'}" stroke-width="20" stroke-linecap="round">${arcs}</g>`).join('')}</g>
      <g transform="translate(${can.x} ${can.y}) scale(${can.s})"><g class="ahrn-can">${HORN}</g></g>
      <rect x="${panel.x}" y="${panel.y}" width="${panel.w}" height="340" rx="30" fill="#1a1420"/><rect x="${panel.x + 8}" y="${panel.y + 8}" width="${panel.w - 16}" height="324" rx="24" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="4"/>
      <text class="ahrn-level" x="${panel.x + 35}" y="${panel.y + 124}" font-size="110">41</text><text x="${panel.x + panel.w - 35}" y="${panel.y + 124}" text-anchor="end" font-size="52" style="fill:#a99bb5">DECIBELS</text>
      <rect x="${panel.x + 31}" y="${panel.y + 156}" width="${inner}" height="62" rx="8" fill="#0c0910"/>${bars}
      <text class="ahrn-report" x="${panel.x + panel.w / 2}" y="${panel.y + 288}" text-anchor="middle" font-size="42">MEETING ROOM: ASLEEP</text>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)

  for (let i = 5; i < BARS; i++) move(`.ahrn-bar${i}`, [{ opacity: 0.12 }, { opacity: 1 }], { ms: 60, at: BLASTS[i < 10 ? 0 : i < 14 ? 1 : 2] + (i % 5) * 14 })
  BLASTS.forEach((at, i) => {
    move(`.ahrn-rings${i}`, [{ opacity: 0, transform: 'scale(.35)' }, { opacity: 1, transform: 'scale(.6)', offset: 0.15 }, { opacity: 0, transform: `scale(${2 + i * 0.5})` }], { ms: 620, at })
    move('.ahrn-button', [{ transform: 'none' }, { transform: 'translateY(34px)', offset: 0.15 }, { transform: 'translateY(34px)', offset: 0.8 }, { transform: 'none' }], { ms: 300, at, fill: 'none' })
    move('.ahrn-can', [{ transform: 'none' }, { transform: 'translate(-16px,4px) rotate(-2.5deg)' }, { transform: 'translate(-8px,-4px) rotate(-1deg)' }, { transform: 'translate(-16px,4px) rotate(-2.5deg)' }, { transform: 'none' }], { ms: 310, at, fill: 'none' })
    later(() => {
      write('.ahrn-level', LEVELS[i])
      write('.ahrn-report', reports[i])
      const report = root.querySelector('.ahrn-report')
      report.setAttribute('font-size', fitSize(reports[i], 48, inner))
      report.style.fill = i === 2 ? '#ffd166' : '#fff'
      screenShake(container, { duration: 260 })
    }, at)
  })
  later(playAirhorn, START)
}
