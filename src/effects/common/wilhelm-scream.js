// Wilhelm Scream: a ticket is handed over the only way anyone hands over a ticket.
import { screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playSample, playThump, playWhoosh } from '../sound'

// Frames 4 to 67 of tropicthunder-babythrown.webp without its black bars, 8 to a row, so the
// throw always starts from the top and lands on the scream.
const FRAMES = '/images/wilhelm-scream-frames.webp'
const SCREAM = '/sounds/wilhelm-scream.mp3'

export const duration = 2800
export const assets = [FRAMES, SCREAM]
export const stage = '#0b120d'

const [FRAME_W, FRAME_H, COUNT] = [498, 232, 64]
const FRAME_MS = 32
// He lets go in frame 33 of the grid, and the bushes catch it in frame 57.
const THROW_AT = 33 * FRAME_MS
const LAND_AT = 57 * FRAME_MS

// [what the winner does, the small print]
const JOKES = [
  ['HANDS OFF A TICKET', 'NO NOTES. NO CONTEXT.'],
  ['SENDS THE BUG TO QA', '“WORKS ON MY MACHINE”'],
  ['MOVES IT TO NEXT SPRINT', 'FOR THE SIXTH TIME'],
  ['REASSIGNS THE LAST BUG', 'TO SOMEONE ON VACATION'],
]

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const [action, payoff] = JOKES[Math.floor(Math.random() * JOKES.length)]
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // A tall screen gets a band of the clip, with the words above and below it.
  const band = wide ? H : H * 0.54
  const top = (H - band) / 2
  const [nameY, actionY, payoffY] = wide ? [120, 215, H - 60] : [top - 140, top - 45, top + band + 105]
  const text = (className, words, y, size) =>
    `<g class="${className}" style="transform-box:fill-box;transform-origin:center"><text x="${W / 2}" y="${y}" font-size="${fitSize(words, size, W * 1.1)}"></text></g>`

  const { root, move, write } = scene(container, {
    duration,
    background: 'radial-gradient(#26382b, #0b120d)',
    svg: `
      <svg class="wilh-frame" x="0" y="${top}" width="${W}" height="${band}" style="overflow:hidden;width:${W}px;height:${band}px" preserveAspectRatio="xMidYMid slice"><image href="${FRAMES}" width="${FRAME_W * 8}" height="${FRAME_H * 8}"/></svg>
      <g text-anchor="middle" stroke="#000" stroke-width="16" stroke-linejoin="round" paint-order="stroke" style="font-family:Impact,Haettenschweiler,'Arial Narrow Bold',sans-serif">
        ${text('wilh-name', name, nameY, wide ? 110 : 100)}${text('wilh-action', action, actionY, wide ? 88 : 80)}${text('wilh-payoff', payoff, payoffY, wide ? 130 : 96)}
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.wilh-name text', name)
  root.querySelector('.wilh-name text').style.fill = '#ffd166'
  write('.wilh-action text', action)
  write('.wilh-payoff text', payoff)

  // Two pixels in from each edge, so the next frame in the grid never shows.
  const clip = root.querySelector('.wilh-frame')
  const show = (i) => clip.setAttribute('viewBox', `${(i % 8) * FRAME_W + 2} ${Math.floor(i / 8) * FRAME_H + 2} ${FRAME_W - 4} ${FRAME_H - 4}`)
  show(0)
  for (let i = 1; i < COUNT; i++) later(() => show(i), i * FRAME_MS)

  move('.wilh-name, .wilh-action', [{ opacity: 0, transform: 'translateY(-60px)' }, { opacity: 1, transform: 'none' }], { ms: 180, at: 80 })
  move('.wilh-payoff', [{ opacity: 0, transform: 'scale(1.8)' }, { opacity: 1, transform: 'scale(.96)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 180, at: THROW_AT + 150 })

  later(() => {
    playWhoosh(0.4)
    playSample(SCREAM)
  }, THROW_AT)
  later(() => {
    playThump()
    screenShake(container, { duration: 250 })
  }, LAND_AT)
}
