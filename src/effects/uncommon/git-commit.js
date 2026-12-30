// A git log that gets worse all night: the messages, and the hour next to them.
import { confettiBurst } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playFanfare, playThump, playTypewriter } from '../sound'

export const duration = 3700
export const assets = []
export const stage = '#0d1117'

const [FIRST, STEP, LAST] = [180, 320, 2250]
const LANES = ['#58a6ff', '#ff6bcb', '#ffa04d']
// [lane, message, hour, the commit it grows from]
const COMMITS = [
  [0, 'fix', '4:58 PM', null],
  [1, 'fix fix', '6:40 PM', 0],
  [0, 'final', '9:15 PM', 0],
  [2, 'final2', '11:52 PM', 2],
  [1, 'undo final2', '1:30 AM', 1],
  [2, 'please work', '3:47 AM', 3],
]

export function run(container, { winner } = {}) {
  const name = winner || 'You'
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const laneX = (lane) => (wide ? 110 + lane * 115 : 75 + lane * 80)
  const textX = wide ? 450 : 315
  const right = W - (wide ? 80 : 40)
  const rowY = (i) => H * (0.08 + i * 0.108)
  const lastY = H * 0.83
  const size = wide ? 62 : 66
  const mono = `font-family:Consolas,Menlo,'DejaVu Sans Mono',monospace`

  // Straight down its lane, and only then across: long diagonals would cross other commits.
  const line = (from, to, y1, y2) => {
    const bend = Math.min(y2 - y1, H * 0.13)
    const [a, b] = [laneX(from), laneX(to)]
    return `M${a} ${y1}V${y2 - bend}C${a} ${y2 - bend * 0.4} ${b} ${y2 - bend * 0.6} ${b} ${y2}`
  }
  // A wide faint stroke under the thin one is a glow that costs nothing.
  const glow = (cls, d, color) =>
    [[26, 0.22], [10, 1]].map(([w, o]) => `<path class="gc-line ${cls}" pathLength="1" d="${d}" stroke="${color}" stroke-width="${w}" opacity="${o}"/>`).join('')
  const edges = COMMITS.map(([lane, , , from], i) => glow(`gc-e${i}`, line(from === null ? lane : COMMITS[from][0], lane, from === null ? -30 : rowY(from), rowY(i)), LANES[lane])).join('')
  const merges = [2, 4, 5].map((i) => glow('gc-merge', line(COMMITS[i][0], 0, rowY(i), lastY), LANES[COMMITS[i][0]])).join('')
  const rows = COMMITS.map(([lane, message, hour], i) => {
    const y = rowY(i)
    const late = i > 3 ? '#ff7b72' : '#8b949e'
    return `<g class="gc-dot gc-c${i}"><circle cx="${laneX(lane)}" cy="${y}" r="40" fill="${LANES[lane]}" opacity=".25"/><circle cx="${laneX(lane)}" cy="${y}" r="22" fill="#0d1117" stroke="${LANES[lane]}" stroke-width="10"/></g>
      <g class="gc-c${i}"><text x="${textX}" y="${y + (wide ? 20 : 6)}" style="font-size:${size}px;${mono}">${message}</text>
      <text x="${wide ? right : textX}" y="${y + (wide ? 16 : 54)}" text-anchor="${wide ? 'end' : 'start'}" style="font-size:${wide ? 44 : 38}px;fill:${late};${mono}">${hour}</text></g>`
  }).join('')

  // The green squares everybody pretends not to look at.
  const cell = 64
  const squares = Array.from({ length: Math.ceil(W / cell) * Math.ceil(H / cell) }, (_, i) => {
    const across = Math.ceil(W / cell)
    const color = ['#161b22', '#161b22', '#0e4429', '#006d32'][Math.floor(Math.random() * 4)]
    return `<rect x="${(i % across) * cell + 5}" y="${Math.floor(i / across) * cell + 5}" width="54" height="54" rx="10" fill="${color}"/>`
  }).join('')

  const half = H * (wide ? 0.125 : 0.105)
  const words = wide ? ["it works, don't touch it"] : ['it works,', "don't touch it"]
  const big = wide ? 76 : 60
  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <style>.gc-line{fill:none;stroke-linecap:round;stroke-dasharray:1 2}.gc-dot,.gc-last,.gc-ring{transform-box:fill-box;transform-origin:center}</style>
      <g class="gc-squares">${squares}</g>
      ${edges}${merges}${rows}
      <circle class="gc-ring" cx="${laneX(0)}" cy="${lastY}" r="60" fill="none" stroke="#ffd166" stroke-width="10"/>
      <g class="gc-panel"><rect x="${textX - 40}" y="${lastY - half}" width="${right - textX + 60}" height="${half * 2}" rx="26" fill="#2b2410" stroke="#ffd166" stroke-width="7"/>
        ${words.map((text, i) => `<text x="${textX}" y="${lastY + (wide ? -12 : -70 + i * 70)}" style="font-size:${big}px;letter-spacing:-1px;${mono}">${text}</text>`).join('')}
        <text class="gc-name" x="${textX}" y="${lastY + (wide ? 76 : 80)}" style="fill:#ffd166;font-size:${fitSize(name, wide ? 66 : 64, wide ? 700 : 500)}px"></text>
        <text x="${wide ? right - 20 : textX}" y="${lastY + (wide ? 74 : 140)}" text-anchor="${wide ? 'end' : 'start'}" style="font-size:${wide ? 44 : 38}px;fill:#8ee07a;${mono}">8:59 AM</text></g>
      <g class="gc-last"><circle cx="${laneX(0)}" cy="${lastY}" r="66" fill="#ffd166" opacity=".3"/><circle cx="${laneX(0)}" cy="${lastY}" r="42" fill="#ffd166"/><path d="M${laneX(0) - 20} ${lastY + 1}l14 15 27-31" fill="none" stroke="#0d1117" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.gc-name', name)

  const draw = [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }]
  // A round cap shows as a dot even on a line of no length, so an undrawn line is hidden too.
  const show = [{ visibility: 'hidden' }, { visibility: 'visible' }]
  COMMITS.forEach((_, i) => {
    const at = FIRST + i * STEP
    move(`.gc-e${i}`, draw, { ms: 230, at: at - 170 })
    move(`.gc-e${i}`, show, { ms: 1, at: at - 170 })
    move(`.gc-c${i}`, [{ opacity: 0 }, { opacity: 1 }], { ms: 80, at })
    move(`.gc-dot.gc-c${i}`, [{ transform: 'scale(0)' }, { transform: 'scale(1.5)', offset: 0.5 }, { transform: 'none' }], { ms: 260, at })
    later(() => {
      playTypewriter(0.12)
      playChime([330 + i * 45], 0.12)
    }, at)
  })
  move('.gc-merge', draw, { ms: 300, at: LAST - 280, easing: 'ease-in' })
  move('.gc-merge', show, { ms: 1, at: LAST - 280 })
  move('.gc-squares', [{ opacity: 0.35 }, { opacity: 0.55 }], { ms: 300, at: LAST })
  move('.gc-last', [{ transform: 'scale(0)' }, { transform: 'scale(1.6)', offset: 0.4 }, { transform: 'none' }], { ms: 380, at: LAST })
  move('.gc-ring', [{ transform: 'scale(.4)', opacity: 0 }, { opacity: 1, offset: 0.05 }, { transform: 'scale(7)', opacity: 0 }], { ms: 700, at: LAST })
  move('.gc-panel', [{ opacity: 0, transform: 'translateX(120px)' }, { opacity: 1, transform: 'none' }], { ms: 260, at: LAST + 60, easing: 'cubic-bezier(.3,1.4,.5,1)' })
  later(() => {
    playThump()
    playFanfare()
    confettiBurst({ colors: [...LANES, '#ffd166', '#39d353'], particleCount: 120, origin: { x: 0.5, y: 0.8 } })
  }, LAST)
}
