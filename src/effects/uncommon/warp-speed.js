// Warp Speed: from the bridge of a starship to a place nobody has ever seen, the Done column. Population: the winner.
import { flash } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playBeepBoop, playChime, playPop, playRiser, playThump, playWhoosh } from '../sound'

export const duration = 3800
export const assets = []
export const stage = '#02040f'

const [ENGAGE, ARRIVE, FLIP] = [850, 2050, 2750]
const STARS = 420

const clamp = (n) => Math.max(0, Math.min(1, n))
const LAMPS = ['#ff5d5d', '#ffd166', '#4cc9f0', '#7dff9b', '#ff9f43']

// Stars in real depth, drawn as lines from where each one is to where it just was.
function starDrive(root, { centerY, reduced }) {
  const canvas = document.createElement('canvas')
  const [w, h] = [(canvas.width = window.innerWidth), (canvas.height = window.innerHeight)]
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  root.prepend(canvas)
  const ctx = canvas.getContext('2d')
  ctx.lineCap = 'round'
  const stars = Array.from({ length: STARS }, (_, i) => ({
    angle: Math.random() * 7,
    r: 0.12 + Math.random() * 1.6,
    z: Math.random(),
    color: ['#ffffff', '#bfe3ff', '#8fc7ff', '#d9ccff'][i % 4],
  }))
  const reach = Math.max(w, h) * 0.32
  const began = performance.now()
  let last = began
  const frame = (now) => {
    if (!canvas.isConnected) return
    const t = now - began
    // Winds up, holds, and stops dead at the destination.
    const warp = t < ARRIVE ? clamp((t - ENGAGE + 250) / 500) ** 3 : clamp(1 - (t - ARRIVE) / 160)
    const step = ((now - last) / 1000) * (0.03 + warp * 1.7)
    last = now
    ctx.clearRect(0, 0, w, h)
    const glow = ctx.createRadialGradient(w / 2, centerY, 0, w / 2, centerY, reach * 2)
    glow.addColorStop(0, `rgba(120,180,255,${0.12 + warp * 0.6})`)
    glow.addColorStop(1, 'rgba(20,30,90,.12)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)
    for (const s of stars) {
      s.z -= step
      if (s.z < 0.05) s.z += 0.95
      const [near, far] = [(reach * s.r) / s.z, (reach * s.r) / (s.z + 0.004 + warp * 0.3)]
      const [dx, dy] = [Math.cos(s.angle), Math.sin(s.angle)]
      ctx.strokeStyle = s.color
      ctx.globalAlpha = clamp(1.25 - s.z)
      ctx.lineWidth = Math.min(5, (Math.max(w, h) / 1100) * (1.2 + 0.6 / (s.z + 0.15)))
      ctx.beginPath()
      ctx.moveTo(w / 2 + dx * far, centerY + dy * far)
      ctx.lineTo(w / 2 + dx * near, centerY + dy * near)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    if (!reduced) requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  // A long name needs the whole line.
  const greeting = name.length > 14 ? name : `HI, ${name}`
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const [top, sill, side] = [-H / 2 + 44, H / 2 - (wide ? 265 : 400), W / 2]
  const middle = (top + sill) / 2
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const glass = `M${-side + 150} ${top}H${side - 150}L${side - 26} ${middle}L${side - 110} ${sill}H${-side + 110}L${-side + 26} ${middle}Z`
  const screen = wide ? 430 : 385 // half the width of the main display
  // Rows of buttons, in three groups that blink out of step.
  const buttons = (x, y, cols, rows) =>
    every(cols * rows, (i) => `<rect class="wsp-lamp${(i * 7) % 3}" x="${x + (i % cols) * 46}" y="${y + Math.floor(i / cols) * 40}" width="32" height="24" rx="6" fill="${LAMPS[(i * 3 + Math.floor(i / 4)) % 5]}"/>`)

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <radialGradient id="wsp-planet" cx=".32" cy=".28" r=".8"><stop offset="0" stop-color="#c8fff0"/><stop offset=".35" stop-color="#2ec4a6"/><stop offset=".75" stop-color="#0b5c73"/><stop offset="1" stop-color="#04182e"/></radialGradient>
        <linearGradient id="wsp-hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4468"/><stop offset=".6" stop-color="#1b2140"/><stop offset="1" stop-color="#0c1024"/></linearGradient>
        <linearGradient id="wsp-desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#59658f"/><stop offset=".08" stop-color="#2b3357"/><stop offset="1" stop-color="#0d1126"/></linearGradient>
        <clipPath id="wsp-disc"><circle r="330"/></clipPath>
      </defs>
      <g transform="translate(${wide ? 330 : 150} ${middle + 40})"><g class="wsp-world">
        <circle r="365" fill="#5ff5d8" opacity=".14"/><circle r="330" fill="url(#wsp-planet)"/>
        <g clip-path="url(#wsp-disc)" fill="#eafff8" opacity=".2"><path d="M-340-120Q-100-190 90-120T340-150V-95Q120-60-60-85T-340-60ZM-340 60Q-120 10 60 70T340 40V75Q100 130-90 95T-340 110ZM-200 200Q0 160 260 210V235Q0 200-200 225Z"/></g>
        <path d="M-318 90C-560 190-520 260-250 210S600-90 540-170C510-210 400-170 312-110" fill="none" stroke="#ffe3a6" stroke-width="26" opacity=".85"/>
      </g></g>
      <g transform="translate(0 ${middle}) scale(${wide ? 1 : 0.88})"><g class="wsp-sign">
        <path d="M-250 180H-214V${H}H-250ZM214 180H250V${H}H214Z" fill="#8791b5"/>
        <rect x="-390" y="-215" width="780" height="420" rx="26" fill="#f4f7ff"/><rect x="-374" y="-199" width="748" height="388" rx="16" fill="#0b7a4b"/>
        <text y="-128" text-anchor="middle" font-size="54">WELCOME TO</text>
        <text y="22" text-anchor="middle" font-size="172">DONE</text>
        <text x="-20" y="92" text-anchor="middle" font-size="54">POPULATION</text>
        <g transform="translate(236 73)"><g class="wsp-flip"><rect x="-38" y="-36" width="76" height="72" rx="10" fill="#fff"/><text class="wsp-count" y="22" text-anchor="middle" font-size="62" style="fill:#0b5a38">0</text></g></g>
        <text class="wsp-name" y="164" text-anchor="middle" font-size="${fitSize(greeting, 62, 660)}" style="fill:#ffd166"></text>
      </g></g>
      <g class="wsp-bridge">
        <path d="M${-W} ${-H}H${W}V${H}H${-W}Z${glass}" fill="url(#wsp-hull)" fill-rule="evenodd"/>
        <path d="${glass}" fill="none" stroke="#0a0e20" stroke-width="22"/><path d="${glass}" fill="none" stroke="#7f8fc4" stroke-width="5"/>
        <path d="M${-side + 190} ${top + 14}H${-side + 420}L${-side + 230} ${sill - 14}H${-side + 140}Z" fill="#fff" opacity=".05"/>
        <path d="M${-W} ${sill + 26}H${W}V${H}H${-W}Z" fill="url(#wsp-desk)"/>
        ${wide ? buttons(-side + 40, sill + 64, 6, 4) + buttons(side - 302, sill + 64, 6, 4) : buttons(-385, sill + 262, 17, 3)}
        <rect x="${-screen}" y="${sill + 48}" width="${screen * 2}" height="190" rx="18" fill="#04121f" stroke="#4cc9f0" stroke-width="5"/>
        <text x="0" y="${sill + 122}" text-anchor="middle" font-size="${wide ? 50 : 46}" style="fill:#8fe6ff">DESTINATION: DONE COLUMN</text>
        <text class="wsp-eta" x="0" y="${sill + 200}" text-anchor="middle" font-size="58" style="fill:#ffd166">ETA: 3 SPRINTS</text>
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${-H / 2} ${W} ${H}`)
  starDrive(root, { centerY: (window.innerHeight * (middle + H / 2)) / H, reduced: prefersReducedMotion() })

  for (let i = 0; i < 3; i++) move(`.wsp-lamp${i}`, [{ opacity: 1 }, { opacity: 0.25 }], { ms: 420 + i * 130, repeat: 12, alternate: true, fill: 'none', easing: 'steps(2)' })
  move('.wsp-bridge', [{ transform: 'none' }, { transform: 'translate(4px,-5px)' }, { transform: 'translate(-4px,3px)' }, { transform: 'none' }], { ms: 110, at: ENGAGE, repeat: 11, fill: 'none' })
  // Out of nowhere and nearly too close, the way ships always arrive.
  move('.wsp-world', [{ opacity: 0, transform: 'scale(.01)' }, { opacity: 1, transform: 'scale(1.08)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 420, at: ARRIVE })
  move('.wsp-sign', [{ opacity: 0, transform: 'scale(.02)' }, { opacity: 1, transform: 'scale(1.06)', offset: 0.75 }, { opacity: 1, transform: 'none' }], { ms: 480, at: ARRIVE + 130 })
  move('.wsp-flip', [{ transform: 'none' }, { transform: 'scaleY(0)' }, { transform: 'none' }], { ms: 220, at: FLIP, fill: 'none' })
  move('.wsp-name', [{ opacity: 0 }, { opacity: 1 }], { ms: 120, at: FLIP + 110 })
  write('.wsp-name', greeting)

  later(() => write('.wsp-eta', 'ETA: 3 SECONDS'), ENGAGE - 200)
  later(() => write('.wsp-eta', 'ARRIVED. NO BLOCKERS.'), ARRIVE)
  later(() => write('.wsp-count', '1'), FLIP + 110)

  playBeepBoop()
  later(() => playRiser(0.5), ENGAGE - 450)
  later(() => {
    flash(container, { color: '#cfe6ff', duration: 260 })
    playWhoosh(1.2)
  }, ENGAGE)
  later(playThump, ARRIVE)
  later(playPop, FLIP + 80)
  later(() => playChime(), FLIP + 180)
}
