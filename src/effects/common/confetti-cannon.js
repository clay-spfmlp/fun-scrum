// Confetti Cannon: a direct hit on whoever is next, and then somebody has to sweep it up.
import { screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playFanfare, playPop, playRiser, playThump, playWhoosh } from '../sound'

export const duration = 2800
export const assets = ['/images/confetti-cannon.webp']
export const stage = '#7fd0ff'

const [BOOM, SWEEP] = [700, 1350]
const COLORS = ['#ff3d7f', '#ffd23f', '#2ec4ff', '#4cd964', '#a259ff', '#ff8a1f']
const LINES = ['WHO IS CLEANING THIS UP?', 'THAT WAS THE WHOLE BUDGET', 'FACILITIES WANTS A WORD', 'IT WILL BE IN THE CARPET FOREVER']

const paper = (x, y, i, size = 1) =>
  `<rect x="-17" y="-11" width="34" height="22" rx="${i % 4 ? 2 : 11}" fill="${COLORS[i % 6]}" transform="translate(${x} ${y}) rotate(${(i * 67) % 180}) scale(${size})"/>`
const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".9"><circle cx="-90" r="50"/><circle cx="-25" cy="-34" r="70"/><circle cx="60" cy="-16" r="58"/><rect x="-140" y="-8" width="270" height="58" rx="29"/></g>`

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const name = (winner || 'You').toUpperCase()
  const line = LINES[Math.floor(Math.random() * LINES.length)]
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const floor = H / 2 - (wide ? 130 : 230)
  const [tx, ty, r] = wide ? [-470, -120, 200] : [-115, -H * 0.2, 250]
  // The picture is 800 by 590. On a tall screen the barrel tips up, towards a higher target.
  const size = wide ? 640 : 580
  const [cx, cy, tilt] = wide ? [90, floor + 10 - size * 0.7375, 0] : [-170, floor - size * 0.68, 32]
  const turn = (tilt * Math.PI) / 180
  const [px, py] = [cx + size * 0.82, cy + size * 0.55]
  const at = (u, v) => {
    const [dx, dy] = [cx + size * u - px, cy + size * v - py]
    return [px + dx * Math.cos(turn) - dy * Math.sin(turn), py + dx * Math.sin(turn) + dy * Math.cos(turn)]
  }
  const [muzzle, fuse] = [at(0.07, 0.18), at(0.8, 0.02)]
  const plate = wide ? 110 : 0

  // Paper lands anywhere but on the name.
  const scrap = (i) => {
    const [x, y] = [(Math.random() - 0.5) * W * 1.1, (Math.random() - 0.5) * H * 1.08]
    return Math.abs(x - tx) < r * 1.25 && Math.abs(y - ty) < 85 ? '' : paper(x, y, i, 1 + Math.random() * 1.1)
  }

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="ccn-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d9bf0"/><stop offset="1" stop-color="#d4f3ff"/></linearGradient>
        <pattern id="ccn-stone" width="180" height="110" patternUnits="userSpaceOnUse"><path d="M0 0H180V110H0Z" fill="#a88f6c"/><path d="M4 4H176V51H4ZM0 59H86V106H0ZM94 59H180V106H94Z" fill="#dcc49a"/><path d="M4 4H176V12H4ZM0 59H86V67H0ZM94 59H180V67H94Z" fill="#f3e2bd"/></pattern>
      </defs>
      <path d="M${-W} ${-H}H${W}V${H}H${-W}Z" fill="url(#ccn-sky)"/>
      ${cloud(W * 0.24, -H * 0.36, 1.2)}${cloud(-W * 0.12, -H * 0.42, 0.8)}${cloud(W * 0.02, -H * 0.08, 0.7)}
      <path d="M${-W} ${floor}Q${-W * 0.3} ${floor - 190} 0 ${floor - 60}T${W} ${floor - 90}V${H}H${-W}Z" fill="#6cc04a"/>
      <g transform="translate(0 ${floor})"><path d="M${-W} 0H${W}V${H}H${-W}Z" fill="url(#ccn-stone)"/>${every(Math.ceil(W / 220) + 1, (i) => `<path d="M${-W / 2 + i * 220 - 60} -64h120V0h-120Z" fill="url(#ccn-stone)"/>`)}<path d="M${-W} 0H${W}V12H${-W}Z" fill="#f3e2bd"/></g>
      <path d="M${tx - 16} ${ty}h32V${floor + 6}h-32Z" fill="#8a5a33"/>
      <g class="ccn-target" style="transform-box:fill-box;transform-origin:50% 100%"><g transform="translate(${tx} ${ty})">
        ${['#fff', '#e8192c', '#fff', '#e8192c'].map((c, i) => `<circle r="${r * (1 - i * 0.24)}" fill="${c}" stroke="#8f0618" stroke-width="3"/>`).join('')}
        <path d="M${-r * 1.18} -52H${r * 1.18}V52H${-r * 1.18}Z" fill="#fff8e6" stroke="#5b3a22" stroke-width="8"/>
        <text class="ccn-name" text-anchor="middle" dominant-baseline="central" font-size="${fitSize(name, 78, r * 2.2)}" style="fill:#3a2413"></text>
      </g></g>
      <g transform="rotate(${tilt} ${px} ${py})"><g class="ccn-cannon"><image href="/images/confetti-cannon.webp" x="${cx}" y="${cy}" width="${size}"/></g></g>
      <g class="ccn-spark"><g transform="translate(${fuse[0]} ${fuse[1]})"><g class="ccn-fizz" style="transform-box:fill-box;transform-origin:center"><path d="M0-62 13-18 54-36 24 0 58 30 14 20 0 62-14 20-58 30-24 0-54-36-13-18Z" fill="#ff8a1f"/><circle r="20" fill="#fff6c0"/></g></g></g>
      ${every(5, (g) => `<g class="ccn-paper" style="transform-origin:${muzzle[0]}px ${muzzle[1]}px">${every(70, (i) => scrap(i + g))}</g>`)}
      <g class="ccn-puff" style="transform-origin:${muzzle[0]}px ${muzzle[1]}px"><g transform="translate(${muzzle[0]} ${muzzle[1]})" fill="#fff">${every(9, (i) => `<circle cx="${Math.cos(i * 0.7) * 130}" cy="${Math.sin(i * 0.7) * 110}" r="95"/>`)}<circle r="140"/></g></g>
      <g class="ccn-broom"><g transform="translate(${wide ? 250 : 60} ${H / 2 - 50})">
        <path d="M70-90 ${wide ? 470 : 330}-${wide ? 640 : 820}" stroke="#7a4a22" stroke-width="34" stroke-linecap="round"/><path d="M64-96 ${wide ? 464 : 324}-${wide ? 646 : 826}" stroke="#d99a55" stroke-width="16" stroke-linecap="round"/>
        <path d="M-70-62H230L250 50H-100Z" fill="#f0c34a"/>${every(14, (i) => `<path d="M${-56 + i * 21}-56L${-84 + i * 25} 48" stroke="#b9851d" stroke-width="5"/>`)}<rect x="-84" y="-112" width="326" height="58" rx="16" fill="#e8192c"/><path d="M-70-104H228V-92H-70Z" fill="#ff8b8b"/>
        ${every(60, (i) => paper(-90 - ((i * 37) % 210), 44 - ((i * 53) % 100) * (1 - ((i * 37) % 210) / 250), i, 1.4))}
      </g></g>
      <g class="ccn-plate" style="transform-box:fill-box;transform-origin:center"><g transform="translate(0 ${plate}) rotate(-2)">
        <rect x="${-W * 0.46}" y="-85" width="${W * 0.92}" height="170" rx="24" fill="#1c1440" stroke="#fff" stroke-width="10"/>
        <text text-anchor="middle" dominant-baseline="central" font-size="${fitSize(line, 104, W * 0.84)}" style="fill:#ffd23f">${line}</text>
      </g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${-H / 2} ${W} ${H}`)
  write('.ccn-name', name)

  move('.ccn-fizz', [{ transform: 'scale(.7) rotate(0deg)' }, { transform: 'scale(1.25) rotate(50deg)' }], { ms: 90, repeat: 8, alternate: true })
  move('.ccn-spark', [{ opacity: 1 }, { opacity: 0 }], { ms: 1, at: BOOM })
  // The barrel swells before it goes off, then kicks back.
  move('.ccn-cannon', [{ transform: 'none' }, { transform: 'translate(14px, 4px)' }], { ms: 60, at: BOOM - 300, repeat: 5, alternate: true, fill: 'none' })
  move('.ccn-cannon', [{ transform: 'none' }, { transform: 'translate(90px, 12px)', offset: 0.2 }, { transform: 'none' }], { ms: 420, at: BOOM, fill: 'none' })
  move('.ccn-target', [{ transform: 'none' }, { transform: 'rotate(-13deg)', offset: 0.25 }, { transform: 'rotate(6deg)', offset: 0.6 }, { transform: 'rotate(-3deg)' }], { ms: 600, at: BOOM + 60 })
  move('.ccn-puff', [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.3)', offset: 0.25 }, { opacity: 0, transform: 'scale(2.2)' }], { ms: 520, at: BOOM })
  root.querySelectorAll('.ccn-paper').forEach((el, i) => {
    el.classList.add(`ccn-paper${i}`)
    move(`.ccn-paper${i}`, [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(.3)', offset: 0.1 }, { opacity: 1, transform: 'none' }], { ms: 380 + i * 70, at: BOOM, easing: 'cubic-bezier(.1,.7,.3,1)' })
  })
  move('.ccn-broom', [{ transform: `translateX(${W}px)` }, { transform: 'translateX(40px)', offset: 0.45 }, { transform: 'translateX(130px)', offset: 0.65 }, { transform: 'translateX(-60px)' }], { ms: 1100, at: SWEEP })
  move('.ccn-plate', [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.06)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 260, at: SWEEP + 150 })

  playRiser(BOOM / 1000)
  later(() => {
    playThump()
    playPop()
    playFanfare()
    screenShake(container, { duration: 260 })
  }, BOOM)
  for (const at of [SWEEP, SWEEP + 750]) later(() => playWhoosh(0.3), at)
}
