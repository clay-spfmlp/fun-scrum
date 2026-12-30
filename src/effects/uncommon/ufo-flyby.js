// UFO Flyby: a saucer that rents out its banner. First pass, no customers. Second pass, one.
import { later, prefersReducedMotion } from '../runtime'
import { scene, stageWidth } from '../scenes'
import { playBeepBoop, playChaChing, playSpotlightSwell, playWhoosh } from '../sound'

export const duration = 3800
export const assets = ['/images/ufo.svg']
export const stage = '#1b1446'

const [GONE, BACK, PARKED] = [1500, 1620, 2350]
const FONT = '"Arial Black", Inter, system-ui, sans-serif'
const clamp = (n) => Math.max(0, Math.min(1, n))
const noise = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}

// A row of towers across the whole width, with some of the windows lit.
function towers(W, base, { size, tall, color, lit, seed }) {
  let art = ''
  for (let x = -W / 2 - 40, i = 0; x < W / 2; i++) {
    const w = size * (0.7 + noise(i, seed) * 0.7)
    const h = tall * (0.45 + noise(i, seed + 1) * 0.55)
    art += `<path d="M${x} ${base}V${base - h}h${w}V${base}Z" fill="${color}"/>`
    if (noise(i, seed + 2) > 0.65) art += `<path d="M${x + w / 2 - 4} ${base - h}v${-size * 0.6}h8v${size * 0.6}Z" fill="${color}"/><circle cx="${x + w / 2}" cy="${base - h - size * 0.6}" r="6" fill="#ff5d5d"/>`
    for (let y = base - h + 22; y < base - 20; y += 34)
      for (let wx = x + 14, k = 0; wx < x + w - 22; wx += 28, k++) if (noise(i * 31 + k, y) < 0.38) art += `<path d="M${wx} ${y}h13v18h-13Z" fill="${lit}"/>`
    x += w + 4
  }
  return art
}

// The banner, printed once. Each line is as large as its room allows.
function printBanner(w, h, lines, paper, ink) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = ink
  ctx.lineWidth = h * 0.03
  ctx.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const [text, y, size] of lines) {
    ctx.font = `900 ${h * size}px ${FONT}`
    const room = (w - h * 0.24) / ctx.measureText(text).width
    if (room < 1) ctx.font = `900 ${h * size * room}px ${FONT}`
    ctx.fillText(text, w / 2, h * y)
  }
  return canvas
}

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const bottom = H / 2
  const { root } = scene(container, {
    duration,
    background: 'linear-gradient(#1b1446, #6a2c86 48%, #f0646a 74%, #ffb45e 90%, #2c1850 96%)',
    svg: `${Array.from({ length: 50 }, (_, i) => `<circle cx="${(noise(i) - 0.5) * W}" cy="${-H / 2 + noise(i, 2) * H * 0.45}" r="${1.5 + noise(i, 3) * 2.5}" fill="#fff" opacity="${0.3 + noise(i, 4) * 0.6}"/>`).join('')}
      <circle cx="${W * 0.27}" cy="${bottom - 250}" r="120" fill="#ffe2a0"/>
      ${towers(W, bottom, { size: 90, tall: 430, color: '#7b3577', lit: '#ffb98a', seed: 3 })}
      ${towers(W, bottom, { size: 130, tall: 300, color: '#2c1850', lit: '#ffdf7e', seed: 11 })}`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${-H / 2} ${W} ${H}`)

  const canvas = document.createElement('canvas')
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = window.innerWidth * ratio
  canvas.height = window.innerHeight * ratio
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  root.append(canvas)
  const ctx = canvas.getContext('2d')
  const saucer = Object.assign(new Image(), { src: '/images/ufo.svg' })

  const vacant = printBanner(900, 200, [['YOUR AD HERE', 0.53, 0.55]], '#fff6dc', '#c2255c')
  const [adW, adH] = wide ? [1090, 330] : [800, 400]
  const sold = printBanner(adW * 1.5, adH * 1.5, [[name, 0.3, 0.36], ['FOR STAND-UP', 0.62, 0.26], ['Paid for by people who want to sit down', 0.85, 0.1]], '#ffd93d', '#25104a')

  // Cloth: thin upright slices, each a little higher or lower than the last, lit by its slope.
  // The wave is smallest at the end that is tied on.
  const drawBanner = (print, x, y, w, h, t, tied, wave) => {
    const slices = 90
    for (let i = 0; i < slices; i++) {
      const loose = 0.35 + 0.65 * Math.abs(i / slices - tied)
      const phase = i * 0.13 * (tied ? -1 : 1) - t / 130
      ctx.drawImage(print, (i / slices) * print.width, 0, print.width / slices, print.height, x + (i / slices) * w, y + Math.sin(phase) * wave * loose, w / slices + 1, h)
      const light = Math.cos(phase) * loose
      ctx.fillStyle = light > 0 ? `rgba(255,255,255,${light * 0.28})` : `rgba(30,0,60,${-light * 0.32})`
      ctx.fillRect(x + (i / slices) * w, y + Math.sin(phase) * wave * loose, w / slices, h)
    }
  }
  const rope = (x1, y1, x2, y2) => {
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  const drawSaucer = (x, y, w, tilt) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt)
    ctx.drawImage(saucer, -w / 2, -w * 0.34, w, w * 0.55)
    ctx.restore()
  }

  const draw = (t) => {
    ctx.setTransform(canvas.width / W, 0, 0, canvas.width / W, canvas.width / 2, canvas.height / 2)
    ctx.clearRect(-W / 2, -H / 2, W, H)
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 4
    if (t < GONE) {
      // Far away, left to right.
      const [w, h] = wide ? [620, 138] : [500, 111]
      const x = -W / 2 - 130 + (t / GONE) * (W + w + 420)
      const y = -H * 0.2 + Math.sin(t / 210) * 16
      rope(x - 90, y, x - 190, y - h / 2 + 8)
      rope(x - 90, y, x - 190, y + h / 2 - 8)
      drawBanner(vacant, x - 190 - w, y - h / 2, w, h, t, 1, 14)
      drawSaucer(x, y, 230, 0.09)
    } else if (t > BACK) {
      // Then close by, right to left, and it stops for everyone to read.
      const slide = (1 - clamp((t - BACK) / (PARKED - BACK))) ** 3
      const bob = Math.sin(t / 260) * 9
      const x = (wide ? -W / 2 + 205 : 0) + slide * W * 1.35
      const y = (wide ? -60 : -H * 0.24) + bob
      const [left, up] = wide ? [x + 230, y - adH / 2] : [x - adW / 2, y + 190]
      if (wide) {
        rope(x + 120, y, left, up + 10)
        rope(x + 120, y, left, up + adH - 10)
      } else {
        rope(x - 130, y + 40, left + 40, up + 10)
        rope(x + 130, y + 40, left + adW - 40, up + 10)
      }
      drawBanner(sold, left, up, adW, adH, t, 0, 16)
      drawSaucer(x, y, wide ? 370 : 480, -0.14 * slide)
    }
  }
  const began = performance.now()
  const reduced = prefersReducedMotion()
  const frame = (now) => {
    if (!canvas.isConnected) return
    const t = now - began
    // Reduced motion gets two still pictures, one for each banner.
    draw(reduced ? (t < GONE ? GONE * 0.55 : duration) : t)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  playBeepBoop()
  later(() => playWhoosh(0.9), 300)
  later(playChaChing, GONE - 50)
  later(() => playWhoosh(0.7), BACK)
  later(playSpotlightSwell, PARKED - 200)
}
