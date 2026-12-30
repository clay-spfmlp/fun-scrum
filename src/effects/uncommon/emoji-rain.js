// The weather forecast: a 100% chance of emoji, and it is never wrong.
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playRumble, playSample } from '../sound'

export const duration = 3800
export const assets = ['/sounds/nerd-emoji-sound.mp3']
export const stage = '#33507f'

const EMOJIS = ['😂', '🤓', '😎', '🥳', '😱', '🤯', '😍', '🙃', '🤠', '😭', '🔥', '💩']
const POUR = 650

const cloud = (x, y, size, color, side) =>
  `<g class="emr-${side}"><g transform="translate(${x} ${y}) scale(${size})" fill="${color}"><circle cx="-150" cy="10" r="75"/><circle cx="-60" cy="-45" r="100"/><circle cx="60" cy="-30" r="115"/><circle cx="165" cy="15" r="75"/><rect x="-225" y="5" width="465" height="85" rx="42"/></g></g>`

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const bar = wide ? 130 : 200
  const ground = H - bar
  // The umbrella: x, the y of its rim, and half its width.
  const brolly = wide ? { x: W * 0.66, y: ground - 270, r: 300 } : { x: 430, y: ground - 262, r: 290 }
  const puffs = wide ? Math.ceil(W / 300) : 4
  const { x: bx, y: by, r } = brolly
  const name = (winner || 'You').toUpperCase()
  const cards = wide ? [90, 250, 620] : [50, 330, 760]
  const [cx, cy, cw] = cards

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="emr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f3157"/><stop offset="1" stop-color="#8fb4d9"/></linearGradient>
        <linearGradient id="emr-red" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff5a5f"/><stop offset="1" stop-color="#b3123f"/></linearGradient>
      </defs>
      <path d="M0 0H${W}V${H}H0Z" fill="url(#emr-sky)"/>
      <g transform="translate(${bx} ${by})"><g class="emr-brolly" style="transform-origin:0 0">
        <path d="M0-${r * 0.72}V${r * 0.8}q0 38 36 38t36-38" fill="none" stroke="#3a2418" stroke-width="16" stroke-linecap="round"/>
        <path d="M-${r} 0Q-${r} -${r * 0.68} 0 -${r * 0.68}T${r} 0Q${r * 0.83} -44 ${r * 0.66} 0Q${r * 0.5} -44 ${r * 0.33} 0Q0 -56 -${r * 0.33} 0Q-${r * 0.5} -44 -${r * 0.66} 0Q-${r * 0.83} -44 -${r} 0Z" fill="url(#emr-red)"/>
        <path d="M-${r * 0.66} 0Q-${r * 0.6} -${r * 0.5} 0 -${r * 0.68}Q-${r * 0.3} -${r * 0.4} -${r * 0.33} 0Q-${r * 0.5} -44 -${r * 0.66} 0ZM${r * 0.66} 0Q${r * 0.6} -${r * 0.5} 0 -${r * 0.68}Q${r * 0.3} -${r * 0.4} ${r * 0.33} 0Q${r * 0.5} -44 ${r * 0.66} 0Z" fill="#fff" fill-opacity=".85"/>
      </g></g>
      <foreignObject x="0" y="0" width="${W}" height="${ground}"><canvas xmlns="http://www.w3.org/1999/xhtml" width="${W}" height="${Math.round(ground)}" style="display:block"></canvas></foreignObject>
      ${Array.from({ length: puffs }, (_, i) => cloud(60 + i * 300, wide ? 40 + (i % 2) * 40 : 80 + (i % 2) * 70, 1.05, i % 2 ? '#e9f0fa' : '#c3d0e4', i < puffs / 2 ? 'left' : 'right')).join('')}
      <g class="emr-card"><g transform="translate(${cx} ${cy})">
        <rect width="${cw}" height="290" rx="26" fill="#0d1b3ee8"/><rect width="${cw}" height="74" rx="26" fill="#1769ff"/><path d="M0 40H${cw}V74H0Z" fill="#1769ff"/>
        <text x="32" y="53" font-size="42">TODAY'S FORECAST</text>
        <text x="32" y="204" font-size="${wide ? 122 : 140}" style="fill:#ffd166">100%</text>
        <text x="${cw - 32}" y="142" font-size="48" text-anchor="end">CHANCE</text><text x="${cw - 32}" y="198" font-size="48" text-anchor="end">OF EMOJI</text>
        <text x="32" y="262" font-size="34" style="fill:#a9c4ff">TOMORROW: THE SAME MEETING</text>
      </g></g>
      <g class="emr-bar"><path d="M0 ${ground}H${W}V${H + 9}H0Z" fill="#c8102e"/><path d="M0 ${ground}H${W}v8H0Z" fill="#ffd166"/>
        ${wide
          ? `<text x="50" y="${ground + 88}" font-size="58" style="fill:#ffd166">SEVERE UPDATE WARNING:</text><text class="emr-name" x="920" y="${ground + 90}" font-size="${fitSize(name, 70, 560)}"></text>`
          : `<text x="430" y="${ground + 76}" text-anchor="middle" font-size="50" style="fill:#ffd166">SEVERE UPDATE WARNING</text><text class="emr-name" x="430" y="${ground + 160}" text-anchor="middle" font-size="${fitSize(name, 76, 710)}"></text>`}
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.emr-name', name)

  move('.emr-card', [{ transform: `translateX(-${W}px)` }, { transform: 'none' }], { ms: 320, at: 60 })
  move('.emr-brolly', [{ transform: 'scale(.12, 1)' }, { transform: 'scale(1.12, .92)', offset: 0.6 }, { transform: 'none' }], { ms: 300, at: 480 })
  move('.emr-bar', [{ transform: `translateY(${bar + 20}px)` }, { transform: 'none' }], { ms: 260, at: 1300 })
  move('.emr-left', [{ transform: 'none' }, { transform: 'translateX(-70px)' }], { ms: 700, at: POUR - 200 })
  move('.emr-right', [{ transform: 'none' }, { transform: 'translateX(70px)' }], { ms: 700, at: POUR - 200 })
  later(() => playRumble(0.8), POUR - 350)
  later(() => playSample('/sounds/nerd-emoji-sound.mp3', { maxDuration: duration - POUR - 100 }), POUR)

  const SIZE = wide ? 78 : 84
  const sprites = EMOJIS.map((emoji) => {
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = SIZE * 1.3
    const c = sprite.getContext('2d')
    c.font = `${SIZE}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(emoji, SIZE * 0.65, SIZE * 0.7)
    return sprite
  })
  const canvas = root.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const slot = SIZE / 2
  const heap = new Array(Math.ceil(W / slot) + 1).fill(0)
  const drops = Array.from({ length: wide ? 340 : 190 }, (_, i) => ({ at: POUR + i * (wide ? 7 : 13), x: Math.random() * W, y: -SIZE, vx: 0, vy: 700 + Math.random() * 300, spin: Math.random() * 6, turn: Math.random() * 8 - 4, sprite: sprites[i % sprites.length] }))

  const step = (d, dt) => {
    if (d.done) return
    d.vy += 1900 * dt
    d.y += d.vy * dt
    d.x += d.vx * dt
    d.spin += d.turn * dt
    // Off the umbrella it goes, to the nearer side.
    const off = (d.x - bx) / r
    if (Math.abs(off) < 1 && d.vy > 0) {
      const roof = by - r * 0.68 * Math.sqrt(1 - off * off) - SIZE * 0.4
      if (d.y > roof && d.y < roof + 130) {
        d.y = roof
        d.vy = -260 - Math.random() * 200
        d.vx = (off < 0 ? -1 : 1) * (330 + Math.random() * 260)
      }
    }
    let s = Math.max(0, Math.min(heap.length - 1, Math.round(d.x / slot)))
    if (d.y < ground - heap[s] - SIZE * 0.35) return
    // It rolls down to a lower neighbor, so the heap gets slopes and not towers.
    for (let n = 0; n < 6; n++) s = [s - 1, s + 1].reduce((low, k) => (heap[k] < heap[low] - slot * 0.5 ? k : low), s)
    d.done = true
    d.x = s * slot
    d.y = ground - heap[s] - SIZE * 0.35
    heap[s] += SIZE * 0.42
  }
  const paint = () => {
    ctx.clearRect(0, 0, W, ground)
    for (const d of drops) {
      if (d.y <= -SIZE) continue
      ctx.setTransform(Math.cos(d.spin), Math.sin(d.spin), -Math.sin(d.spin), Math.cos(d.spin), d.x, d.y)
      ctx.drawImage(d.sprite, -SIZE * 0.65, -SIZE * 0.65)
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }

  if (prefersReducedMotion()) {
    // The shower already over: everything lies where it landed.
    for (const d of drops) while (!d.done) step(d, 0.016)
    paint()
    return
  }
  const start = performance.now()
  let last = start
  const frame = (now) => {
    if (!canvas.isConnected) return
    const dt = Math.min(0.04, Math.max(0, now - last) / 1000)
    last = now
    for (const d of drops) if (now - start > d.at) step(d, dt)
    paint()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
