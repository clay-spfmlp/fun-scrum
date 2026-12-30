// Success Kid: a small win at the keyboard, told as a classic meme, with a thumbs up from the kid.
import { confettiBurst } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playSample } from '../sound'

// The 40 frames of success-kid.webp in a grid, 8 to a row, so the thumb can land on the music.
const FRAMES = '/images/success-kid-frames.webp'
const STING = '/sounds/success-kid-sting.mp3'

export const duration = 3800
export const assets = [FRAMES, STING]
export const stage = '#3f5560'

// The loud hits of the sting. The thumb is up at frame 12.
const [TOP, BOTTOM, NAME, LAST] = [578, 1217, 2484, 3122]
const FRAME_MS = 80
const CLIP_AT = BOTTOM - 12 * FRAME_MS

const WINS = [
  ['PUSHED TO MAIN', 'TESTS PASSED'],
  ['ASKED A QUESTION', 'SOMEONE ANSWERED'],
  ['CLOSED A TICKET', 'IT STAYED CLOSED'],
  ['OPENED OLD CODE', 'UNDERSTOOD IT'],
]

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // A wide screen gets it as a framed photo. A tall one gets a band of it, with the words above and below.
  // Either way the crop ends above the watermark in the corner of the clip.
  const crop = wide ? [1, 2, 318, 176] : [42, 6, 172, 216]
  const band = wide ? H - 120 : (W * crop[3]) / crop[2]
  const across = wide ? (band * crop[2]) / crop[3] : W
  const bandLeft = (W - across) / 2
  const bandTop = (H - band) / 2
  const [win, payoff] = WINS[Math.floor(Math.random() * WINS.length)]
  const size = wide ? 150 : 124
  const topY = wide ? bandTop + 165 : bandTop - 60
  const bottomY = wide ? bandTop + band - 40 : bandTop + band + 150

  const line = (className, text, y) =>
    `<g class="${className}" style="transform-box:fill-box;transform-origin:center"><text x="${W / 2}" y="${y}" font-size="${fitSize(text, size, W * 1.18)}"></text></g>`
  const { root, move, write } = scene(container, {
    duration,
    background: 'radial-gradient(#5f7c89, #24323a)',
    svg: `
      <g class="skid-clip" style="transform-origin:${W * 0.45}px ${H * 0.75}px">
        ${wide ? `<rect x="${bandLeft - 22}" y="${bandTop - 22}" width="${across + 44}" height="${band + 44}" fill="#fff"/>` : ''}
        <svg class="skid-frame" x="${bandLeft}" y="${bandTop}" width="${across}" height="${band}" style="overflow:hidden;width:${across}px;height:${band}px" preserveAspectRatio="xMidYMin slice"><image href="${FRAMES}" width="2560" height="1200"/></svg>
      </g>
      <g text-anchor="middle" stroke="#000" stroke-width="16" stroke-linejoin="round" paint-order="stroke" style="font-family:Impact,Haettenschweiler,'Arial Narrow Bold',sans-serif">
        ${line('skid-top', win, topY)}${line('skid-bottom', payoff, bottomY)}
        ${line('skid-name', name, topY)}${line('skid-wins', 'APPROVED', bottomY)}
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.skid-top text', win)
  write('.skid-bottom text', payoff)
  write('.skid-name text', name)
  write('.skid-wins text', 'APPROVED')

  const clip = root.querySelector('.skid-frame')
  const show = (i) => clip.setAttribute('viewBox', `${(i % 8) * 320 + crop[0]} ${Math.floor(i / 8) * 240 + crop[1]} ${crop[2]} ${crop[3]}`)
  show(0)
  for (let i = 1; i < 40; i++) later(() => show(i), CLIP_AT + i * FRAME_MS)

  const slam = (selector, at) => move(selector, [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(.96)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 170, at: at - 90 })
  slam('.skid-top', TOP)
  slam('.skid-bottom', BOTTOM)
  move('.skid-top, .skid-bottom', [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: NAME - 100, fill: 'forwards' })
  slam('.skid-name', NAME)
  slam('.skid-wins', LAST)
  // The camera leans in on every hit.
  if (wide)
    move('.skid-clip', [{ transform: 'scale(1)' }, { transform: 'scale(1)', offset: 0.32 }, { transform: 'scale(1.04)', offset: 0.35 }, { transform: 'scale(1.04)', offset: 0.65 }, { transform: 'scale(1.08)', offset: 0.68 }, { transform: 'scale(1.1)' }], { ms: duration, easing: 'linear' })

  playSample(STING, { maxDuration: duration })
  // From the two sides, clear of his face.
  later(() => {
    for (const x of [0, 1]) confettiBurst({ colors: ['#ffd166', '#ffffff', '#8ec5e8'], particleCount: wide ? 90 : 35, spread: 50, angle: x ? 115 : 65, origin: { x, y: 0.9 } })
  }, LAST)
}
