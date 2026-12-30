// Slam Dunk: from under the hoop, the cleanest shot ever taken. The glass breaks anyway.
import { screenShake } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playAirhorn, playSample, playWhoosh } from '../sound'

export const duration = 3800
export const assets = ['/sounds/net-swish-glass.mp3', '/sounds/crowd-roar.mp3']
export const stage = '#0d0a1c'

// The recording is half a second of soft swish, then the glass goes at 0.55.
const [SOUND, SWISH, GLASS, BOARD] = [650, 900, 1200, 1950]
const [RIM, NET, BALL] = [96, 150, 74] // the ring's half width, the net's length, the ball's radius at the hoop
const clamp = (n) => Math.max(0, Math.min(1, n))
const noise = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}

// The seams of a basketball on a real sphere, turned backwards by `spin`, front half only.
const SEAMS = [
  (a) => [Math.cos(a), Math.sin(a), 0],
  (a) => [0, Math.cos(a), Math.sin(a)],
  ...[-1, 1].map((side) => (a) => {
    const x = side * (0.62 - 0.22 * Math.cos(2 * a))
    const r = Math.sqrt(1 - x * x)
    return [x, r * Math.cos(a), r * Math.sin(a)]
  }),
]
function seamPath(spin) {
  let d = ''
  for (const seam of SEAMS) {
    let pen = 'M'
    for (let i = 0; i <= 40; i++) {
      const [x0, y0, z0] = seam((i / 40) * Math.PI * 2)
      // A fixed lean first, so that no seam is ever a dead straight line.
      const [x, y] = [x0 * 0.9 - y0 * 0.44, x0 * 0.44 + y0 * 0.9]
      const z = y * Math.sin(spin) + z0 * Math.cos(spin)
      if (z < 0) pen = 'M'
      else {
        d += `${pen}${(x * 100).toFixed(1)} ${((y * Math.cos(spin) - z0 * Math.sin(spin)) * 100).toFixed(1)}`
        pen = 'L'
      }
    }
  }
  return d
}

// Knots on five rings that get narrower. `ball` is how far down the net the ball is, and `kick` flips the end up.
function netPath(ball, kick) {
  const knot = (i, row) => {
    const down = row / 5
    const bulge = Math.max(0, 1 - Math.abs(down - ball) * 3) * 26
    const half = RIM * (1 - 0.42 * down) + bulge
    const angle = (i / 9) * Math.PI
    return `${(-Math.cos(angle) * half + kick * 26 * down).toFixed(1)} ${(down * NET * (1 - 0.75 * Math.abs(kick) * down) + Math.sin(angle) * 20 * (1 - down * 0.6)).toFixed(1)}`
  }
  let d = ''
  for (let row = 0; row < 5; row++)
    for (let i = 0; i <= 9; i++) for (const side of [-0.5, 0.5]) {
      const [from, to] = [i + (row % 2) * 0.5, i + (row % 2) * 0.5 + side]
      if (from <= 9 && to >= 0 && to <= 9) d += `M${knot(from, row)}L${knot(to, row + 1)}`
    }
  return d
}

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  // The middle of the ring is 0,0. The glass stands behind and above it.
  const top = wide ? -410 : -H * 0.42
  const bottom = top + H
  const [left, right, up, low] = [-330, 330, -350, 40]
  // The glass in pieces: a fan around the ring, cut into bands.
  const RINGS = [0, 90, 190, 310, 520]
  const corner = (ray, ring) => {
    const angle = ((ray + (noise(ray, 3) - 0.5) * 0.5) / 15) * Math.PI * 2
    const r = RINGS[ring] * (ring === 4 ? 1 : 0.85 + noise(ray, ring) * 0.3)
    return `${Math.max(left, Math.min(right, Math.cos(angle) * r)).toFixed(0)} ${Math.max(up, Math.min(low, -30 + Math.sin(angle) * r)).toFixed(0)}`
  }
  const shards = every(60, (i) => {
    const [ray, ring] = [i % 15, Math.floor(i / 15)]
    const next = (ray + 1) % 15
    return `<path class="slm-shard" d="M${corner(ray, ring)}L${corner(ray, ring + 1)}L${corner(next, ring + 1)}L${corner(next, ring)}Z" fill="${['#cfe9ff', '#8fc4ee', '#eef8ff'][i % 3]}" fill-opacity="${0.22 + noise(i, 5) * 0.35}" stroke="#fff" stroke-width="3"/>`
  })
  const lamps = [-0.42, -0.15, 0.15, 0.42].map((x) => `<circle cx="${x * W}" cy="${top + 60}" r="120" fill="url(#slm-lamp)"/><path d="M${x * W} ${top + 40}L${x * W * 0.4 - 190} ${bottom}H${x * W * 0.4 + 190}Z" fill="#cfe0ff" opacity=".05"/>`).join('')
  const crowd = every(wide ? 420 : 380, (i) => {
    const row = Math.floor(i / (wide ? 42 : 24))
    const step = W / (wide ? 41 : 23)
    return `<circle cx="${(-W / 2 + (i % (wide ? 42 : 24)) * step + noise(i) * 24).toFixed(0)}" cy="${(top + H * 0.2 + row * H * (wide ? 0.052 : 0.034) + noise(i, 2) * 14).toFixed(0)}" r="${17 + row * 0.8}" fill="hsl(${250 + noise(i, 3) * 70} ${25 + noise(i, 4) * 30}% ${13 + noise(i, 5) * 15}%)"/>`
  })
  const panel = wide ? 1320 : 800
  const panelY = wide ? 324 : bottom - H * 0.23

  const { root, move, write } = scene(container, {
    duration,
    background: 'radial-gradient(circle at 50% 40%, #3a2a66, #0d0a1c 75%)',
    svg: `
      <defs>
        <radialGradient id="slm-lamp"><stop offset="0" stop-color="#fff"/><stop offset=".2" stop-color="#e6efff" stop-opacity=".8"/><stop offset="1" stop-color="#9db8ff" stop-opacity="0"/></radialGradient>
        <radialGradient id="slm-ball" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#ffc27a"/><stop offset=".35" stop-color="#ee7a24"/><stop offset=".8" stop-color="#a8430c"/><stop offset="1" stop-color="#4f1c04"/></radialGradient>
        <linearGradient id="slm-pane" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6f4ff" stop-opacity=".5"/><stop offset=".45" stop-color="#9cc8ee" stop-opacity=".16"/><stop offset="1" stop-color="#d4ebff" stop-opacity=".36"/></linearGradient>
      </defs>
      ${crowd}${every(26, (i) => `<circle class="slm-snap${i % 3}" cx="${(noise(i, 7) - 0.5) * W}" cy="${top + H * (0.2 + noise(i, 8) * 0.45)}" r="26" fill="url(#slm-lamp)" opacity="0"/>`)}${lamps}
      <path d="M-46 ${low}H46L90 ${bottom}H-90Z" fill="#1b1730"/><path d="M-46 ${low}H-20L-40 ${bottom}H-90Z" fill="#3a3260"/>
      <g class="slm-pane"><path d="M${left} ${up}H${right}V${low}H${left}Z" fill="url(#slm-pane)"/><path d="M-105-205H105V-45H-105Z" fill="none" stroke="#fff" stroke-width="13"/><path d="M-290 ${up}h130L-300-40h-30V-250Z" fill="#fff" opacity=".12"/></g>
      <path d="M${left} ${up}H${right}V${low}H${left}Z" fill="none" stroke="#f4f6ff" stroke-width="18"/><path d="M${left - 9} ${low - 10}H${right + 9}v26H${left - 9}Z" fill="#e5383b"/>
      <path d="M-44-14H44V26H-44Z" fill="#b3260f"/>
      <ellipse rx="${RIM}" ry="22" fill="none" stroke="#a32c0b" stroke-width="13"/>
      <g class="slm-inside"></g>
      <path class="slm-net" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
      <path d="M${-RIM} 0A${RIM} 22 0 0 0 ${RIM} 0" fill="none" stroke="#ff5a26" stroke-width="15" stroke-linecap="round"/>
      <g class="slm-shards" opacity="0">${shards}</g>
      <g class="slm-ball"><circle r="100" fill="url(#slm-ball)"/><path class="slm-seams" fill="none" stroke="#2a1006" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-34" cy="-46" rx="26" ry="15" fill="#fff" opacity=".28" transform="rotate(-38 -34 -46)"/></g>
      <g transform="translate(0 ${panelY})"><g class="slm-board">
        <rect x="${-panel / 2}" y="-152" width="${panel}" height="304" rx="24" fill="#05060d" stroke="#5c6690" stroke-width="12"/><rect x="${-panel / 2 + 20}" y="-132" width="${panel - 40}" height="264" rx="10" fill="#120c08"/>
        <text y="${wide ? -26 : -46}" text-anchor="middle" font-size="${wide ? 118 : 74}" style="fill:#ffb020">NOTHING BUT .NET</text>
        <text class="slm-name" y="56" text-anchor="middle" font-size="${fitSize(name, 84, (panel - 80) * 0.85)}"></text><text y="112" text-anchor="middle" font-size="44" style="fill:#cfe0ff">FROM WAY DOWNTOWN</text></g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${top} ${W} ${H}`)
  // Past the edges of the screen, so the shake never shows what is behind.
  root.style.inset = '-20px'
  write('.slm-name', name)

  const [ball, seams, net, inside] = ['.slm-ball', '.slm-seams', '.slm-net', '.slm-inside'].map((s) => root.querySelector(s))
  const place = (t) => {
    // Up from beside us, over the ring, down through it, and away below.
    const fly = clamp((t - 60) / (SWISH - 60))
    const fall = Math.max(0, t - SWISH) / 1000
    const size = BALL + (1 - fly) ** 2 * 190
    const x = (1 - fly) * W * (wide ? 0.3 : 0.34)
    const y = fly < 1 ? (1 - fly) * bottom * 1.1 - Math.sin(fly * Math.PI) * (wide ? 420 : 560) : 420 * fall + 1500 * fall ** 2
    // From its highest point on it belongs behind the front of the ring.
    if (fly > 0.72 && ball.parentNode !== inside) inside.append(ball)
    ball.setAttribute('transform', `translate(${x} ${y}) scale(${size / 100})`)
    seams.setAttribute('d', seamPath(t / 95))
    const after = Math.max(0, t - SWISH - 190)
    net.setAttribute('d', netPath(fly < 1 ? -1 : y / NET, after ? Math.sin(after / 55) * Math.exp(-after / 190) : 0))
  }
  const began = performance.now()
  const reduced = prefersReducedMotion()
  const frame = (now) => {
    if (!root.isConnected) return
    place(now - began)
    requestAnimationFrame(frame)
  }
  // Reduced motion: the ball already in the net, then the broken glass and the score.
  place(reduced ? SWISH + 80 : 0)
  if (!reduced) requestAnimationFrame(frame)

  move('.slm-pane', [{ opacity: 1 }, { opacity: 0 }], { ms: 1, at: GLASS })
  move('.slm-shards', [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: GLASS })
  // Cracked for a moment, so everybody sees it, and then it all comes down, the middle first.
  root.querySelectorAll('.slm-shard').forEach((el, i) => {
    el.style.cssText = 'transform-box:fill-box;transform-origin:center'
    const side = (i % 15) / 15 > 0.25 && (i % 15) / 15 < 0.75 ? -1 : 1
    el.animate([{ transform: 'none' }, { transform: `translate(${side * noise(i, 9) * 260}px,${H}px) rotate(${side * (90 + noise(i, 10) * 300)}deg)` }], {
      duration: reduced ? 1 : 800 + noise(i, 11) * 300, delay: GLASS + 170 + Math.floor(i / 15) * 70 + noise(i, 12) * 90, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards',
    })
  })
  for (let i = 0; i < 3; i++) move(`.slm-snap${i}`, [{ opacity: 0 }, { opacity: 0.9, offset: 0.3 }, { opacity: 0 }], { ms: 260, at: SWISH + i * 150, repeat: 5, fill: 'none' })
  move('.slm-board', [{ transform: `translateY(${H}px)` }, { transform: 'translateY(-18px)', offset: 0.75 }, { transform: 'none' }], { ms: 340, at: BOARD })

  playWhoosh(0.4)
  later(() => playSample('/sounds/net-swish-glass.mp3', { maxDuration: 2600 }), SOUND)
  later(() => screenShake(container, { duration: 420 }), GLASS)
  later(() => playSample('/sounds/crowd-roar.mp3', { volume: 0.7, maxDuration: duration - GLASS - 300 }), GLASS + 200)
  later(playAirhorn, BOARD + 150)
}
