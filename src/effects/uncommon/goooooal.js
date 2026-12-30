// Goooooal: a live sports broadcast of the bicycle kick, and a commentator who will not stop.
import { confettiBurst, flash, screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playSample, playThump, playWhoosh } from '../sound'

// The 27 frames of bicycle-kick.webp, enlarged, in a grid of 6 to a row, so that the goal lands
// on the shout and the kick can be replayed.
const FRAMES = '/images/goooooal-frames.webp'
const SHOUT = '/sounds/goooooaall.mp3'

export const duration = 3800
export const assets = [FRAMES, SHOUT]
export const stage = '#0a1430'

// The foot meets the ball in frame 12, and the ball is over the line in frame 19.
const [FIRST, KICK, GOAL] = [3, 12, 19]
const GOAL_AT = 1100
const FRAME_MS = GOAL_AT / (GOAL - FIRST)
const [REPLAY_AT, REPLAY_FROM, REPLAY_MS] = [1950, 8, 125]

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const [top, bottom] = wide ? [0, H] : [H * 0.17, H * 0.8]
  // The score bar: the winner's box is as wide as the name needs.
  const size = wide ? 54 : 40
  const nameSize = fitSize(name, size, wide ? 560 : 330)
  const box = Math.max(wide ? 200 : 150, name.length * nameSize * 0.68 + 40)
  const away = wide ? 330 : 240
  const tall = wide ? 84 : 72
  const [barX, barY] = wide ? [50, 44] : [(W - box - away - 150) / 2, top - 130]
  const mid = barY + tall / 2 + size * 0.36
  const shoutSize = wide ? 170 : 118
  const strip = wide ? [H - 200, 200] : [bottom, 190]

  const { root, move, write } = scene(container, {
    duration,
    background: 'repeating-linear-gradient(115deg, #0e1d47 0 60px, #0a1535 60px 120px)',
    svg: `
      <defs><linearGradient id="goolx-strip" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#d3122e"/><stop offset=".6" stop-color="#a50d3c"/><stop offset="1" stop-color="#5b1070"/></linearGradient>
        <linearGradient id="goolx-shade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-opacity=".6"/><stop offset=".25" stop-opacity="0"/><stop offset=".75" stop-opacity="0"/><stop offset="1" stop-opacity=".45"/></linearGradient></defs>
      <svg class="goolx-frame" x="0" y="${top}" width="${W}" height="${bottom - top}" style="overflow:hidden;width:${W}px;height:${bottom - top}px" preserveAspectRatio="xMidYMid slice"><image href="${FRAMES}" width="2640" height="1650"/></svg>
      <path d="M0 ${top}H${W}V${bottom}H0Z" fill="url(#goolx-shade)"/>
      <g class="goolx-bar"><path d="M${barX} ${barY}h${box}v${tall}h${-box}Z" fill="#fff"/><path d="M${barX + box} ${barY}h150v${tall}h-150Z" fill="#d3122e"/><path d="M${barX + box + 150} ${barY}h${away}v${tall}h${-away}Z" fill="#14224f"/>
        <g text-anchor="middle"><text class="goolx-name" x="${barX + box / 2}" y="${mid}" font-size="${nameSize}" style="fill:#14224f"></text>
          <g class="goolx-score" style="transform-box:fill-box;transform-origin:center"><text class="goolx-points" x="${barX + box + 75}" y="${mid}" font-size="${size}">0 - 0</text></g>
          <text x="${barX + box + 150 + away / 2}" y="${mid}" font-size="${size}">BLOCKERS</text></g></g>
      <g transform="translate(${W - (wide ? 230 : 200)} ${wide ? barY : top + 24})"><rect width="${wide ? 180 : 170}" height="${tall}" rx="10" fill="#d3122e"/><circle class="goolx-dot" cx="36" cy="${tall / 2}" r="13" fill="#fff"/><text x="62" y="${tall / 2 + 16}" font-size="44">LIVE</text></g>
      <g class="goolx-replay"><g transform="translate(${wide ? 50 : 24} ${wide ? 160 : top + 24})"><path d="M0 0H250L226 ${tall}H0Z" fill="#ffd166"/><text x="24" y="${tall / 2 + 16}" font-size="44" style="fill:#14224f">REPLAY</text></g></g>
      <g class="goolx-strip"><path d="M-900 ${strip[0]}H${W + 900}v${strip[1]}H-900Z" fill="url(#goolx-strip)"/><path d="M-900 ${strip[0]}H${W + 900}v10H-900Z" fill="#ffd166"/>
        <text class="goolx-shout" x="${W * 0.025}" y="${strip[0] + strip[1] / 2 + shoutSize * 0.39}" font-size="${shoutSize}" lengthAdjust="spacing"></text></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.goolx-name', name)

  const clip = root.querySelector('.goolx-frame')
  const show = (i) => clip.setAttribute('viewBox', `${(i % 6) * 440 + 2} ${Math.floor(i / 6) * 330 + (wide ? 50 : 2)} 436 ${wide ? 278 : 326}`)
  show(FIRST)
  for (let i = FIRST + 1; i < 27; i++) if ((i - FIRST) * FRAME_MS < REPLAY_AT) later(() => show(i), (i - FIRST) * FRAME_MS)
  for (let i = REPLAY_FROM; i < 27; i++) later(() => show(i), REPLAY_AT + (i - REPLAY_FROM) * REPLAY_MS)

  move('.goolx-dot', [{ opacity: 1 }, { opacity: 0.2 }], { ms: 450, repeat: 8, alternate: true })
  move('.goolx-replay', [{ opacity: 0, transform: 'translateX(-320px)' }, { opacity: 1, transform: 'none' }], { ms: 200, at: REPLAY_AT })
  move('.goolx-strip', [{ transform: `translateX(${-W - 950}px)` }, { transform: 'none' }], { ms: 220, at: GOAL_AT - 60 })
  move('.goolx-score', [{ transform: 'none' }, { transform: 'scale(1.9)', offset: 0.3 }, { transform: 'none' }], { ms: 420, at: GOAL_AT + 60, fill: 'none' })

  // One more O for as long as there is room, which is as long as he has breath.
  const shout = root.querySelector('.goolx-shout')
  const most = Math.floor((W * 0.95) / (shoutSize * 0.8)) - 3
  const step = (duration - GOAL_AT - 500) / most
  for (let i = 1; i <= most; i++)
    later(() => {
      shout.textContent = `G${'O'.repeat(i)}AL`
      if (i === most) shout.setAttribute('textLength', W * 0.95)
    }, GOAL_AT + (i - 1) * step)

  later(() => {
    playWhoosh(0.4)
    playThump()
  }, (KICK - FIRST) * FRAME_MS)
  later(() => {
    write('.goolx-points', '1 - 0')
    playSample(SHOUT, { maxDuration: duration - GOAL_AT })
    flash(container, { duration: 200 })
    screenShake(container, { duration: 350 })
    confettiBurst({ colors: ['#ffd166', '#ffffff', '#d3122e'], spread: 160 })
  }, GOAL_AT)
}
