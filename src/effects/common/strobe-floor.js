// A dance arcade machine: three perfect steps, and then the one everybody knows.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playArpeggio, playBeepBoop } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#12052b'

const LEFT = 0, DOWN = 1, UP = 2, RIGHT = 3
const TURN = [-90, 180, 0, 90]
const COLORS = ['#ff4fa3', '#35d6ff', '#7dff6a', '#ffd23f']
const STEPS = [[420, LEFT, 523.25], [700, UP, 659.25], [980, DOWN, 783.99]]
const LATE = 1330
const RESULT = 1720
const SPEED = 0.95 // stage units a millisecond
const BLAME = ['TRAFFIC', 'ANOTHER MEETING', 'WINDOWS UPDATE', '"ONE SEC"']

const ARROW = 'M0 -62L64 2L38 28L18 8V60H-18V8L-38 28L-64 2Z'

export function run(container, { winner } = {}) {
  const who = (winner ?? 'Player 1').toUpperCase()
  const verdict = `COMBO ENDED BY: ${BLAME[Math.floor(Math.random() * BLAME.length)]}`
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const mid = W / 2
  const line = wide ? 150 : 330 // where a step has to land
  const lane = 160
  const column = (n) => mid + (n - 1.5) * lane
  const horizon = H * 0.4

  // A dance floor in perspective: every tile glows softly and in turn, never all at once.
  const cols = 10
  const depth = [0, 0.08, 0.2, 0.38, 0.64, 1].map((d) => horizon + (H - horizon) * d)
  const spread = (y) => (0.45 + ((y - horizon) / (H - horizon)) * 1.5) * (wide ? 1 : 1.5)
  const at = (c, y) => `${mid + (c - cols / 2) * (W / cols) * spread(y)} ${y}`
  const tiles = depth
    .slice(1)
    .flatMap((y, r) => Array.from({ length: cols }, (_, c) => `<path class="strb-tile${(c * 2 + r * 3) % 4}" d="M${at(c, depth[r])}L${at(c + 1, depth[r])}L${at(c + 1, y)}L${at(c, y)}Z" fill="${COLORS[(c + r * 2) % 4]}"/>`))
    .join('')
  const beams = [-0.42, -0.2, 0.2, 0.42].map((x, i) => `<path d="M${mid + x * W} -20L${mid + x * W * 2.2 - 130} ${H}H${mid + x * W * 2.2 + 130}Z" fill="${COLORS[i]}" opacity=".13"/>`).join('')
  const arrow = (n, inside) => `<g transform="rotate(${TURN[n]})">${inside}</g>`
  const note = (n, id) =>
    `<g transform="translate(${column(n)} ${line})"><g class="${id}">${arrow(n, `<path d="${ARROW}" fill="${COLORS[n]}" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="M0 -34L34 0M0 -34L-34 0M0 -28V44" stroke="#fff" stroke-opacity=".6" stroke-width="9" stroke-linecap="round" fill="none"/>`)}</g></g>`
  const label = (id, y, size, color, text) =>
    `<g class="${id}" style="transform-box:fill-box;transform-origin:center"><text x="${mid}" y="${y}" text-anchor="middle" font-size="${size}" style="fill:${color};stroke:#12052b;stroke-width:16px;paint-order:stroke;stroke-linejoin:round">${text}</text></g>`
  const call = H * (wide ? 0.55 : 0.48)

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs><linearGradient id="strb-sky" x2="0" y2="1"><stop stop-color="#1b0840"/><stop offset="1" stop-color="#6b1a7d"/></linearGradient>
        <linearGradient id="strb-lane" x2="0" y2="1"><stop stop-color="#0a0320" stop-opacity=".92"/><stop offset="1" stop-color="#0a0320" stop-opacity=".72"/></linearGradient></defs>
      <rect width="${W}" height="${horizon + 2}" fill="url(#strb-sky)"/><rect y="${horizon}" width="${W}" height="${H}" fill="#0c0320"/>
      <g stroke="#0c0320" stroke-width="6">${tiles}</g>${beams}
      <rect x="${mid - lane * 2 - 14}" y="-20" width="${lane * 4 + 28}" height="${H + 40}" fill="url(#strb-lane)" stroke="#ff4fa3" stroke-width="8"/>
      <path d="M${mid - lane} 0V${H}M${mid} 0V${H}M${mid + lane} 0V${H}" stroke="#fff" stroke-opacity=".12" stroke-width="4"/>
      ${TURN.map((_, n) => `<g transform="translate(${column(n)} ${line})">${arrow(n, `<path d="${ARROW}" fill="#2a1a4a" stroke="#b9a8e0" stroke-width="8" stroke-linejoin="round"/>`)}</g>`).join('')}
      ${STEPS.map(([, n], i) => `<g transform="translate(${column(n)} ${line})"><g class="strb-hit${i}">${arrow(n, `<path d="${ARROW}" fill="none" stroke="#fff" stroke-width="12" stroke-linejoin="round"/>`)}</g></g>${note(n, `strb-note${i}`)}`).join('')}
      ${note(RIGHT, 'strb-late')}
      ${STEPS.map((_, i) => label(`strb-call${i}`, call, 118, COLORS[3], 'PERFECT!') + label(`strb-call${i}`, call + 82, 52, '#fff', `${i + 1} COMBO`)).join('')}
      ${label('strb-miss', call, 118, '#ff5a6e', 'LATE')}${label('strb-miss', call + 82, 60, '#fff', '(again)')}
      <g class="strb-result"><rect x="-20" y="${call - 190}" width="${W + 40}" height="350" fill="#12052b" stroke="#35d6ff" stroke-width="8"/>
        <text class="strb-who" x="${mid}" y="${call - 40}" text-anchor="middle" font-size="${fitSize(who, 130, W - 80)}" style="fill:#ffd23f"></text>
        <text class="strb-verdict" x="${mid}" y="${call + 80}" text-anchor="middle" font-size="${fitSize(verdict, 64, W - 70)}"></text></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.strb-who', who)
  write('.strb-verdict', verdict)

  for (let i = 0; i < 4; i++) move(`.strb-tile${i}`, [{ opacity: 0.35 }, { opacity: 0.75 }], { ms: 560, at: i * 140 - 560, repeat: 7, alternate: true, easing: 'ease-in-out' })
  const rise = (id, hit, past = 0) =>
    move(`.${id}`, [{ transform: `translateY(${hit * SPEED}px)` }, { transform: `translateY(${-past * SPEED}px)` }], { ms: hit + past, easing: 'linear' })
  STEPS.forEach(([hit, , pitch], i) => {
    rise(`strb-note${i}`, hit)
    move(`.strb-note${i}`, [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: hit, fill: 'forwards' })
    move(`.strb-hit${i}`, [{ opacity: 0, transform: 'none' }, { opacity: 1, transform: 'none', offset: 0.05 }, { opacity: 0, transform: 'scale(1.8)' }], { ms: 320, at: hit })
    move(`.strb-call${i}`, [{ opacity: 0, transform: 'scale(1.35)' }, { opacity: 1, transform: 'none', offset: 0.3 }, { opacity: 1, transform: 'none', offset: 0.95 }, { opacity: 0, transform: 'none' }], { ms: 275, at: hit })
    later(() => playArpeggio([pitch, pitch * 1.5]), hit)
  })
  // This one sails straight past the line.
  rise('strb-late', LATE - 90, 480)
  move('.strb-miss', [{ opacity: 0, transform: 'translateY(-30px) rotate(0)' }, { opacity: 1, transform: 'rotate(-5deg)' }], { ms: 130, at: LATE })
  move('.strb-miss', [{ opacity: 1 }, { opacity: 0 }], { ms: 80, at: RESULT, fill: 'forwards' })
  move('.strb-result', [{ opacity: 0, transform: `translateX(${-W}px)` }, { opacity: 1, transform: 'none' }], { ms: 220, at: RESULT, easing: 'cubic-bezier(.2,.9,.3,1)' })
  later(playBeepBoop, LATE)
  later(() => playArpeggio([392, 523.25, 659.25]), RESULT + 60)
}
