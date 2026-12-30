// Slow-Mo Walk Away: something important blows up, and an office chair rolls away without looking.
import { flash, screenShake } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playRumble, playThump } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#140a12'

const BOOM_AT = 250
const LINES = ['COOL CHAIRS DON’T LOOK AT EXPLOSIONS', '“IT WORKED IN STAGING”', '“SOMEONE SHOULD LOOK AT THAT”', '“I ONLY CHANGED THE CSS”']

// A soft lump of fire or smoke, lit from the upper left. They are drawn once, then stamped many times.
function lump(light, body, edge) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const fill = ctx.createRadialGradient(50, 46, 4, 64, 64, 62)
  fill.addColorStop(0, light)
  fill.addColorStop(0.5, body)
  fill.addColorStop(0.8, edge)
  fill.addColorStop(1, `${edge.slice(0, 7)}00`)
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, 128, 128)
  return canvas
}

function fireball(canvas, middleX, baseY, reach) {
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  const ctx = canvas.getContext('2d')
  const heats = [lump('#ffffff', '#fff3b0', '#ffc53d'), lump('#fff0a0', '#ffb02e', '#f2701d'), lump('#ffc04a', '#ef6a1a', '#a82a10'), lump('#e0601f', '#7a2415', '#33131a'), lump('#6b3a35', '#3a2228', '#1f141c')]
  // Each lump has its own way out from the middle. The far ones cool first, and are mostly drawn first.
  const lumps = Array.from({ length: 130 }, () => {
    const angle = -Math.PI * (0.02 + Math.random() * 0.96)
    const far = Math.sqrt(Math.random())
    return { x: Math.cos(angle) * far * 1.15, y: Math.sin(angle) * far, order: far + Math.random() * 0.45, size: 0.2 + Math.random() * 0.24, cool: far * 0.9 + Math.random() * 0.8 }
  }).sort((a, b) => b.order - a.order)

  const draw = (t) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    // A fast bloom that keeps creeping outward: slow motion.
    const grow = reach * (1 - Math.exp(-t * 4.5)) * (0.86 + t * 0.1)
    for (const { x, y, size, cool } of lumps) {
      const heat = Math.min(heats.length - 1, Math.max(0, t * 1.15 + cool - 0.35))
      const r = grow * size * (1 + t * 0.12)
      const [px, py] = [middleX + x * grow - r, baseY + y * grow - t * reach * 0.06 - r]
      ctx.globalAlpha = 1
      ctx.drawImage(heats[Math.floor(heat)], px, py, r * 2, r * 2)
      ctx.globalAlpha = heat % 1
      ctx.drawImage(heats[Math.ceil(heat)], px, py, r * 2, r * 2)
    }
  }
  if (prefersReducedMotion()) return draw(0.8)
  const start = performance.now()
  const tick = (now) => {
    if (!canvas.isConnected) return
    draw(Math.max(0, now - start) / 1000)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const starring = `${(winner || 'Your').toUpperCase()}${winner ? '’S' : ''} CHAIR`
  const line = LINES[Math.floor(Math.random() * LINES.length)]
  const horizon = H * (wide ? 0.66 : 0.62)
  const floor = H * (wide ? 0.95 : 0.78)
  const [starY, lineY] = wide ? [105, 185] : [150, 225]
  // One leg of the base, with its wheel.
  const leg = (x, y) => `<path d="M0-62 ${x} ${y - 30}" stroke-width="20"/><circle cx="${x}" cy="${y - 12}" r="17" fill="#0a0508"/>`

  const { root, move, write } = scene(container, {
    duration,
    background: `linear-gradient(#1a1030, #5b2333 ${(horizon / H) * 100}%, #1a0d12 ${(horizon / H) * 100}%)`,
    svg: `
      <defs><radialGradient id="slomo-road" cx=".5" cy="0" r=".85"><stop offset="0" stop-color="#d9682a"/><stop offset=".4" stop-color="#7a2f1b"/><stop offset="1" stop-color="#1a0d12"/></radialGradient>
        <linearGradient id="slomo-lens" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffcf6b"/><stop offset=".5" stop-color="#d14a1c"/><stop offset="1" stop-color="#3a0f14"/></linearGradient></defs>
      <path d="M-99 ${horizon}H${W + 99}V${H + 99}H-99Z" fill="#1a0d12"/>
      <path class="slomo-road" d="M-99 ${horizon}H${W + 99}V${H + 99}H-99Z" fill="url(#slomo-road)"/>
      <g transform="translate(${W / 2} ${floor}) scale(${wide ? 1.02 : 1.25})"><ellipse rx="230" ry="26" opacity=".6"/>
        <g class="slomo-chair" fill="#0a0508" stroke="#0a0508" stroke-linecap="round" stroke-linejoin="round">
          ${leg(-150, 0)}${leg(150, 0)}${leg(-75, 18)}${leg(75, 18)}<path d="M0-62V-200" stroke-width="30"/>
          <path d="M-125-205Q0-180 125-205L132-240Q0-262-132-240Z" stroke-width="16"/>
          <path d="M-112-215H-178V-318M112-215H178V-318" fill="none" stroke-width="17"/><path d="M-208-322H-150M208-322H150" stroke-width="30"/>
          <path d="M-98-262C-128-350-118-440-88-470Q0-492 88-470C118-440 128-350 98-262Q0-240-98-262Z" stroke-width="14"/><path d="M-30-480V-520M30-480V-520" stroke-width="16"/>
          <path d="M-84-516Q-98-600-70-616Q0-632 70-616Q98-600 84-516Q0-500-84-516Z" stroke-width="12"/>
          <path d="M-92-268C-120-350-110-436-84-464M92-268C120-350 110-436 84-464M-80-522Q-92-598-68-611M80-522Q92-598 68-611" fill="none" stroke="#ff9a3c" stroke-width="5"/>
          <g stroke="#0a0508" stroke-width="7"><path d="M-82-590H-8L-14-554Q-42-534-70-554ZM82-590H8L14-554Q42-534 70-554Z" fill="url(#slomo-lens)"/><path d="M-96-590H96" stroke-width="12"/></g>
          <path class="slomo-glint" d="M-66-582-48-582-58-552-66-558ZM24-582 42-582 32-548 22-554Z" fill="#fff" stroke="none"/>
        </g></g>
      <g class="slomo-words" text-anchor="middle" stroke="#0a0508" stroke-width="14" stroke-linejoin="round" paint-order="stroke">
        <text class="slomo-star" x="${W / 2}" y="${starY}" font-size="${fitSize(starring, wide ? 92 : 76, W * 0.92)}" style="fill:#ffd166"></text>
        <text class="slomo-line" x="${W / 2}" y="${lineY}" font-size="${fitSize(line, wide ? 54 : 44, W * 0.92)}"></text></g>`,
  })
  const svg = root.querySelector('svg')
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.slomo-star', starring)
  write('.slomo-line', line)
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  root.insertBefore(canvas, svg)

  move('.slomo-road', [{ opacity: 0.1 }, { opacity: 1 }], { ms: 250, at: BOOM_AT })
  // It comes toward us and never hurries.
  move('.slomo-chair', [{ transform: 'translateX(-14px) scale(.72) rotate(-1.5deg)' }, { transform: 'translateX(12px) scale(.86) rotate(1.5deg)', offset: 0.5 }, { transform: 'scale(1)' }], { ms: duration, easing: 'linear' })
  move('.slomo-glint', [{ opacity: 0 }, { opacity: 0.9, offset: 0.4 }, { opacity: 0.35 }], { ms: 500, at: 1000 })
  move('.slomo-words', [{ opacity: 0 }, { opacity: 1 }], { ms: 200, at: 850 })

  later(() => {
    fireball(canvas, window.innerWidth / 2, (horizon / H) * window.innerHeight, window.innerHeight * (wide ? 0.68 : 0.42))
    flash(container, { color: '#ffe9b0', duration: 260 })
    screenShake(container, { duration: 450 })
    playThump()
    playRumble(1.8)
  }, BOOM_AT)
}
