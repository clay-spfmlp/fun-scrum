// Wednesday Morning Fever: a mirror ball, a lit dance floor, and the winner has the floor.
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playArpeggio, playPowerUp, playThump } from '../sound'

export const duration = 3700
export const assets = []
export const stage = '#0d0620'

const [LIGHTS, NAME] = [520, 1250]
const BEAT = 480
const COLORS = ['#ff2e88', '#ffb400', '#19d3ff', '#8b4dff', '#2be37a', '#ff5a36']

// Words as rows of on and off tiles: drawn tiny, then read back pixel by pixel.
function tileWords(text) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const font = '900 13px Verdana, sans-serif'
  ctx.font = font
  const cols = (canvas.width = Math.ceil(ctx.measureText(text).width) + 1)
  canvas.height = 14
  ctx.font = font
  ctx.fillText(text, 0, 11)
  const { data } = ctx.getImageData(0, 0, cols, 14)
  const on = []
  for (let i = 0; i < cols * 14; i++) if (data[i * 4 + 3] > 115) on.push([i % cols, Math.floor(i / cols)])
  return { cols, on }
}

// Two lines when that keeps the letters big, split at the space nearest the middle.
function wrap(name, room) {
  const spaces = [...name].flatMap((c, i) => (c === ' ' ? [i] : []))
  if (name.length <= room || !spaces.length) return [name]
  const cut = spaces.reduce((best, i) => (Math.abs(i - name.length / 2) < Math.abs(best - name.length / 2) ? i : best))
  return [name.slice(0, cut), name.slice(cut + 1)]
}

export function run(container, { winner } = {}) {
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:42;pointer-events:none'
  canvas.setAttribute('aria-hidden', 'true')
  const W = (canvas.width = window.innerWidth)
  const H = (canvas.height = window.innerHeight)
  const ctx = canvas.getContext('2d')
  spawn(container, canvas, duration)

  const tall = H > W
  const R = Math.min(W * 0.21, H * 0.17)
  const horizon = H * 0.7
  const ballY = R * 1.5
  const day = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase()

  // The wall of small dark tiles, once plain and once with the words lit up in it.
  const lines = [...wrap((winner || 'You').toUpperCase(), tall ? 7 : 15), winner ? 'HAS THE FLOOR' : 'HAVE THE FLOOR'].map(tileWords)
  const top = ballY + R * 1.15
  const cells = lines.map(({ cols }, i) => Math.min((W * 0.92) / cols, ((horizon - top) / (lines.length * 14)) * (i < lines.length - 1 ? 1.12 : 0.76)))
  const makeWall = (lit) => {
    const wall = document.createElement('canvas')
    wall.width = W
    wall.height = Math.ceil(horizon)
    const c = wall.getContext('2d')
    const size = Math.max(14, W / 60)
    if (!lit) {
      for (let y = 0; y < horizon; y += size)
        for (let x = 0; x < W; x += size) {
          c.fillStyle = `hsl(${262 + ((x * 7 + y * 3) % 30)} 55% ${11 + ((x * 13 + y * 29) % 7)}%)`
          c.fillRect(x + 1, y + 1, size - 2, size - 2)
        }
      return wall
    }
    let y = top
    lines.forEach(({ cols, on }, i) => {
      const cell = cells[i]
      const left = (W - cols * cell) / 2
      const last = i === lines.length - 1
      c.shadowBlur = cell * 1.6
      c.shadowColor = last ? '#ff2e88' : '#ffb400'
      c.fillStyle = last ? '#ffd9ea' : '#fff0a8'
      for (const [cx, cy] of on) c.fillRect(left + cx * cell, y + cy * cell, cell * 0.88, cell * 0.88)
      y += cell * 14
    })
    return wall
  }
  const [wall, words] = [makeWall(false), makeWall(true)]

  // Soft light spots, one little picture for each color.
  const spots = COLORS.map((color) => {
    const dot = document.createElement('canvas')
    dot.width = dot.height = 64
    const c = dot.getContext('2d')
    const glow = c.createRadialGradient(32, 32, 4, 32, 32, 32)
    glow.addColorStop(0, '#ffffff')
    glow.addColorStop(0.45, color)
    glow.addColorStop(1, `${color}00`)
    c.fillStyle = glow
    c.fillRect(0, 0, 64, 64)
    return dot
  })

  const drawFloor = (t, power) => {
    const rows = 7
    const cols = 14
    const point = (col, row) => {
      const z = 1 / (1 - (row / rows) * 0.72)
      return [W / 2 + (col - cols / 2) * (Math.max(W, H * 0.8) / cols) * 0.9 * z, horizon + ((z - 1) / 2.57) * (H - horizon) * 1.02]
    }
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++) {
        const wave = Math.sin(t / 260 - Math.hypot(col - cols / 2 + 0.5, row - 2) * 0.95)
        ctx.globalAlpha = 0.14 + power * (0.45 + 0.4 * wave)
        ctx.fillStyle = COLORS[(col * 2 + row * 3 + Math.floor(t / (BEAT * 2))) % COLORS.length]
        ctx.beginPath()
        for (const [dc, dr] of [[0.04, 0.05], [0.96, 0.05], [0.96, 0.95], [0.04, 0.95]]) ctx.lineTo(...point(col + dc, row + dr))
        ctx.fill()
      }
    ctx.globalAlpha = 1
  }

  const drawBall = (t, y) => {
    ctx.fillStyle = '#9a93b5'
    ctx.fillRect(W / 2 - 2, 0, 4, y - R)
    ctx.fillRect(W / 2 - R * 0.13, y - R * 1.09, R * 0.26, R * 0.14)
    ctx.fillStyle = '#191327'
    ctx.beginPath()
    ctx.arc(W / 2, y, R, 0, 7)
    ctx.fill()
    const bands = 15
    for (let b = 0; b < bands; b++) {
      const [a0, a1] = [b, b + 0.9].map((n) => -Math.PI / 2 + (n / bands) * Math.PI)
      const count = Math.max(5, Math.round(30 * Math.cos((a0 + a1) / 2)))
      for (let i = 0; i < count; i++) {
        const turn = ((i / count) * Math.PI * 2 + t / 1500) % (Math.PI * 2)
        const next = turn + (0.9 / count) * Math.PI * 2
        if (Math.cos(turn) < 0.02 || Math.cos(next) < 0.02) continue
        // Lit from the upper left, and every tile catches the light for a moment as it turns.
        const middle = (a0 + a1) / 2
        const light = -Math.sin(turn) * Math.cos(middle) * 0.45 - Math.sin(middle) * 0.5 + Math.cos(turn) * Math.cos(middle) * 0.55
        const glint = Math.sin(i * 12.9 + b * 78.2 + t / 170) > 0.93
        ctx.fillStyle = glint ? '#fff' : `hsl(${(i * 47 + b * 83) % 360} ${(i + b) % 3 ? 14 : 70}% ${Math.max(10, 26 + light * 58)}%)`
        ctx.beginPath()
        for (const [angle, lat] of [[turn, a0], [next, a0], [next, a1], [turn, a1]]) ctx.lineTo(W / 2 + Math.sin(angle) * Math.cos(lat) * R, y + Math.sin(lat) * R)
        ctx.fill()
      }
    }
  }

  const draw = (t) => {
    const power = Math.min(1, Math.max(0, (t - LIGHTS) / 200))
    ctx.fillStyle = stage
    ctx.fillRect(0, 0, W, H)
    ctx.drawImage(wall, 0, 0)
    drawFloor(t, power)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 64; i++) {
      // The spots fly round the room with the ball, wide in the middle and thin at the edges.
      const angle = i * 2.399 + t / 1500
      if (Math.cos(angle) < -0.1) continue
      const size = Math.max(W, H) * (0.018 + (i % 4) * 0.006)
      const x = W / 2 + Math.sin(angle) * W * 0.62
      const y = ((i * 0.755) % 1) * H
      ctx.globalAlpha = power * (y > horizon ? 0.3 : 0.55)
      ctx.drawImage(spots[i % spots.length], x - size, y - size * 0.7, size * 2 * (1 + Math.abs(Math.sin(angle)) * 0.6), size * 1.4)
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    if (t < NAME) {
      ctx.fillStyle = '#ffd166'
      ctx.textAlign = 'center'
      const size = Math.min(W / (tall ? 7.8 : 13), H / 8.5)
      ctx.font = `900 ${size}px Georgia, serif`
      const title = tall ? [day, 'MORNING', 'FEVER'] : [day, 'MORNING FEVER']
      title.forEach((line, i) => ctx.fillText(line, W / 2, top + size * (0.9 + i * 1.02)))
    } else {
      ctx.globalAlpha = Math.min(1, (t - NAME) / 160)
      ctx.drawImage(words, 0, 0)
      ctx.globalAlpha = 1
    }
    // Down on its chain with one small bounce.
    const fall = Math.min(1, t / LIGHTS)
    drawBall(t, ballY - (1 - fall) ** 2 * R * 3 + Math.sin(fall * Math.PI * 3) * (1 - fall) * R * 0.3)
  }

  later(playPowerUp, LIGHTS - 250)
  for (let at = LIGHTS; at < duration - 300; at += BEAT) later(playThump, at)
  later(() => playArpeggio([261.63, 392, 523.25, 392, 523.25, 659.25, 523.25, 783.99]), NAME)

  if (prefersReducedMotion()) {
    draw(LIGHTS + 400)
    later(() => draw(NAME + 600), NAME)
    return
  }
  const start = performance.now()
  const frame = () => {
    if (!canvas.isConnected) return
    draw(performance.now() - start)
    requestAnimationFrame(frame)
  }
  frame()
}
