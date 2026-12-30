// Gold Star: the highest honor a stand-up can give, stuck down by the teacher.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playClink, playThump, playTypewriter } from '../sound'

export const duration = 2700
export const assets = []
export const stage = '#fdfbf2'

const [STICK, PEN] = [560, 1000]
const NOTES = ['Talks in class (as asked)', 'Did not eat the glue', 'Shares updates with others', 'Only needed two reminders']
const HAND = "font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive"

const point = (i, r) => {
  const angle = (i * Math.PI) / 5 - Math.PI / 2
  const reach = i % 2 ? r * 0.48 : r
  return `${(Math.cos(angle) * reach).toFixed(1)} ${(Math.sin(angle) * reach).toFixed(1)}`
}
const outline = (r) => `M${Array.from({ length: 10 }, (_, i) => point(i, r)).join('L')}Z`
// Foil: every point of the star is folded, one side in the light and one in the shade.
const FOLDS = ['#fff3b0', '#e09a00', '#ffd84a', '#b87400', '#ffc91f', '#c98500', '#ffe680', '#a96800', '#ffdf60', '#d99200']
const foil = (r) => FOLDS.map((color, i) => `<path d="M0 0L${point(i, r)}L${point(i + 1, r)}Z" fill="${color}" stroke="${color}"/>`).join('')

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const [top, left] = [-H / 2, -W / 2]
  const name = `${winner || 'You'}!`
  const note = NOTES[Math.floor(Math.random() * NOTES.length)]
  const R = wide ? 300 : 310
  const [sx, sy] = wide ? [-400, 20] : [20, -H * 0.17]
  // The middle of the writing, and how much room it has.
  const [x, y, room] = wide ? [330, -120, 860] : [40, H * 0.13, 700]
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="gst-shine"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <clipPath id="gst-clip"><path d="${outline(R)}"/></clipPath>
        <clipPath id="gst-ink"><rect class="gst-reveal" x="${x - room / 2 - 60}" y="${y + 100}" width="${room + 120}" height="300" style="transform-box:fill-box;transform-origin:0 50%"/></clipPath>
      </defs>
      <path d="M${-W} ${-H}H${W}V${H}H${-W}Z" fill="#fdfbf2"/>
      ${every(Math.ceil(H / 72), (i) => `<path d="M${left} ${top + 90 + i * 72}H${-left}" stroke="#a9cdf0" stroke-width="4"/>`)}
      <path d="M${left + (wide ? 130 : 84)} ${top}V${-top}" stroke="#f08a9a" stroke-width="5"/>
      ${every(3, (i) => `<circle cx="${left + (wide ? 62 : 40)}" cy="${top + H * (0.16 + i * 0.34)}" r="${wide ? 28 : 20}" fill="#4b3a5e"/>`)}
      <g transform="translate(${wide ? 540 : 200} ${wide ? 295 : H * 0.38}) rotate(-9) scale(${wide ? 0.75 : 0.95})">
        <rect x="-290" y="-105" width="580" height="330" rx="14" fill="#00000022" transform="translate(10 12)"/><rect x="-290" y="-105" width="580" height="330" rx="14" fill="#e9f3f7"/>
        ${every(8, (i) => `<g transform="translate(${-210 + (i % 4) * 140} ${-28 + Math.floor(i / 4) * 130})">${i === 1 ? `<path d="${outline(56)}" fill="#fff" stroke="#b9ccd6" stroke-width="3" stroke-dasharray="8 6"/>` : foil(56)}</g>`)}
      </g>
      <g text-anchor="middle">
        <text class="gst-great" x="${x}" y="${y}" font-size="${wide ? 112 : 106}" style="${HAND};fill:#23315e">Great job,</text>
        <text class="gst-name" x="${x}" y="${y + 125}" font-size="${fitSize(name, 128, room * 0.92)}" style="${HAND};fill:#23315e"></text>
        <g clip-path="url(#gst-ink)"><g transform="rotate(-3 ${x} ${y + 240})">
          <text x="${x}" y="${y + 240}" font-size="${fitSize(note, 70, room * 1.04)}" style="${HAND};fill:#e0142c">${note}</text>
          <path d="M${x - room * 0.44} ${y + 274}q${room * 0.25}-16 ${room * 0.46}-2t${room * 0.42}-6" fill="none" stroke="#e0142c" stroke-width="8" stroke-linecap="round"/>
        </g></g>
      </g>
      <g transform="translate(${sx} ${sy})">
        <g class="gst-rays" stroke="#ffb703" stroke-width="16" stroke-linecap="round">${every(10, (i) => `<path d="M0 ${-R * 0.86}V${-R * 1.12}" transform="rotate(${i * 36 + 36 / 2})"/>`)}</g>
        <g class="gst-star">
          <path d="${outline(R + 18)}" fill="#00000030" transform="translate(12 18)"/><path d="${outline(R + 18)}" fill="#fff" stroke="#fff" stroke-width="18" stroke-linejoin="round"/>
          ${foil(R)}
          <g clip-path="url(#gst-clip)"><g class="gst-glint"><path d="M-90 ${-R}H90V${R}H-90Z" fill="url(#gst-shine)" transform="skewX(-20)"/></g></g>
        </g>
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${left} ${top} ${W} ${H}`)
  write('.gst-name', name)

  // Peeled off the sheet, held over the page, then pressed down hard.
  const from = wide ? [850, 290] : [100, H * 0.52]
  move('.gst-star', [
    { transform: `translate(${from[0]}px, ${from[1]}px) rotate(50deg) scale(.19)`, easing: 'cubic-bezier(.3,0,.3,1)' },
    { transform: 'rotate(-20deg) scale(1.35)', offset: 0.72, easing: 'ease-in' },
    { transform: 'rotate(-8deg) scale(.94)', offset: 0.9 },
    { transform: 'rotate(-8deg)' },
  ], { ms: STICK * 1.12 })
  move('.gst-rays', [{ opacity: 0, transform: 'rotate(-8deg) scale(.6)' }, { opacity: 1, transform: 'rotate(-8deg) scale(1.08)', offset: 0.6 }, { opacity: 1, transform: 'rotate(-8deg)' }], { ms: 320, at: STICK })
  move('.gst-glint', [{ transform: `translateX(${-R * 1.6}px)` }, { transform: `translateX(${R * 1.6}px)` }], { ms: 650, at: STICK + 200 })
  move('.gst-glint', [{ transform: `translateX(${-R * 1.6}px)` }, { transform: `translateX(${R * 1.6}px)` }], { ms: 650, at: STICK + 1250, fill: 'forwards' })
  move('.gst-reveal', [{ transform: 'scaleX(0)' }, { transform: 'none' }], { ms: 600, at: PEN, easing: 'linear' })

  later(() => {
    playThump()
    playChime()
  }, STICK)
  later(playClink, STICK + 250)
  later(() => playTypewriter(0.5), PEN)
}
