// A medal ceremony. Coffee takes bronze, the mute button takes silver, and the winner beats
// them both. One canvas, drawn from the clock, so a dropped frame never puts it out of step.
import { flash } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playSample, playThump } from '../sound'

export const duration = 4800
export const assets = ['/sounds/olympic-fanfare.mp3']
export const stage = '#070a1e'

// The lone trumpet changes note at 2.23s and 2.73s of the recording and the whole orchestra comes
// in at 3.44s. Starting 1.35s in puts one place on each of those.
const FANFARE_START = 1.35
const [BRONZE, SILVER, GOLD] = [880, 1380, 2090]

const clamp = (n) => Math.max(0, Math.min(1, n))
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
const overshoot = (n) => 1 + 2.4 * (clamp(n) - 1) ** 3 + 1.4 * (clamp(n) - 1) ** 2
const noise = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const FONT = '"Arial Black", Inter, system-ui, sans-serif'
const METAL = {
  gold: ['#fff6c8', '#ffd24a', '#c98a12', '#7a4a05'],
  silver: ['#ffffff', '#d5dbe8', '#8d96ab', '#4c546a'],
  bronze: ['#ffe0c0', '#dd9355', '#9a5423', '#54290c'],
}

function layer(width, height, ratio, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * ratio)
  canvas.height = Math.ceil(height * ratio)
  const ctx = canvas.getContext('2d')
  ctx.scale(ratio, ratio)
  draw(ctx)
  return canvas
}

function label(c, text, x, y, size, room, color) {
  c.font = `900 ${size}px ${FONT}`
  const wide = c.measureText(text).width
  if (wide > room) c.font = `900 ${(size * room) / wide}px ${FONT}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(text, x, y)
}

function across(c, x0, x1, colors) {
  const g = c.createLinearGradient(x0, 0, x1, 0)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

function down(c, y0, y1, colors) {
  const g = c.createLinearGradient(0, y0, 0, y1)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

function star(c, x, y, r, inner = 0.42, points = 5) {
  c.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const a = (i / points) * Math.PI - Math.PI / 2
    const d = i % 2 ? r * inner : r
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  c.fill()
}

// Two tiers of people behind a rail, and a polished floor.
function drawHall(c, W, H, U, floor) {
  c.fillStyle = down(c, 0, floor, ['#0a0d2a', '#1c2160', '#3a2a78'])
  c.fillRect(0, 0, W, floor)
  const size = U * 0.017
  for (let row = 0; row < 15; row++) {
    const y = floor - U * 0.13 - (14 - row) * size * 2.3 - (row < 7 ? U * 0.075 : 0)
    for (let x = noise(row) * size * -2; x < W + size; x += size * 2.3) {
      const light = 22 + row * 2.4 + noise(x, row) * 24
      const px = x + noise(x, row + 5) * size
      c.fillStyle = `rgb(${light * 1.1},${light},${light * 2.1})`
      c.beginPath()
      c.arc(px, y, size * 0.72, 0, 7)
      c.fill()
      c.fillRect(px - size, y + size * 0.6, size * 2, size * 1.9)
      if (noise(x, row + 11) < 0.045) {
        c.fillStyle = '#e8f1ff'
        c.fillRect(px - size * 0.2, y - size * 0.9, size * 0.42, size * 0.62)
      }
    }
  }
  for (const [y, h] of [[floor - U * 0.13 - size * 18, U * 0.055], [floor - U * 0.115, U * 0.115]]) {
    c.fillStyle = down(c, y, y + h, ['#5a63d8', '#232a80'])
    c.fillRect(0, y, W, h)
    c.fillStyle = '#ffd766'
    c.fillRect(0, y, W, U * 0.004)
  }
  c.fillStyle = down(c, floor, H, ['#4a3f9e', '#11143a'])
  c.fillRect(0, floor, W, H - floor)
}

function drawMedal(c, r, metal, figure) {
  const [light, main, dark, deep] = METAL[metal]
  const disc = (radius, fill) => {
    c.fillStyle = fill
    c.beginPath()
    c.arc(0, 0, radius, 0, 7)
    c.fill()
  }
  const brushed = (turn) => {
    const g = c.createConicGradient(turn, 0, 0)
    const stops = [main, light, main, dark, main, light, main, dark, main]
    stops.forEach((color, i) => g.addColorStop(i / 8, color))
    return g
  }
  disc(r, deep)
  disc(r * 0.985, brushed(0.4))
  disc(r * 0.87, deep)
  disc(r * 0.855, brushed(2))
  const dome = c.createRadialGradient(-r * 0.3, -r * 0.35, 0, 0, 0, r * 0.86)
  dome.addColorStop(0, `${light}cc`)
  dome.addColorStop(0.5, `${main}77`)
  dome.addColorStop(1, `${dark}cc`)
  disc(r * 0.84, dome)
  // Struck, not printed: every shape once in shadow and once in light.
  for (const [dx, color] of [[0.012, deep], [-0.008, light], [0, dark]]) {
    c.save()
    c.translate(dx * r, dx * r)
    c.fillStyle = color
    for (const side of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const a = Math.PI / 2 + side * (0.32 + i * 0.27)
        for (const lean of [-0.5, 0.5]) {
          c.save()
          c.translate(Math.cos(a) * r * (0.66 + lean * 0.12), Math.sin(a) * r * (0.66 + lean * 0.12))
          c.rotate(a + side * (Math.PI / 2) - side * lean * 0.9)
          c.beginPath()
          c.ellipse(0, 0, r * 0.1, r * 0.034, 0, 0, 7)
          c.fill()
          c.restore()
        }
      }
    star(c, 0, -r * 0.62, r * 0.11)
    label(c, figure, 0, r * 0.05, r * 0.92, r, color)
    c.restore()
  }
  for (let i = 0; i < 60; i++) {
    c.fillStyle = i % 2 ? `${deep}66` : `${light}88`
    c.beginPath()
    c.arc(Math.cos((i / 30) * Math.PI) * r * 0.925, Math.sin((i / 30) * Math.PI) * r * 0.925, r * 0.018, 0, 7)
    c.fill()
  }
}

// A band of woven ribbon from one point to another.
function drawRibbon(c, x0, y0, x1, y1, width, shade) {
  const long = Math.hypot(x1 - x0, y1 - y0)
  c.save()
  c.translate(x0, y0)
  c.rotate(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2)
  const stripes = ['#b3122c', '#b3122c', '#fff4dc', '#1c2f86', '#1c2f86', '#1c2f86', '#fff4dc', '#b3122c', '#b3122c']
  stripes.forEach((color, i) => {
    c.fillStyle = color
    c.fillRect(-width / 2 + (i * width) / 9, 0, width / 8.5, long)
  })
  c.fillStyle = '#00000020'
  for (let y = 0; y < long; y += width * 0.05) c.fillRect(-width / 2, y, width, width * 0.02)
  c.fillStyle = across(c, -width / 2, width / 2, shade)
  c.fillRect(-width / 2, 0, width, long)
  c.restore()
}

// Third place, still warm. Both runners-up are drawn in a box one unit wide, feet at 0,0.
function drawMug(c) {
  c.lineWidth = 0.09
  c.strokeStyle = '#c3c7d6'
  c.beginPath()
  c.ellipse(0.4, -0.4, 0.15, 0.2, 0, -1.7, 1.7)
  c.stroke()
  c.fillStyle = across(c, -0.38, 0.38, ['#aeb3c6', '#ffffff', '#f3f4fa', '#8f95ac'])
  c.beginPath()
  c.moveTo(-0.38, -0.78)
  c.lineTo(-0.34, -0.06)
  c.quadraticCurveTo(0, 0.05, 0.34, -0.06)
  c.lineTo(0.38, -0.78)
  c.fill()
  for (const [rx, ry, color] of [[0.38, 0.1, '#e9ebf4'], [0.34, 0.08, '#3a1c0c'], [0.25, 0.05, '#6e3c1c']]) {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(0, -0.78, rx, ry, 0, 0, 7)
    c.fill()
  }
}

function drawMuteButton(c) {
  c.fillStyle = across(c, -0.24, 0.24, ['#3a4060', '#aab2cc', '#3a4060'])
  c.beginPath()
  c.roundRect(-0.22, -0.09, 0.44, 0.1, 0.04)
  c.fill()
  const g = c.createRadialGradient(-0.14, -0.68, 0, 0, -0.5, 0.45)
  ;[['#ff9a92', 0], ['#f2333f', 0.35], ['#a50d1e', 1]].forEach(([color, stop]) => g.addColorStop(stop, color))
  for (const [r, fill] of [[0.46, '#e6e9f4'], [0.435, '#6f0713'], [0.42, g]]) {
    c.fillStyle = fill
    c.beginPath()
    c.arc(0, -0.5, r, 0, 7)
    c.fill()
  }
  c.save()
  c.translate(0, -0.55)
  c.scale(0.95, 0.95)
  c.fillStyle = c.strokeStyle = '#fff'
  c.lineCap = 'round'
  c.lineWidth = 0.045
  c.beginPath()
  c.roundRect(-0.075, -0.25, 0.15, 0.29, 0.075)
  c.fill()
  c.stroke(new Path2D('M-.14-.07A.14 .14 0 0 0 .14-.07M0 .08V.17M-.08 .17H.08'))
  c.lineWidth = 0.1
  c.strokeStyle = '#c51526'
  c.stroke(new Path2D('M-.2-.24 .2 .17'))
  c.lineWidth = 0.05
  c.strokeStyle = '#fff'
  c.stroke(new Path2D('M-.2-.24 .2 .17'))
  c.restore()
}

function drawBanner(c, w, h, cloth, emblem) {
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(w, 0)
  c.lineTo(w, h)
  c.lineTo(w / 2, h - w * 0.2)
  c.lineTo(0, h)
  c.clip()
  c.fillStyle = cloth
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#ffd766'
  c.lineWidth = w * 0.025
  c.strokeRect(w * 0.06, w * 0.06, w * 0.88, h * 2)
  c.fillStyle = '#ffd766'
  if (emblem === 'star') star(c, w / 2, w * 0.36, w * 0.2)
  else for (const x of [0.32, 0.5, 0.68]) star(c, w * x, w * 0.25, w * 0.07)
}

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const calm = prefersReducedMotion()
  const W = window.innerWidth
  const H = window.innerHeight
  const U = Math.min(W > H ? H * 0.86 : H, W * 1.35)
  const ratio = Math.min(window.devicePixelRatio || 1, 2, 2000 / Math.max(W, H))

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(W * ratio)
  canvas.height = Math.round(H * ratio)
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:39'
  const ctx = canvas.getContext('2d')
  canvas.animate([{ opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, canvas, duration)

  const floor = H - U * 0.055 - (H - U) * 0.3
  const step = Math.min(W * 0.31, U * 0.4)
  const board = { w: Math.min(W * 0.94, U * 1.35), h: U * 0.2, y: U * 0.03 + (H - U) * 0.22 }
  const places = [
    { at: SILVER, x: W / 2 - step, h: U * 0.155, metal: 'silver', figure: '2', text: 'THE MUTE BUTTON', cloth: '#1f3fae', art: drawMuteButton },
    { at: BRONZE, x: W / 2 + step, h: U * 0.115, metal: 'bronze', figure: '3', text: 'COFFEE', cloth: '#0d7a5c', art: drawMug },
    { at: GOLD, x: W / 2, h: U * 0.205, metal: 'gold', figure: '1', text: '', cloth: '#a3122e' },
  ]
  const rows = [
    [0, 'TODAY’S FINAL', '60-SECOND UPDATE', '#ffffff'],
    [BRONZE, 'BRONZE', 'COFFEE', '#ffa566'],
    [SILVER, 'SILVER', 'THE MUTE BUTTON', '#e3e9f7'],
    [GOLD, '★  GOLD  ★', name, '#ffd84d'],
  ]

  // A little out of focus, so the crowd stays behind the ceremony.
  const sharp = layer(W, H, 1, (c) => drawHall(c, W, H, U, floor))
  const hall = layer(W, H, 1, (c) => {
    c.drawImage(sharp, 0, 0)
    c.filter = `blur(${U / 400}px)`
    c.drawImage(sharp, 0, 0)
  })
  const size = step * 0.7
  const bannerW = step * 0.8
  const bannerH = floor - board.y - board.h
  places.forEach((p) => {
    p.banner = layer(bannerW, bannerH, ratio, (c) => drawBanner(c, bannerW, bannerH, p.cloth, p.art ? 'stars' : 'star'))
    if (!p.art) return
    p.body = layer(size * 1.2, size * 1.1, ratio, (c) => {
      c.translate(size * 0.6, size)
      c.scale(size, size)
      p.art(c)
      for (const side of [-1, 1]) drawRibbon(c, side * 0.34, -0.5, side * 0.03, -0.2, 0.06, ['#0004', '#0000', '#0003'])
      c.translate(0, -0.13)
      drawMedal(c, 0.14, p.metal, p.figure)
    })
  })
  const R = Math.min(U * 0.175, W * 0.19)
  const medal = layer(R * 2, R * 2, ratio * 1.2, (c) => {
    c.translate(R, R)
    drawMedal(c, R, 'gold', '1')
  })
  const hang = board.y + board.h * 0.5
  const drop = floor - U * 0.205 - R * 1.16 - hang
  const ribbon = layer(R * 2, drop, ratio, (c) => {
    drawRibbon(c, R * 0.42, 0, R * 0.96, drop - R * 1.12, R * 0.4, ['#0006', '#fff2', '#0004'])
    drawRibbon(c, R * 1.58, 0, R * 1.04, drop - R * 1.12, R * 0.4, ['#fff0', '#fff4', '#0003'])
  })

  // Cloth in the air: the banner goes up in strips, each a little out of step with the last.
  const drawBannerUp = (p, t) => {
    const up = calm ? smooth((t - p.at + 250) / 250) : smooth((t - p.at + 420) / 620)
    if (up <= 0) return
    const top = board.y + board.h + U * 0.02 + (p.art ? U * 0.06 : 0)
    const y = calm ? top : top + (1 - up) * (floor - top)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, W, floor)
    ctx.clip()
    ctx.globalAlpha = calm ? up : 1
    const strips = 26
    const h = bannerH / strips
    for (let i = 0; i < strips; i++) {
      const wave = calm ? 0 : Math.sin(t / 210 - i * 0.42 + p.x) * U * 0.008 * (0.3 + i / strips)
      ctx.drawImage(p.banner, 0, i * h * ratio, bannerW * ratio, h * ratio, p.x - bannerW / 2 + wave, y + i * h, bannerW, h + 1)
      ctx.fillStyle = `rgba(0,0,20,${0.16 + Math.sin(t / 210 - i * 0.42 + p.x + 1) * 0.14})`
      ctx.fillRect(p.x - bannerW / 2 + wave, y + i * h, bannerW, h)
    }
    ctx.fillStyle = '#e9c65a'
    ctx.fillRect(p.x - bannerW * 0.56, y - U * 0.006, bannerW * 1.12, U * 0.012)
    ctx.restore()
  }

  const drawStep = (p, t) => {
    const [light, main, dark, deep] = METAL[p.metal]
    const y = floor - p.h
    ctx.fillStyle = across(ctx, p.x - step / 2, p.x + step / 2, [dark, main, light, main, dark])
    ctx.fillRect(p.x - step / 2, y, step, p.h)
    ctx.fillStyle = down(ctx, y, floor, ['#ffffff22', '#00000055'])
    ctx.fillRect(p.x - step / 2, y, step, p.h)
    ctx.fillStyle = across(ctx, p.x - step / 2, p.x + step / 2, [main, '#ffffff', light, main])
    ctx.fillRect(p.x - step * 0.515, y - U * 0.012, step * 1.03, U * 0.024)
    label(ctx, p.figure, p.x, y + p.h * (p.text ? 0.42 : 0.55), p.h * 0.62, step, deep)
    if (p.text && t >= p.at) label(ctx, p.text, p.x, y + p.h * 0.85, U * 0.035, step * 0.9, deep)
  }

  const drawRunnerUp = (p, t) => {
    const land = clamp((t - p.at + 170) / 170)
    if (land <= 0) return
    const squash = calm ? 0 : Math.exp(-Math.max(0, t - p.at) / 130) * Math.sin(Math.max(0, t - p.at) / 38) * 0.16
    // They applaud the winner the only way they can.
    const hop = calm || t < GOLD + 250 ? 0 : Math.abs(Math.sin((t - GOLD) / 150 + p.x)) * U * 0.022
    ctx.save()
    ctx.globalAlpha = calm ? land : 1
    ctx.translate(p.x, floor - p.h - U * 0.01 - hop - (calm ? 0 : (1 - land ** 2) * H * 0.8))
    ctx.scale(1 + squash, 1 - squash)
    ctx.drawImage(p.body, -size * 0.6, -size, size * 1.2, size * 1.1)
    if (p.metal === 'bronze' && t > p.at) {
      ctx.lineCap = 'round'
      ctx.lineWidth = size * 0.05
      for (const i of [-1, 0, 1]) {
        ctx.strokeStyle = `rgba(255,255,255,${0.22 + 0.1 * Math.sin(t / 300 + i)})`
        ctx.beginPath()
        for (let k = 0; k <= 8; k++)
          ctx.lineTo(size * (i * 0.17 + Math.sin(k * 0.8 + i - (calm ? 0 : t / 190)) * 0.035), size * (-0.87 - k * 0.035))
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  const drawMedalDown = (t) => {
    const age = t - GOLD
    if (age < 0) return
    const fall = calm ? 1 : overshoot(age / 420)
    const swing = calm ? 0.05 : Math.sin(age / 270) * 0.23 * Math.exp(-age / 2300)
    ctx.save()
    ctx.globalAlpha = calm ? clamp(age / 250) : 1
    ctx.translate(W / 2, hang - (1 - fall) * (drop + R))
    ctx.rotate(swing)
    ctx.drawImage(ribbon, -R, 0, R * 2, drop)
    ctx.lineWidth = R * 0.07
    for (const [dy, color] of [[0.02, '#6b4205'], [0, '#ffd758']]) {
      ctx.strokeStyle = color
      ctx.beginPath()
      ctx.ellipse(0, drop - R * (1.08 - dy), R * 0.2, R * 0.14, 0, 0, 7)
      ctx.stroke()
    }
    ctx.drawImage(medal, -R, drop - R, R * 2, R * 2)
    // The light stays where it is while the medal turns under it, which is what makes it metal.
    ctx.beginPath()
    ctx.arc(0, drop, R * 0.98, 0, 7)
    ctx.clip()
    ctx.globalCompositeOperation = 'overlay'
    const slide = calm ? -0.2 : swing * 6 + Math.sin(age / 700) * 0.3
    const shine = ctx.createLinearGradient(R * (slide - 0.9), drop - R, R * (slide + 0.9), drop + R * 0.6)
    ;[[0, '#0002'], [0.4, '#fff0'], [0.5, '#fffd'], [0.56, '#fff3'], [0.6, '#fff8'], [0.68, '#fff0'], [1, '#0004']].forEach(([stop, color]) =>
      shine.addColorStop(stop, color),
    )
    ctx.fillStyle = shine
    ctx.fillRect(-R, drop - R, R * 2, R * 2)
    ctx.restore()

    ctx.fillStyle = '#fffdf0'
    for (const [i, x, y] of [[0, -0.62, -0.6], [1, 0.72, -0.25], [2, 0.3, 0.78]]) {
      const on = calm ? 0.6 : Math.max(0, Math.sin(age / 240 - i * 2.1)) ** 4
      star(ctx, W / 2 - Math.sin(swing) * drop + x * R, hang + drop * Math.cos(swing) + y * R, R * 0.34 * on, 0.12, 4)
    }
  }

  const drawBoard = (t) => {
    const { w, h, y } = board
    const x = W / 2 - w / 2
    const now = rows.findLast(([at]) => t >= at)
    const [at, small, big, color] = now
    ctx.fillStyle = '#2b3052'
    ctx.beginPath()
    ctx.roundRect(x - U * 0.014, y - U * 0.014, w + U * 0.028, h + U * 0.028, U * 0.022)
    ctx.fill()
    ctx.fillStyle = '#05060f'
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, U * 0.012)
    ctx.fill()
    // Each result rolls up into place, the way old boards change.
    const roll = calm ? 0 : (1 - clamp((t - at) / 160)) ** 2 * h * 0.8
    ctx.save()
    ctx.clip()
    label(ctx, small, W / 2, y + h * 0.2 + roll, h * 0.21, w * 0.9, '#9fb0ff')
    if (big.length > 15 && big.includes(' ')) {
      // A long name goes on two lines, split at the space nearest the middle.
      const spaces = [...big.matchAll(/ /g)].map((m) => m.index)
      const cut = spaces.sort((a, b) => Math.abs(a - big.length / 2) - Math.abs(b - big.length / 2))[0]
      label(ctx, big.slice(0, cut), W / 2, y + h * 0.49 + roll, h * 0.32, w * 0.93, color)
      label(ctx, big.slice(cut + 1), W / 2, y + h * 0.8 + roll, h * 0.32, w * 0.93, color)
    } else label(ctx, big, W / 2, y + h * 0.62 + roll, h * 0.52, w * 0.93, color)
    ctx.fillStyle = '#05060f88'
    for (let i = 0; i < h; i += U * 0.008) ctx.fillRect(x, y + i, w, U * 0.002)
    ctx.restore()
  }

  const drawBeams = (t) => {
    ctx.globalCompositeOperation = 'lighter'
    const lit = smooth((t - GOLD + 100) / 250)
    const beam = (x, tx, spread, color) => {
      ctx.fillStyle = down(ctx, 0, floor, [color, `${color.slice(0, 7)}08`])
      ctx.beginPath()
      ctx.moveTo(x - U * 0.02, -10)
      ctx.lineTo(x + U * 0.02, -10)
      ctx.lineTo(tx + spread, floor)
      ctx.lineTo(tx - spread, floor)
      ctx.fill()
    }
    // The spotlights search the hall until there is somebody to point at.
    for (const [i, x] of [0.08, 0.3, 0.7, 0.92].entries()) {
      const wander = calm ? 0 : Math.sin(t / 420 + i * 1.9) * W * 0.24
      beam(W * x, W * x + (W * (0.5 - x) - wander) * lit + wander, U * 0.13, i % 2 ? '#6f8bff50' : '#ffdf9a50')
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  const papers = Array.from({ length: 130 }, (_, i) => i)
  const drawPaper = (t) => {
    const age = (t - GOLD) / 1000
    if (age < 0) return
    papers.forEach((i) => {
      const s = U * (0.007 + noise(i, 3) * 0.013)
      const y = -H * 0.15 - noise(i, 2) * H * 0.9 + age * H * (0.42 + noise(i, 4) * 0.35)
      const settled = calm ? noise(i, 6) * H : y
      ctx.save()
      ctx.translate(noise(i, 1) * W + (calm ? 0 : Math.sin(age * 3 + i) * s * 3), settled)
      ctx.rotate(i + age * 2)
      ctx.scale(1, calm ? 0.7 : Math.cos(age * 7 + i))
      ctx.fillStyle = ['#ffd84d', '#fff1b8', '#f5a70f', '#ff5a6e', '#7f9bff'][i % 5]
      ctx.fillRect(-s, -s * 0.6, s * 2, s * 1.2)
      ctx.restore()
    })
  }

  const draw = (t) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.drawImage(hall, 0, 0, W, H)
    places.forEach((p) => drawBannerUp(p, t))
    drawBeams(t)
    places.forEach((p) => drawStep(p, t))
    places.slice(0, 2).forEach((p) => drawRunnerUp(p, t))
    // The podium again, upside down and faint, in the polish of the floor.
    const deep = Math.min(H - floor, U * 0.12)
    ctx.save()
    ctx.globalAlpha = 0.22
    ctx.translate(0, floor * 2)
    ctx.scale(1, -1)
    ctx.drawImage(canvas, 0, (floor - deep) * ratio, W * ratio, deep * ratio, 0, floor - deep, W, deep)
    ctx.restore()
    drawMedalDown(t)
    drawPaper(t)
    drawBoard(t)
  }

  playSample(assets[0], { start: FANFARE_START, maxDuration: duration })
  later(playThump, BRONZE)
  later(playThump, SILVER)
  later(() => flash(container, { color: '#ffe9a8', duration: 260 }), GOLD)

  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    draw(Math.max(0, now - began))
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
