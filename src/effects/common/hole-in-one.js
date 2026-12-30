// Hole in One: the ball rattles in, the scoreboard flips, and the commentator whispers what it really was.
import { confettiBurst } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playClink, playSample } from '../sound'

// The moving frames of golf-hole-in-one.webp, enlarged and cropped below the words printed on it,
// 4 to a row. The last one is the empty hole.
const FRAMES = '/images/hole-in-one-frames.webp'
const JINGLE = '/sounds/hole-in-one-wii-sports.mp3'
const APPLAUSE = '/sounds/golf-applause.mp3'

export const duration = 3600
export const assets = [FRAMES, JINGLE, APPLAUSE]
export const stage = '#4f7a2c'

const COUNT = 14
const [FIRST_AT, FRAME_MS] = [450, 80]
// The jingle's two big hits, 650 and 1200 ms in, meet the ball on the pin and the ball going down.
const JINGLE_AT = 200
const PIN_AT = FIRST_AT + 5 * FRAME_MS
const SUNK_AT = FIRST_AT + 12 * FRAME_MS

const WHISPERS = ['...and it was a two-line change.', '...and the tests passed first try.', '...off the linter, and straight into main.', '...with no “fix typo” commit after it.']
const RIVALS = [['LAST SPRINT', '+4'], ['THE ESTIMATE', '+9']]

export function run(container, { winner } = {}) {
  const full = (winner || 'You').toUpperCase()
  // A long name would be tiny on the board, so it goes by its first word.
  const name = full.length > 16 ? full.split(' ')[0] : full
  const whisper = WHISPERS[Math.floor(Math.random() * WHISPERS.length)]
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // On a wide screen the whole picture is shown, in a frame.
  const band = wide ? H - 120 : W * 0.86
  const top = wide ? 60 : H * 0.4
  const [across, from] = wide ? [(band * 874) / 522, 110] : [W, 0]
  const [boardX, boardY] = wide ? [W - 740, 110] : [(W - 640) / 2, top - 440]
  const strip = wide ? H - 120 : top + band + 60

  // The board is 640 wide: a name plate and a number plate in each row.
  const row = (className, y) => `
    <g class="${className}"><path d="M24 ${y}H470V${y + 78}H24ZM486 ${y}H616V${y + 78}H486Z" fill="#fdfcf5"/>
      <text class="golfx-who" x="44" y="${y + 54}" style="fill:#1c2b20"></text>
      <g class="golfx-tile" style="transform-box:fill-box;transform-origin:center"><path d="M486 ${y}H616V${y + 78}H486Z" fill="#fdfcf5"/><text class="golfx-score" x="551" y="${y + 58}" font-size="58" text-anchor="middle" style="fill:#1c2b20"></text></g></g>`
  const { root, move, write } = scene(container, {
    duration,
    background: 'repeating-linear-gradient(100deg, #55822f 0 90px, #4c762a 90px 180px)',
    svg: `
      ${wide ? `<rect x="${from - 20}" y="${top - 20}" width="${across + 40}" height="${band + 40}" rx="8" fill="#fdfcf5"/>` : ''}
      <svg class="golfx-frame" x="${from}" y="${top}" width="${across}" height="${band}" style="overflow:hidden;width:${across}px;height:${band}px" preserveAspectRatio="xMidYMax slice"><image href="${FRAMES}" width="3520" height="2112"/></svg>
      <g transform="translate(${boardX} ${boardY})">
        <rect x="6" y="10" width="640" height="390" rx="14" opacity=".35"/><rect width="640" height="390" rx="14" fill="#14532d"/><rect x="8" y="8" width="624" height="374" rx="9" fill="none" stroke="#e9d58a" stroke-width="3"/>
        <text x="320" y="70" font-size="50" text-anchor="middle" letter-spacing="10" style="font-family:Georgia,serif;fill:#e9d58a">LEADERS</text>
        ${row('golfx-rival', 100)}${row('golfx-rival', 190)}${row('golfx-winner', 280)}
      </g>
      <g class="golfx-strip"><rect y="${strip}" width="${W}" height="${wide ? 90 : 110}" opacity=".72"/>
        <text x="${W / 2}" y="${strip + (wide ? 61 : 70)}" font-size="${fitSize(whisper, wide ? 54 : 46, W * 1.12)}" text-anchor="middle" style="font-weight:600;font-style:italic"></text></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.golfx-strip text', whisper)
  ;[...RIVALS, [name, '+1']].forEach(([who, score], i) => {
    const label = root.querySelectorAll('.golfx-who')[i]
    label.textContent = who
    label.setAttribute('font-size', fitSize(who, 46, 400))
    root.querySelectorAll('.golfx-score')[i].textContent = score
  })

  const clip = root.querySelector('.golfx-frame')
  const show = (i) => clip.setAttribute('viewBox', `${(i % 4) * 880 + 3} ${Math.floor(i / 4) * 528 + 3} 874 522`)
  show(COUNT - 1)
  for (let i = 0; i < COUNT; i++) later(() => show(i), FIRST_AT + i * FRAME_MS)

  // The number flips over, then the winner's row climbs past the other two.
  const flipAt = SUNK_AT + 150
  move('.golfx-winner .golfx-tile', [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)', offset: 0.5 }, { transform: 'scaleY(1)' }], { ms: 240, at: flipAt })
  later(() => {
    write('.golfx-winner .golfx-score', '-1')
    root.querySelector('.golfx-winner .golfx-score').style.fill = '#c8102e'
  }, flipAt + 120)
  move('.golfx-winner', [{ transform: 'none' }, { transform: 'translateY(-180px)' }], { ms: 350, at: flipAt + 330, easing: 'ease-in-out' })
  move('.golfx-rival', [{ transform: 'none' }, { transform: 'translateY(90px)' }], { ms: 350, at: flipAt + 330, easing: 'ease-in-out' })
  move('.golfx-strip', [{ opacity: 0 }, { opacity: 1 }], { ms: 250, at: SUNK_AT + 400 })

  later(() => playSample(JINGLE, { maxDuration: duration - JINGLE_AT }), JINGLE_AT)
  later(playClink, PIN_AT)
  later(() => {
    playSample(APPLAUSE, { maxDuration: duration - SUNK_AT })
    confettiBurst({ colors: ['#ffd166', '#ffffff', '#2f9e44'], particleCount: 90, spread: 100, origin: { x: 0.5, y: wide ? 0.85 : 0.75 } })
  }, SUNK_AT)
}
