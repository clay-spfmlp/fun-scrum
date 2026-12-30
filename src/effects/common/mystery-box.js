// Mystery Box: the star of the shop window. It could hold anything, and it holds that.
import { confettiBurst } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playPop, playThump, playTypewriter } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#1d1147'

const [SHAKE, OPEN, WORDS] = [150, 1000, 1350]

// The box: 400 wide, standing on y 0, its lid apart so that it can fly off.
const BOX = `
  <path d="M-200-290H200V0H-200Z" fill="url(#mbx-side)"/><path d="M110-290h90V0h-90Z" fill="#000" opacity=".14"/><path d="M-200-290H200v26H-200Z" fill="#000" opacity=".2"/>
  <text y="-50" text-anchor="middle" font-size="250" style="fill:#ffe14d;stroke:#4a0d5e;stroke-width:16px;paint-order:stroke">?</text>`
const LID = `
  <path d="M0-372C-60-470-190-450-160-390-130-350-50-360 0-372 60-470 190-450 160-390 130-350 50-360 0-372Z" fill="#ffd23f" stroke="#4a0d5e" stroke-width="8"/><path d="M-120-400q40-26 90 14M120-400q-40-26-90 14" fill="none" stroke="#d98e00" stroke-width="9" stroke-linecap="round"/><circle cy="-374" r="28" fill="#ffe680" stroke="#4a0d5e" stroke-width="8"/>
  <rect x="-222" y="-360" width="444" height="84" rx="12" fill="#ff5fa2"/><path d="M-222-300H222v14q0 10-12 10H-210q-12 0-12-10Z" fill="#c22f76"/><rect x="-30" y="-360" width="60" height="84" fill="#ffd23f"/>`
// Each prize is centered on 0 0 and about 300 high.
const PRIZES = [
  ['A SMALLER BOX', '(DO NOT ASK WHAT IS IN IT)', `<g transform="translate(0 150) scale(.78)">${BOX}${LID}</g>`],
  ['A BUG', 'STATUS: CANNOT REPRODUCE', `
    <path d="M-130-110Q-150-90-150-60V110Q-150 150-110 150H110Q150 150 150 110V-60Q150-90 130-110Z" fill="#d8f6ff" opacity=".45" stroke="#fff" stroke-width="8"/><rect x="-140" y="-156" width="280" height="50" rx="12" fill="#c98b3c"/><path d="M-120-131H120" stroke="#8f5b1c" stroke-width="7" stroke-dasharray="14 12"/>
    <g stroke="#1b2a1c" stroke-width="10" stroke-linecap="round" fill="none"><path d="M-62-10-104-34M-70 26H-116M-60 60-98 88M62-10 104-34M70 26H116M60 60 98 88M-18-60-40-92M18-60 40-92"/></g><ellipse cy="28" rx="70" ry="74" fill="#54c442" stroke="#1b2a1c" stroke-width="8"/><path d="M0-10V100" stroke="#1b2a1c" stroke-width="7"/><circle cx="-34" cy="30" r="13" fill="#1f7a2b"/><circle cx="34" cy="30" r="13" fill="#1f7a2b"/><circle cx="-26" cy="70" r="9" fill="#1f7a2b"/><circle cx="26" cy="70" r="9" fill="#1f7a2b"/>
    <path d="M-56-10Q-50-66 0-66T56-10Q0 12-56-10Z" fill="#1b2a1c"/><circle cx="-22" cy="-32" r="16" fill="#fff"/><circle cx="22" cy="-32" r="16" fill="#fff"/><circle cx="-18" cy="-30" r="7"/><circle cx="26" cy="-30" r="7"/><path d="M-112-70V90" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".8"/>`],
  ['AN EMAIL', 'IT COULD HAVE BEEN THIS MEETING', `
    <path d="M-120-150H120V60H-120Z" fill="#fff"/><path d="M-90-116H50M-90-80H90M-90-44H70" stroke="#aeb8d6" stroke-width="13" stroke-linecap="round"/><path d="M-190-40 0 80 190-40V150H-190Z" fill="#ffe9b8"/><path d="M-190 150-20 50Q0 40 20 50L190 150Z" fill="#ffd98a"/><path d="M-190-40V150H190V-40" fill="none" stroke="#4a2a10" stroke-width="8" stroke-linejoin="round"/><path d="M-190-40 0 80 190-40" fill="none" stroke="#4a2a10" stroke-width="8"/>
    <circle cx="180" cy="-50" r="46" fill="#ff3b4e" stroke="#fff" stroke-width="8"/><text x="180" y="-28" text-anchor="middle" font-size="62">1</text>`],
]

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const who = `${(winner || 'You').toUpperCase()} WON`
  const [prize, note, art] = PRIZES[Math.floor(Math.random() * PRIZES.length)]
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const floor = H * (wide ? 0.9 : 0.72)
  const size = wide ? 0.88 : 1.15
  const awning = wide ? 130 : 200
  const side = wide ? 190 : 80
  const stripes = wide ? 16 : 10
  const step = W / stripes
  // Words beside the box on a wide screen, below it on a phone.
  const [boxX, x, y, room] = wide ? [-310, 310, H * 0.42, 660] : [0, 0, floor + 150, 730]

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs><linearGradient id="mbx-side" x2="0" y2="1"><stop stop-color="#b14be8"/><stop offset="1" stop-color="#7a22b8"/></linearGradient>
        <linearGradient id="mbx-cloth"><stop stop-color="#8f1238"/><stop offset=".5" stop-color="#e0315f"/><stop offset="1" stop-color="#8f1238"/></linearGradient>
        <radialGradient id="mbx-glow"><stop stop-color="#fff6c2"/><stop offset=".35" stop-color="#ffd23f" stop-opacity=".7"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient></defs>
      <rect x="${-W}" y="-60" width="${W * 2}" height="${H + 120}" fill="#2b1a6b"/>
      ${every(wide ? 40 : 45, (i) => { const cols = wide ? 10 : 5; const [cx, cy] = [-W / 2 + ((i % cols) + (Math.floor(i / cols) % 2 ? 0.9 : 0.4)) * (W / cols), awning + 110 + Math.floor(i / cols) * 170]; return `<text x="${cx}" y="${cy}" text-anchor="middle" font-size="110" transform="rotate(${(i % 3) * 14 - 14} ${cx} ${cy})" style="fill:#3d2a8c">?</text>` })}
      <g transform="translate(${boxX} ${floor - 260 * size})"><circle class="mbx-idle" r="${430 * size}" fill="url(#mbx-glow)" opacity=".4"/><g class="mbx-rays" style="transform-origin:0 0">${every(12, (i) => `<path d="M0 0-90-1400H90Z" fill="#ffd23f" opacity=".2" transform="rotate(${i * 30})"/>`)}<circle r="560" fill="url(#mbx-glow)"/></g></g>
      <rect x="${-W / 2}" y="${floor}" width="${W}" height="${H}" fill="#150b38"/><rect x="${-W / 2}" y="${floor}" width="${W}" height="14" fill="#6c4fd0"/>
      <ellipse cx="${boxX}" cy="${floor + 6}" rx="${310 * size}" ry="${40 * size}" fill="#ff5fa2"/><ellipse cx="${boxX}" cy="${floor - 6}" rx="${310 * size}" ry="${38 * size}" fill="#ffc1da"/>
      ${[-1, 1].map((s) => `<g transform="scale(${s} 1)">${every(3, (i) => `<path d="M${-W / 2 + (i * side) / 3} ${awning}h${side / 3}q-10 ${H * 0.4} 0 ${floor - awning + 14}h${-side / 3}Z" fill="url(#mbx-cloth)"/>`)}</g>`).join('')}
      ${every(stripes, (i) => `<path d="M${-W / 2 + i * step} 0h${step}V${awning - 30}a${step / 2} 44 0 0 1 ${-step} 0Z" fill="${i % 2 ? '#fff4e0' : '#ff5a4e'}"/>`)}<rect x="${-W}" y="-60" width="${W * 2}" height="${60 + awning * 0.3}" fill="#c23f3a"/>
      <g transform="translate(${boxX} ${floor - 8}) scale(${size})"><g class="mbx-all" style="transform-origin:0 0">
        <path d="M-200-290h400l-30-24h-340Z" fill="#3a0d57"/>
        <g class="mbx-prize"><g transform="translate(0 -440) scale(1.05)">${art}</g></g>${BOX}<g class="mbx-lid" style="transform-box:fill-box;transform-origin:center">${LID}</g></g></g>
      <g text-anchor="middle"><text class="mbx-tease" x="${x}" y="${y + 90}" font-size="${wide ? 96 : 88}" style="fill:#ffe14d">WHAT’S INSIDE?</text>
        <g class="mbx-words"><text class="mbx-who" x="${x}" y="${y}" font-size="${fitSize(who, 90, room)}"></text><text x="${x}" y="${y + 125}" font-size="${fitSize(prize, 130, room)}" style="fill:#ffe14d">${prize}</text><text x="${x}" y="${y + 205}" font-size="${fitSize(note, 50, room)}" style="fill:#ffc1da">${note}</text></g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} 0 ${W} ${H}`)
  write('.mbx-who', who)

  move('.mbx-all', [{ transform: 'none' }, { transform: 'rotate(-5deg) translateY(-16px)', offset: 0.25 }, { transform: 'none', offset: 0.5 }, { transform: 'rotate(5deg) translateY(-16px)', offset: 0.75 }, { transform: 'none' }], { ms: 210, at: SHAKE, repeat: 4, easing: 'linear', fill: 'none' })
  move('.mbx-lid', [{ transform: 'none', opacity: 1 }, { transform: 'translate(-60px,-560px) rotate(-70deg)', opacity: 1, offset: 0.6 }, { transform: 'translate(-160px,-900px) rotate(-150deg)', opacity: 0 }], { ms: 480, at: OPEN })
  move('.mbx-rays', [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1) rotate(8deg)', offset: 0.2 }, { opacity: 1, transform: 'rotate(26deg)' }], { ms: duration - OPEN, at: OPEN, easing: 'linear' })
  move('.mbx-prize', [{ opacity: 0, transform: 'translateY(330px) scale(.6)' }, { opacity: 1, transform: 'translateY(-34px)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 420, at: OPEN + 60 })
  move('.mbx-tease', [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: OPEN })
  move('.mbx-words', [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { ms: 160, at: WORDS })

  playTypewriter(0.8)
  later(() => {
    playPop()
    playThump()
    confettiBurst({ colors: ['#ffd23f', '#ff5fa2', '#b14be8', '#ffffff'], particleCount: 90, origin: { x: wide ? 0.31 : 0.5, y: 0.5 } })
  }, OPEN)
  later(() => playChime(), WORDS)
}
