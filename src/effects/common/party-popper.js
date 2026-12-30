// Party Popper: two poppers, one party.
import { confettiBurst } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playFanfare, playPop, playSqueak, playThump } from '../sound'

export const duration = 2700
export const assets = []
export const stage = '#ffc21a'

const [PULL, FIZZLE] = [420, 1050]
const COLORS = ['#ff2d78', '#19b5fe', '#36c95f', '#8e44e8', '#ffffff']
const LINES = ['50% OF THE WAY THERE', '1 OF 2 CHECKS PASSED', 'WORKS ON ONE MACHINE', 'PARTY: PARTIALLY DEPLOYED']
const LONG = 440

// A popper pointing up: its narrow end, with the string, is at 0,0.
const popper = (id, color, dark) => `
  <g class="ppr-string-${id}"><path d="M0-8Q10 30 0 74" fill="none" stroke="#fff" stroke-width="7"/><circle cy="98" r="25" fill="none" stroke="#fff" stroke-width="11"/></g>
  <g class="ppr-cone-${id}">
    <clipPath id="ppr-clip-${id}"><path d="M-26 0-138 ${-LONG}A138 40 0 0 0 138 ${-LONG}L26 0Q0 14-26 0Z"/></clipPath>
    <ellipse cy="${-LONG}" rx="138" ry="40" fill="${dark}"/><ellipse cy="${-LONG + 6}" rx="112" ry="27" fill="#1d0b2e"/>
    <g clip-path="url(#ppr-clip-${id})"><path d="M-160-${LONG}H160V30H-160Z" fill="${color}"/>
      ${[0, 1, 2, 3, 4].map((i) => `<path d="M-160 ${-i * 110 + 30}L160 ${-i * 110 - 50}v46L-160 ${-i * 110 + 76}Z" fill="#fff"/>`).join('')}
      <path d="M-160-${LONG}H160V30H-160Z" fill="url(#ppr-gloss)"/><path d="M-88-400-22-20" stroke="#fff" stroke-width="20" stroke-linecap="round" opacity=".75"/></g>
    <path d="M-138 ${-LONG}A138 40 0 0 0 138 ${-LONG}" fill="none" stroke="#ffe27a" stroke-width="18"/>
  </g>`

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const name = (winner || 'You').toUpperCase()
  const line = LINES[Math.floor(Math.random() * LINES.length)]
  const [bx, by, lean] = [W / 2 - (wide ? 170 : 130), H / 2 - 130, wide ? 28 : 12]
  const tip = { x: bx - Math.sin((lean * Math.PI) / 180) * LONG, y: by - Math.cos((lean * Math.PI) / 180) * LONG }
  const middle = wide ? -H * 0.27 : -H * 0.14
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="ppr-gloss"><stop offset="0" stop-color="#000" stop-opacity=".05"/><stop offset=".45" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#2a0040" stop-opacity=".6"/></linearGradient>
        <radialGradient id="ppr-light"><stop offset="0" stop-color="#fff7c2"/><stop offset="1" stop-color="#fff7c2" stop-opacity="0"/></radialGradient>
      </defs>
      <g fill="#ffa800">${every(12, (i) => `<path d="M0 ${middle}L${Math.cos(i * 0.5236) * 2400} ${middle + Math.sin(i * 0.5236) * 2400}L${Math.cos(i * 0.5236 + 0.262) * 2400} ${middle + Math.sin(i * 0.5236 + 0.262) * 2400}Z"/>`)}</g>
      <circle cy="${middle}" r="${W * 0.55}" fill="url(#ppr-light)"/>
      <g class="ppr-streamers" fill="none" stroke-width="17" stroke-linecap="round">${every(7, (i) => {
        // Curls that fan out from the mouth of the popper that works.
        const [dx, dy] = [(wide ? 150 : 70) * (i - 1.6), -(wide ? 170 : 250) - (i % 3) * 60]
        return `<path pathLength="100" stroke-dasharray="100" d="M${-tip.x} ${tip.y}q${dx * 0.2 - 70} ${dy * 0.55} ${dx * 0.5} ${dy * 0.5}t${dx * 0.5} ${dy * 0.5}t${dx * 0.55} ${dy * 0.1}t${dx * 0.4} ${-dy * 0.35}" stroke="${COLORS[i % 5]}"/>`
      })}</g>
      <g class="ppr-burst" style="transform-origin:${-tip.x}px ${tip.y}px">${every(80, (i) => {
        // Evenly spread angles and uneven distances, leaning the way the popper points.
        const [angle, reach] = [((i / 80 - 0.5) * 150 + lean - 90) * (Math.PI / 180), 130 + ((i * 61.8) % 100) * (wide ? 6.4 : 8)]
        return `<rect x="-19" y="-12" width="38" height="24" rx="${i % 3 ? 3 : 12}" fill="${COLORS[i % 5]}" transform="translate(${-tip.x + Math.cos(angle) * reach} ${tip.y + Math.sin(angle) * reach}) rotate(${(i * 67) % 180})"/>`
      })}</g>
      <g transform="translate(${-bx} ${by}) rotate(${lean})">${popper('good', '#ff2d78', '#a30f4a')}</g>
      <g transform="translate(${bx} ${by}) rotate(${-lean})">${popper('sad', '#19a5f5', '#0a5796')}</g>
      <g text-anchor="middle" stroke="#3b0a57" stroke-width="26" stroke-linejoin="round" paint-order="stroke">
        <text class="ppr-name" y="${middle}" font-size="${fitSize(name, 190, W * 0.88)}" style="transform-box:fill-box;transform-origin:center"></text>
        <text class="ppr-line" y="${middle + (wide ? 125 : 110)}" font-size="${fitSize(line, 100, W * 0.92)}" style="fill:#ffe14d;transform-box:fill-box;transform-origin:center">${line}</text>
        <text class="ppr-pfft" x="${tip.x - (wide ? 190 : 150)}" y="${tip.y + (wide ? 110 : -20)}" font-size="66" stroke-width="16">pfft</text>
      </g>
      <g class="ppr-puff"><g transform="translate(${tip.x} ${tip.y - 30})" fill="#fff" opacity=".85"><circle cx="-30" r="30"/><circle cx="22" cy="-14" r="38"/><circle cx="50" cy="8" r="22"/></g></g>
      <g class="ppr-one"><g transform="translate(${tip.x} ${tip.y})"><rect class="ppr-flip" x="-27" y="-19" width="54" height="38" rx="3" fill="#ff2d78" stroke="#fff" stroke-width="5" style="transform-box:fill-box;transform-origin:center"/></g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${-H / 2} ${W} ${H}`)
  write('.ppr-name', name)

  for (const [id, at] of [['good', PULL], ['sad', FIZZLE]]) {
    move(`.ppr-string-${id}`, [{ transform: 'none' }, { transform: 'translateY(46px)', offset: 0.6 }, { transform: 'translateY(20px)' }], { ms: 260, at: at - 160 })
  }
  move('.ppr-cone-good', [{ transform: 'none' }, { transform: 'translateY(46px) scale(1.08, .9)', offset: 0.25 }, { transform: 'none' }], { ms: 340, at: PULL })
  move('.ppr-cone-sad', [{ transform: 'rotate(0deg)' }, { transform: 'rotate(2.5deg)' }], { ms: 50, at: FIZZLE - 40, repeat: 6, alternate: true, fill: 'none' })
  move('.ppr-streamers path', [{ strokeDashoffset: 100, opacity: 0 }, { opacity: 1, offset: 0.05 }, { strokeDashoffset: 0, opacity: 1 }], { ms: 520, at: PULL })
  move('.ppr-burst', [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(.9)', offset: 0.25 }, { opacity: 1, transform: 'translateY(70px)' }], { ms: 1900, at: PULL })
  move('.ppr-name', [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.08)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 300, at: PULL + 60 })
  move('.ppr-puff', [{ opacity: 0, transform: 'none' }, { opacity: 1, offset: 0.2 }, { opacity: 0, transform: 'translateY(-90px)' }], { ms: 700, at: FIZZLE })
  move('.ppr-pfft', [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { ms: 1000, at: FIZZLE })
  // The only piece in the box takes its time.
  const fall = H / 2 - tip.y - 40
  const drift = (x, y) => ({ transform: `translate(${x}px, ${y}px)`, easing: 'ease-in-out' })
  move('.ppr-one', [{ ...drift(0, 40), opacity: 0 }, { ...drift(-60, -110), opacity: 1, offset: 0.2 }, { ...drift(-190, fall * 0.25), offset: 0.5 }, { ...drift(-70, fall * 0.6), offset: 0.75 }, { ...drift(-210, fall), opacity: 1 }], { ms: 1450, at: FIZZLE })
  move('.ppr-flip', [{ transform: 'rotate(-20deg) scaleY(1)' }, { transform: 'rotate(25deg) scaleY(-1)' }], { ms: 360, at: FIZZLE, repeat: 4, alternate: true })
  move('.ppr-line', [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }], { ms: 200, at: FIZZLE + 380 })

  later(() => {
    playPop()
    playThump()
    playFanfare()
    confettiBurst({ colors: COLORS, particleCount: 130, spread: 60, angle: 90 - lean, origin: { x: 0.5 - tip.x / W, y: 0.5 + tip.y / H } })
  }, PULL)
  later(playSqueak, FIZZLE)
}
