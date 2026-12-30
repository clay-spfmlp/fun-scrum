// Achievement Unlocked: the console noticed. It is worth almost no points, and almost nobody has it.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playPop } from '../sound'

export const duration = 2800
export const assets = ['/images/platinum-trophy.webp']
export const stage = '#0b1620'

const [POP, OPEN] = [380, 640]
const FEATS = [
  ['Unmuted on the First Try', 5, '0.3%'],
  ['Read the Whole Ticket', 10, '0.8%'],
  ['Truly Had No Blockers', 15, '0.1%'],
  ['Closed a Browser Tab', 5, '0.4%'],
  ['Camera On Before Coffee', 20, '0.2%'],
]
const CUP = 'M-34 -46H34V-14Q34 20 0 24Q-34 20 -34 -14ZM-7 22H7V38H26V50H-26V38H-7Z'

// Covers for the games on the home screen, 300 by 300.
const COVERS = [
  ['#ff7a3d', '#a3122a', 'SPRINT', 'RACER', '<path d="M0 300L120 130H180L300 300Z" fill="#2a1030"/><path d="M144 150h12l4 30h-20ZM136 200h28l8 60h-44Z" fill="#ffd23f"/><circle cx="235" cy="120" r="28" fill="#ffe9a8"/>'],
  ['#38d39f', '#0b5a63', 'MERGE', 'QUEST', '<path d="M0 300V230L80 150L150 220L220 130L300 220V300Z" fill="#083f47"/><path d="M95 270V180M95 235Q95 200 190 200V270" stroke="#fff" stroke-width="12" fill="none"/><circle cx="95" cy="172" r="17" fill="#ffd23f"/><circle cx="190" cy="192" r="17" fill="#ffd23f"/>'],
  ['#8a6bff', '#2a1a7a', 'INBOX', 'ZERO', '<rect x="50" y="140" width="200" height="126" rx="12" fill="#efeaff"/><path d="M52 148L150 218L248 148" fill="none" stroke="#5a3fd0" stroke-width="12"/>'],
  ['#4db5ff', '#123a8a', 'CLOUD', 'TYCOON', '<path d="M70 250a42 42 0 0 1 4-84a62 62 0 0 1 118-14a50 50 0 0 1 40 98Z" fill="#fff"/><path d="M110 210h80" stroke="#4db5ff" stroke-width="14" stroke-linecap="round"/>'],
]

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const [left, top] = [-W / 2, -H / 2]
  const name = winner || 'Player 1'
  const [feat, points, rare] = FEATS[Math.floor(Math.random() * FEATS.length)]
  const line = `${points}G - ${feat}`
  const caseY = wide ? -70 : -H * 0.1
  const popY = wide ? -top - 110 : H * 0.36
  const long = wide ? 1040 : 800 // the pop-up when it is open
  const spots = wide ? [[-740, -230], [-740, 80], [440, -230], [440, 80]] : [[-390, H * 0.12], [-180, H * 0.12], [30, H * 0.12], [240, H * 0.12]]
  const tile = wide ? 0.94 : 0.5

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="ach-back" x2=".4" y2="1"><stop offset="0" stop-color="#1f5a4a"/><stop offset=".5" stop-color="#10303a"/><stop offset="1" stop-color="#0a121c"/></linearGradient>
        <linearGradient id="ach-beam" x2="0" y2="1"><stop offset="0" stop-color="#eafcff" stop-opacity=".75"/><stop offset="1" stop-color="#bff3ff" stop-opacity=".05"/></linearGradient>
        <linearGradient id="ach-wood" x2="0" y2="1"><stop offset="0" stop-color="#46586a"/><stop offset="1" stop-color="#1a2531"/></linearGradient>
        <radialGradient id="ach-glow"><stop offset="0" stop-color="#9ff0ff" stop-opacity=".7"/><stop offset="1" stop-color="#9ff0ff" stop-opacity="0"/></radialGradient>
        ${COVERS.map(([from, to], i) => `<linearGradient id="ach-c${i}" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`).join('')}
        <clipPath id="ach-tile"><rect width="300" height="300" rx="14"/></clipPath>
        <clipPath id="ach-pill"><rect class="ach-wide" x="${-long / 2}" y="-68" width="${long}" height="136" rx="68"/></clipPath>
      </defs>
      <path d="M${-W} ${-H}H${W}V${H}H${-W}Z" fill="url(#ach-back)"/>
      <path d="M${left} ${top + H * 0.55}Q0 ${top + H * 0.3} ${-left} ${top + H * 0.62}V${-top}H${left}Z" fill="#fff" opacity=".04"/>
      <circle cx="${left + 84}" cy="${top + 72}" r="38" fill="#7bd13c"/><path d="M${left + 84} ${top + 76}m-20 20a20 20 0 0 1 40 0ZM${left + 84} ${top + 62}m-13 0a13 13 0 1 0 26 0a13 13 0 1 0 -26 0" fill="#fff"/>
      <text class="ach-name" x="${left + 140}" y="${top + 86}" font-size="${fitSize(name, 42, W * 0.5)}"></text>
      <text x="${-left - 50}" y="${top + 86}" text-anchor="end" font-size="40" style="font-weight:600">9:00 AM</text>
      ${COVERS.map(([, , a, b, picture], i) => `<g transform="translate(${spots[i]}) scale(${tile})"><rect x="6" y="10" width="300" height="300" rx="14" fill="#0006"/><g clip-path="url(#ach-tile)"><path d="M0 0H300V300H0Z" fill="url(#ach-c${i})"/>${picture}<text x="22" y="58" font-size="50">${a}</text><text x="22" y="106" font-size="50">${b}</text></g></g>`).join('')}
      <g transform="translate(0 ${caseY}) scale(${wide ? 1 : 1.18})">
        <rect x="-240" y="-280" width="480" height="576" rx="16" fill="url(#ach-wood)"/><rect x="-216" y="-252" width="432" height="420" fill="#0a1a24"/>
        <path d="M-70 -252H70L200 168H-200Z" fill="url(#ach-beam)"/>
        <circle class="ach-glow" cy="-50" r="230" fill="url(#ach-glow)"/>
        <ellipse cy="146" rx="130" ry="18" fill="#000" opacity=".5"/>
        <image href="/images/platinum-trophy.webp" x="-130" y="-238" width="260" height="388"/>
        <path d="M-216 -252H-90L-216 60ZM216 168H150L216 -20Z" fill="#fff" opacity=".12"/><rect x="-216" y="-252" width="432" height="420" fill="none" stroke="#8fb0c4" stroke-width="5"/>
        <g text-anchor="middle"><text y="226" font-size="58" style="fill:#7ff0ff">${rare}</text><text y="272" font-size="30" style="font-weight:700">of players have this</text></g>
      </g>
      <g transform="translate(0 ${popY})"><g class="ach-pop">
        <g clip-path="url(#ach-pill)"><rect x="${-long / 2}" y="-68" width="${long}" height="136" fill="#2b2f36"/><g class="ach-words">
          <text x="${-long / 2 + 160}" y="-10" font-size="40" style="font-weight:600">Achievement unlocked</text>
          <text x="${-long / 2 + 160}" y="42" font-size="${Math.min(48, (long - 210) / (line.length * 0.56))}">${line}</text></g></g>
        <g class="ach-icon"><circle r="68" fill="#107c10"/><circle r="56" fill="#17a317"/><path d="${CUP}" fill="#fff"/><path d="M-34 -36H-52Q-52 -4 -28 0M34 -36H52Q52 -4 28 0" fill="none" stroke="#fff" stroke-width="8"/></g>
      </g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${left} ${top} ${W} ${H}`)
  write('.ach-name', name)

  // A round icon first; then it rolls left and the message opens out of it.
  move('.ach-pop', [{ transform: 'translateY(60px) scale(0)' }, { transform: 'scale(1.15)', offset: 0.7 }, { transform: 'none' }], { ms: OPEN - POP - 40, at: POP })
  move('.ach-icon', [{ transform: 'none' }, { transform: `translateX(${68 - long / 2}px) rotate(-360deg)` }], { ms: 340, at: OPEN, easing: 'ease-in-out' })
  move('.ach-wide', [{ transform: `scaleX(${136 / long})` }, { transform: 'none' }], { ms: 340, at: OPEN, easing: 'ease-in-out' })
  move('.ach-words', [{ opacity: 0 }, { opacity: 1 }], { ms: 160, at: OPEN + 260 })
  move('.ach-glow', [{ opacity: 0.35 }, { opacity: 1 }], { ms: 600, at: OPEN, repeat: Infinity, alternate: true })

  later(playPop, POP)
  later(() => playChime([783.99, 1046.5, 1567.98], 0.14), OPEN)
}
