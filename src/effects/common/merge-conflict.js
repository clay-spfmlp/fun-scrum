// Merge Conflict: two versions, three buttons, and everybody knows which one gets clicked.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playErrorChord, playPop, playTypewriter } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#1b1e28'

const CLICK = 1450
const BUTTONS = ['Accept yours', 'Accept theirs', 'Accept both and hope']
// When the cursor gets to each button.
const HOVERS = [380, 820, 1250]

// [your two lines, their two lines]
const SIDES = [
  [["status: 'almost done',", "eta: 'today',"], ["status: 'almost started',", "eta: 'a today',"]],
  [['tabs: true,', 'spaces: never,'], ['tabs: never,', 'spaces: true,']],
  [['timeout: 5000,', '// do not change'], ['timeout: 5001,', '// had to change']],
]
const RESULTS = [
  ['1 conflict resolved.', '14 new conflicts.'],
  ['Both accepted.', 'Both are wrong.'],
  ['Merged!', 'Nobody run it.'],
]
const pick = (list) => list[Math.floor(Math.random() * list.length)]

export function run(container, { winner } = {}) {
  const whose = `>>>>>>> ${winner ? `${winner}'s` : 'theirs'}`
  const [yours, theirs] = pick(SIDES)
  const [good, bad] = pick(RESULTS)
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const [step, size, gutter] = wide ? [68, 50, 130] : [88, 46, 84]
  const codeY = wide ? 218 : 580
  const mono = "font-family:Consolas,Menlo,'DejaVu Sans Mono',monospace"
  // Side by side, or stacked on a phone.
  const spots = wide
    ? [[gutter, 88, 370], [gutter + 390, 88, 390], [gutter + 800, 88, 620]]
    : [0, 1, 2].map((i) => [50, 140 + i * 130, 760])
  const tall = wide ? 96 : 112

  // [text, tint, text color, how many lines above it disappear]
  const rows = [
    ['const standup = {', '', '#c792ea', 0],
    ['<<<<<<< yours', '#1f7a5c', '#8dffd2', 0],
    ...yours.map((text) => [`  ${text}`, '#17493d', '#fff', 1]),
    ['=======', '#3a4152', '#aab4cc', 1],
    ...theirs.map((text) => [`  ${text}`, '#1f3f6e', '#fff', 2]),
    [whose, '#2c66b8', '#cfe4ff', 2],
    ['}', '', '#c792ea', 3],
  ]
  const isMarker = (i) => i === 1 || i === 4 || i === 7
  const code = rows.map(([text, tint, color, up], i) => {
    const y = codeY + i * step
    return `<g class="${isMarker(i) ? 'mcf-marker' : `mcf-up${up}`}">${tint ? `<path d="M0 ${y}H${W}v${step + 1}H0Z" fill="${tint}"/>` : ''}
      <text x="${gutter - 30}" y="${y + step * 0.7}" text-anchor="end" font-size="${size * 0.72}" style="${mono};fill:#7f8aa6;font-weight:400">${i + 41}</text>
      <text class="mcf-row${i}" x="${gutter}" y="${y + step * 0.72}" font-size="${text === whose ? fitSize(text, size, W - gutter) : size}" xml:space="preserve" style="${mono};fill:${color};font-weight:700"></text></g>`
  }).join('')
  const buttons = BUTTONS.map((label, i) => {
    const [x, y, w] = spots[i]
    const box = `x="${x}" y="${y}" width="${w}" height="${tall}" rx="16"`
    return `<g class="mcf-button${i}"><rect ${box} fill="#343b4e" stroke="#5a6480" stroke-width="4"/><rect class="mcf-hot${i}" ${box} fill="${['#1f9d72', '#2f7fe0', '#ff8a1f'][i]}" stroke="#fff" stroke-width="6"/>
      <text x="${x + w / 2}" y="${y + tall / 2 + 17}" text-anchor="middle" font-size="${wide ? 50 : 56}">${label}</text></g>`
  }).join('')
  const toast = wide ? { y: 655, h: 205, w: 1100 } : { y: 1180, h: 300, w: 780 }

  const { root, move } = scene(container, {
    duration,
    background: stage,
    svg: `
      <style>.mcf-button2,.mcf-toast{transform-box:fill-box;transform-origin:center}</style>
      <path d="M0 0H${W}V64H0Z" fill="#11131a"/><path d="M0 0H${wide ? 400 : 370}V64H0Z" fill="#1b1e28"/><path d="M0 0H${wide ? 400 : 370}V6H0Z" fill="#ff8a1f"/>
      <text x="36" y="46" font-size="36" style="fill:#ffb36b">standup.js  !</text>
      ${code}${buttons}
      <path d="M0 ${H - 36}H${W}V${H}H0Z" fill="#7a3fd1"/>
      <g class="mcf-toast"><rect x="${W / 2 - toast.w / 2}" y="${toast.y}" width="${toast.w}" height="${toast.h}" rx="30" fill="#2a0f16" stroke="#ff5a5a" stroke-width="8"/>
        <text x="${W / 2}" y="${toast.y + toast.h * 0.42}" text-anchor="middle" font-size="${wide ? 72 : 68}" style="fill:#8dffb5">${good}</text>
        <text class="mcf-bad" x="${W / 2}" y="${toast.y + toast.h * 0.8}" text-anchor="middle" font-size="${wide ? 84 : 80}" style="fill:#ff8080">${bad}</text></g>
      <g class="mcf-cursor"><path d="M0 0V104L25 81 42 122 62 113 45 73H80Z" fill="#fff" stroke="#000" stroke-width="7" stroke-linejoin="round"/></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  rows.forEach(([text], i) => (root.querySelector(`.mcf-row${i}`).textContent = text))

  const spot = (i) => ({ transform: `translate(${spots[i][0] + spots[i][2] * (wide ? 0.72 : 0.84)}px,${spots[i][1] + tall * 0.8}px)` })
  const stops = [{ transform: `translate(${W * 0.7}px,${H * 0.75}px)` }, spot(0), spot(1), spot(2)]
  HOVERS.forEach((at, i) => {
    move('.mcf-cursor', [stops[i], stops[i + 1]], { ms: 230, at: at - 230, easing: 'ease-in-out', fill: i ? 'forwards' : 'both' })
    move(`.mcf-hot${i}`, [{ opacity: 0 }, { opacity: 1 }], { ms: 60, at: at - 60 })
    if (i < 2) move(`.mcf-hot${i}`, [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: HOVERS[i + 1] - 200, fill: 'forwards' })
    later(() => playTypewriter(0.05), at)
  })
  move('.mcf-button2', [{ transform: 'none' }, { transform: 'scale(.9)' }, { transform: 'none' }], { ms: 180, at: CLICK, fill: 'none' })

  // The markers go, and both versions close up as if they had always belonged together.
  move('.mcf-marker', [{ opacity: 1 }, { opacity: 0 }], { ms: 90, at: CLICK + 60 })
  for (const up of [1, 2, 3]) move(`.mcf-up${up}`, [{ transform: 'none' }, { transform: `translateY(${-up * step}px)` }], { ms: 180, at: CLICK + 120 })
  move('.mcf-toast', [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.05)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 220, at: CLICK + 230 })
  move('.mcf-bad', [{ opacity: 0 }, { opacity: 1 }], { ms: 60, at: CLICK + 600 })
  later(playPop, CLICK)
  later(() => playChime([659, 880], 0.12), CLICK + 230)
  later(playErrorChord, CLICK + 600)
}
