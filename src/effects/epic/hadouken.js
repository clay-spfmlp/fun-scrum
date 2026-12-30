// A 90s arcade fight on a harbor at sunset: the winner against the 9 AM meeting.
import { flash } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playCountdownBlip, playPowerUp, playRiser, playRumble, playSample, playThump, playWhoosh } from '../sound'

export const duration = 6000
export const assets = ['/images/hadouken-poses.webp', '/sounds/hadouken.mp3', '/sounds/crowd-roar.mp3']
export const stage = '#f7a072'

// The story, in ms.
const FIGHT = 750
const CHARGE = 1100
const FIRE = 1750
const HIT = 2400
const STAMP = 2600
const LAUNCH = 3200
const KO = 3350
const WINS = 4200

// The poses are frames of ryu-haduken.gif, side by side. The clip cuts its fireball off at the
// edge of the picture, so only the poses without one are here and the fireball is drawn below.
const POSE = { width: 480, height: 500, feet: 486, middle: 190 }
const IDLE = [0, 1, 2, 1]
const INK = '#2b1233'
const FONT = '"Arial Black", Impact, system-ui, sans-serif'

const clamp = (n) => Math.max(0, Math.min(1, n))
const span = (t, from, to) => clamp((t - from) / (to - from))
const mix = (a, b, p) => a + (b - a) * p

function offscreen(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  return [canvas, canvas.getContext('2d')]
}

function shape(ctx, points, fill, outline = 0) {
  ctx.beginPath()
  points.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  if (outline) {
    ctx.lineWidth = outline * 2
    ctx.lineJoin = 'round'
    ctx.strokeStyle = INK
    ctx.stroke()
  }
  ctx.fillStyle = fill
  ctx.fill()
}

function box(ctx, x, y, width, height, fill) {
  ctx.fillStyle = fill
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
}

function disc(ctx, x, y, radius, fill) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, 7)
  ctx.fill()
}

// Lettering with an outline and hard pixel edges, drawn once and then moved around as a picture.
// Measured rather than guessed, because this font is much wider than most.
function lettering(text, size, colors, { detail = 1, slant = 0, border = 3, room = Infinity } = {}) {
  const edge = border * detail
  let px = size * detail
  const [, ruler] = offscreen(1, 1)
  ruler.font = `900 ${px}px ${FONT}`
  const full = ruler.measureText(text).width + px * slant
  px *= Math.min(1, (room * detail - edge * 4) / full)
  ruler.font = `900 ${px}px ${FONT}`
  const wide = ruler.measureText(text).width
  const [canvas, ctx] = offscreen(wide + px * slant + edge * 4, px * 1.25 + edge * 2)
  ctx.font = ruler.font
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.setTransform(1, 0, -slant, 1, edge * 2 + px * slant, canvas.height / 2)
  ctx.lineWidth = edge * 2
  ctx.strokeStyle = INK
  ctx.strokeText(text, 0, 0)
  const paint = ctx.createLinearGradient(0, -px * 0.4, 0, px * 0.4)
  colors.forEach((color, i) => {
    paint.addColorStop(i / colors.length, color)
    paint.addColorStop((i + 1) / colors.length, color)
  })
  ctx.fillStyle = paint
  ctx.fillText(text, 0, 0)
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 110 ? 255 : 0
  ctx.putImageData(image, 0, 0)
  return { canvas, width: canvas.width / detail, height: canvas.height / detail }
}

function drawHarbor(width, height, feet) {
  const [canvas, ctx] = offscreen(width, height)
  const horizon = feet - 58
  const sky = ['#2f8fc4', '#4fa9cf', '#7cc0d0', '#aed0c6', '#e6d3ae', '#ffcd8a', '#ffb56f', '#ff9a68']
  const band = Math.ceil(horizon / sky.length)
  sky.forEach((color, i) => {
    box(ctx, 0, i * band, width, band + 1, color)
    // A checkerboard edge, the way old hardware faked a gradient.
    if (i) for (let y = 0; y < 4; y++) for (let x = (y % 2) * 2; x < width; x += y < 2 ? 4 : 6) box(ctx, x, i * band - 1 - y, 2, 1, color)
  })

  const sunX = width * 0.5
  disc(ctx, sunX, horizon - 14, 50, '#ffd98f')
  disc(ctx, sunX, horizon - 14, 42, '#fff0b8')
  const cloud = (x, y, size) => {
    const puffs = [[0, 0, 9], [11, -5, 12], [25, -2, 10], [36, 1, 7]]
    puffs.forEach(([dx, dy, r]) => disc(ctx, x + dx * size, y + dy * size + 2, r * size, '#f49b8f'))
    puffs.forEach(([dx, dy, r]) => disc(ctx, x + dx * size, y + dy * size - 1, r * size, '#fff1dc'))
    box(ctx, x - 12 * size, y + 5 * size, 60 * size, 2, '#ffd0b5')
  }
  cloud(width * 0.1, horizon * 0.42, 1.1)
  cloud(width * 0.74, horizon * 0.36, 1.4)
  cloud(width * 0.42, horizon * 0.6, 0.7)

  const hills = (base, tall, step, color) => {
    const points = [[0, horizon]]
    for (let x = 0; x <= width + step; x += step) points.push([x, horizon - base - tall * Math.abs(Math.sin(x * 0.021 + tall))])
    shape(ctx, [...points, [width + step, horizon]], color)
  }
  hills(10, 26, 9, '#c77d95')
  hills(3, 16, 7, '#8d5f8c')

  // The office district, across the water.
  for (let i = 0; i < 13; i++) {
    const x = width * 0.6 + i * 11
    const tall = 14 + ((i * 37) % 31)
    box(ctx, x, horizon - tall, 10, tall, i % 2 ? '#6b4b80' : '#7d5788')
    for (let y = 4; y < tall - 3; y += 5) box(ctx, x + 2 + ((i + y) % 3) * 2, horizon - tall + y, 2, 2, '#ffe08a')
  }

  box(ctx, 0, horizon, width, 40, '#2aa0a8')
  for (let i = 0; i < 90; i++) {
    const y = horizon + 1 + ((i * 7) % 36)
    box(ctx, (i * 53) % width, y, 5 + (i % 9), 1, i % 3 ? '#58c4bd' : '#1d8496')
  }
  for (let y = 1; y < 36; y += 3) box(ctx, sunX - 30 + ((y * 5) % 9), horizon + y, 56 - y * 0.7, 1, '#fff0b8')

  const boat = (x, y, color) => {
    shape(ctx, [[x - 20, y], [x + 22, y], [x + 14, y + 9], [x - 14, y + 9]], '#7a3b2e', 1)
    box(ctx, x - 18, y + 2, 36, 2, '#f6e3c0')
    box(ctx, x, y - 44, 2, 44, INK)
    shape(ctx, [[x + 3, y - 42], [x + 22, y - 5], [x + 3, y - 5]], color, 1)
    shape(ctx, [[x - 2, y - 36], [x - 2, y - 5], [x - 17, y - 5]], '#fff4dc', 1)
  }
  boat(width * 0.2, horizon + 8, '#e4483b')
  boat(width * 0.86, horizon + 12, '#ffb703')

  // The dock: planks that fan out towards the viewer.
  const top = feet - 24
  box(ctx, 0, top, width, height - top, '#c9824d')
  for (let y = top + 5, gap = 6; y < height; y += gap, gap *= 1.35) {
    box(ctx, 0, y, width, 1, '#8c4f35')
    box(ctx, 0, y + 1, width, 1, '#e09c61')
  }
  for (let i = -30; i <= 30; i++) {
    const x = width / 2 + i * 26
    shape(ctx, [[x, top], [x + 1, top], [width / 2 + i * 60 + 2, height], [width / 2 + i * 60, height]], '#a5643f')
  }
  box(ctx, 0, top - 3, width, 5, '#f0b071')
  box(ctx, 0, top + 2, width, 2, '#6f3b30')
  for (let x = 16; x < width; x += 58) {
    box(ctx, x - 1, top - 17, 9, 18, INK)
    box(ctx, x, top - 16, 7, 16, '#9b5a3b')
    box(ctx, x, top - 16, 2, 16, '#d08a55')
    box(ctx, x - 2, top - 19, 11, 4, '#f6e3c0')
    ctx.strokeStyle = '#f6e3c0'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x + 8, top - 12)
    ctx.quadraticCurveTo(x + 32, top - 1, x + 57, top - 12)
    ctx.stroke()
  }

  const crate = (x, y, label) => {
    box(ctx, x - 1, y - 1, 48, 28, INK)
    box(ctx, x, y, 46, 26, '#b8743f')
    box(ctx, x, y, 46, 4, '#e6a865')
    box(ctx, x, y + 22, 46, 4, '#8c4f35')
    box(ctx, x, y, 4, 26, '#d8955a')
    box(ctx, x + 42, y, 4, 26, '#8c4f35')
    ctx.fillStyle = INK
    ctx.font = `900 8px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText(label, x + 23, y + 16, 36)
  }
  crate(3, top - 22, 'BACKLOG')
  crate(1, top - 49, 'TICKETS')
  crate(width - 49, top - 22, 'EMAILS')

  // Paper lanterns on a line across the top.
  const sag = (x) => height * 0.2 + 16 * Math.sin((x / width) * Math.PI * 3) ** 2
  for (let x = 0; x < width; x += 2) box(ctx, x, sag(x), 2, 1, '#5a2a4d')
  for (let x = 20, i = 0; x < width; x += 44, i++) {
    const y = sag(x) + 8
    ctx.fillStyle = INK
    ctx.beginPath()
    ctx.ellipse(x, y, 8, 9, 0, 0, 7)
    ctx.fill()
    ctx.fillStyle = ['#e4483b', '#ffb703', '#f277a6'][i % 3]
    ctx.beginPath()
    ctx.ellipse(x, y, 7, 8, 0, 0, 7)
    ctx.fill()
    box(ctx, x - 3, y - 5, 2, 9, '#fff1c9')
    box(ctx, x - 3, y - 10, 6, 2, INK)
    box(ctx, x - 3, y + 8, 6, 2, INK)
  }
  return canvas
}

// The 9 AM meeting: a wall calendar in boxing gloves, standing on (75, 140).
function drawMeeting(hurt) {
  const [canvas, ctx] = offscreen(150, 150)
  const limb = (points, color, thick) => {
    for (const [stroke, width] of [[INK, thick + 4], [color, thick]]) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = width
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.beginPath()
      points.forEach(([x, y]) => ctx.lineTo(x, y))
      ctx.stroke()
    }
  }
  const glove = (x, y) => {
    disc(ctx, x, y, 14, INK)
    disc(ctx, x, y, 12, '#b3202f')
    disc(ctx, x - 1, y - 1, 10.5, '#ea3b42')
    disc(ctx, x - 5, y - 5, 3, '#ff9c94')
    disc(ctx, x + 1, y + 10, 5.5, INK)
    disc(ctx, x + 1, y + 9, 4.5, '#ea3b42')
    box(ctx, x + 9, y - 6, 6, 13, '#fff4dc')
  }
  const shoe = (x) => shape(ctx, [[x - 17, 139], [x - 14, 131], [x - 4, 129], [x + 6, 129], [x + 7, 139]], '#46518f', 2)

  limb([[103, 74], [124, 82], [hurt ? 134 : 116, hurt ? 46 : 62]], '#8f98c9', 9)
  limb([[62, 104], [54, 118], [56, 132]], '#5a67b0', 11)
  limb([[90, 104], [101, 117], [98, 132]], '#46518f', 11)
  shoe(56)
  shoe(99)
  if (hurt) glove(133, 40)

  // Pages stacked behind, then the front page with its red header.
  shape(ctx, [[43, 26], [113, 22], [115, 104], [46, 108]], '#cdb99a', 2)
  shape(ctx, [[40, 22], [110, 22], [110, 106], [40, 106]], '#fff8e8', 2)
  box(ctx, 104, 40, 6, 66, '#e3d2b4')
  box(ctx, 40, 102, 70, 4, '#e3d2b4')
  box(ctx, 40, 22, 70, 18, '#e4483b')
  box(ctx, 40, 22, 70, 3, '#ff8a70')
  box(ctx, 40, 38, 70, 2, '#a3232f')
  for (const x of [52, 74, 96]) {
    box(ctx, x - 1, 15, 6, 13, INK)
    box(ctx, x, 16, 4, 11, '#d9dff0')
  }
  ctx.fillStyle = '#fff'
  ctx.font = `900 11px ${FONT}`
  ctx.textAlign = 'center'
  ctx.fillText('9:00 AM', 75, 37)
  // Every day of the week is booked.
  const booked = ['#7cc4e8', '#ffcf5c', '#f59ab5', '#9ad49a']
  for (let row = 0; row < 2; row++)
    for (let col = 0; col < 6; col++) box(ctx, 44 + col * 10, 83 + row * 9, 8, 7, booked[(row * 3 + col) % 4])

  if (hurt) {
    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    for (const x of [58, 86])
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(x - 6 * side, 47)
        ctx.lineTo(x + 6 * side, 59)
        ctx.stroke()
      }
    disc(ctx, 72, 71, 8, INK)
    disc(ctx, 72, 73, 5, '#e4483b')
  } else {
    for (const x of [58, 86]) {
      disc(ctx, x, 55, 8, INK)
      disc(ctx, x, 55, 6.5, '#fff')
      box(ctx, x - 5, 53, 5, 6, INK)
    }
    shape(ctx, [[47, 42], [67, 51], [66, 56], [46, 47]], INK)
    shape(ctx, [[98, 42], [77, 51], [78, 56], [99, 47]], INK)
    box(ctx, 58, 67, 29, 11, INK)
    for (let i = 0; i < 5; i++) for (const y of [69, 73]) box(ctx, 60 + i * 5, y, 4, 3, '#fff')
  }

  if (hurt) {
    limb([[42, 72], [24, 62], [16, 44]], '#aab3de', 9)
    glove(17, 38)
  } else {
    limb([[42, 74], [24, 88], [20, 68]], '#aab3de', 9)
    glove(21, 62)
    glove(114, 60)
  }
  return canvas
}

// What he throws: a small sun with flames streaming behind it, and a tick in the middle,
// because nothing hits a meeting harder than being done already.
function drawBlast(ctx, x, y, size, t) {
  const tick = Math.floor(t / 50)
  const layers = [['#e4483b', 1.25, 3.4], ['#ff8c2b', 1.08, 2.7], ['#ffd23f', 0.92, 2]]
  layers.forEach(([color, radius, tail], layer) => {
    for (let i = -3; i <= 3; i++) {
      const edge = Math.sqrt(1 - (i / 3.6) ** 2)
      const long = size * tail * edge * (0.7 + 0.3 * Math.sin(i * 2.4 + tick * 1.7 + layer))
      const row = y + (i / 3.6) * size * radius
      shape(ctx, [[x, row - size * 0.22], [x - long, row + size * 0.06 * Math.sin(tick + i)], [x, row + size * 0.22]], color)
    }
    disc(ctx, x, y, size * radius, color)
  })
  disc(ctx, x + size * 0.08, y, size * 0.74, '#fff8d6')
  ctx.strokeStyle = '#1f9d63'
  ctx.lineWidth = size * 0.24
  ctx.lineCap = ctx.lineJoin = 'miter'
  ctx.beginPath()
  ctx.moveTo(x - size * 0.34, y)
  ctx.lineTo(x - size * 0.04, y + size * 0.32)
  ctx.lineTo(x + size * 0.46, y - size * 0.34)
  ctx.stroke()
}

function star(ctx, x, y, points, outer, inner, turn, color) {
  const corners = []
  for (let i = 0; i < points * 2; i++) {
    const r = (i % 2 ? inner : outer) * (i % 4 ? 1 : 0.8)
    const a = turn + (i * Math.PI) / points
    corners.push([x + Math.cos(a) * r, y + Math.sin(a) * r])
  }
  shape(ctx, corners, color)
}

export function run(container, { winner } = {}) {
  const name = (winner || 'YOU').toUpperCase()
  const reduced = prefersReducedMotion()
  const screenW = window.innerWidth
  const screenH = window.innerHeight

  // Everything is measured in art pixels: 270 of them high on a laptop, 250 wide on a phone.
  const pixel = Math.min(screenW / 250, screenH / 270)
  const width = screenW / pixel
  const height = screenH / pixel
  const tall = height > width
  const feet = tall ? height * 0.8 : height - 22
  const size = tall ? 0.8 : 1
  const heroX = Math.max(width * 0.2, 46)
  const foeX = width - Math.max(width * 0.19, 60)
  const blastY = feet - 88 * size
  const handX = heroX + 72 * size
  const titleY = height * (tall ? 0.37 : 0.33)
  // Left of the middle on a wide screen, clear of what the meeting is saying.
  const callX = width * (tall ? 0.5 : 0.41)
  // The last words stand beside him on a wide screen, where the meeting used to be.
  const endX = tall ? width / 2 : width * 0.65
  const endY = height * (tall ? 0.37 : 0.42)
  const endWidth = width * (tall ? 0.88 : 0.62)

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  const sharp = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = Math.round(screenW * sharp)
  canvas.height = Math.round(screenH * sharp)
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:42'
  const ctx = canvas.getContext('2d')
  canvas.animate([{ opacity: 0 }, { opacity: 1, offset: 0.03 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, canvas, duration)

  const poses = new Image()
  poses.src = '/images/hadouken-poses.webp'
  const harbor = drawHarbor(width, height, feet)
  const foe = drawMeeting(false)
  const foeHurt = drawMeeting(true)

  const barWidth = Math.min(190, width / 2 - 24)
  const gold = ['#fff6c2', '#ffd23f', '#ff9a1f', '#f0592a']
  const title = (text, big, colors = gold, room = width * 0.9) => lettering(text, big, colors, { slant: 0.18, border: room < 260 ? 3 : 4, room })
  const label = { detail: 3, border: 1.5, room: barWidth }
  const words = {
    hero: lettering(name, 12, ['#fff'], label),
    foe: lettering('THE 9 AM MEETING', 12, ['#fff'], label),
    round: title('ROUND 1', 40),
    fight: title('FIGHT!', 48),
    shout: title('HADOUKEN!', 46, ['#ffffff', '#fff0a8', '#ffc83d']),
    ko: title('K.O.', 100, ['#ffd9a0', '#ff7a45', '#e4283b', '#b0143a']),
    wins: title(`${name} WINS`, 46, gold, endWidth),
    perfect: title('PERFECT!', 30, ['#ffffff', '#b8f5ff', '#5bd0ee']),
    refund: lettering('30 MINUTES RETURNED TO EVERYONE', 15, ['#fff'], { detail: 3, border: 2, room: endWidth }),
    stamp: lettering('CANCELLED', 19, ['#ff2f45'], { detail: 2, border: 2 }),
  }
  const seconds = Array.from({ length: 10 }, (_, i) => lettering(String(15 - i), 17, ['#fff6c2', '#ffd23f'], { detail: 2, border: 2 }))

  const put = (word, x, y, scale = 1) => {
    ctx.drawImage(word.canvas, x - (word.width * scale) / 2, y - (word.height * scale) / 2, word.width * scale, word.height * scale)
  }
  // Slams in from close up, holds, and is gone.
  const slam = (word, t, from, to, y, x = width / 2) => {
    if (t >= from && t < to) put(word, x, y, mix(2.2, 1, span(t, from, from + 130)))
  }

  const drawHero = (t) => {
    let pose = IDLE[Math.floor(t / 110) % 4]
    if (t >= CHARGE && t < KO + 500) pose = t < CHARGE + 120 ? 3 : t < CHARGE + 260 ? 4 : t < FIRE ? 5 : 6
    const scale = 0.29 * size
    // The recoil of the shot slides him back a little.
    const x = heroX - 7 * span(t, FIRE, FIRE + 120) * (1 - span(t, KO, KO + 400))
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(poses, pose * POSE.width, 0, POSE.width, POSE.height, x - POSE.middle * scale, feet - POSE.feet * scale, POSE.width * scale, POSE.height * scale)
    ctx.imageSmoothingEnabled = false
  }

  const drawFoe = (t) => {
    const fly = span(t, LAUNCH, LAUNCH + 520)
    if (fly === 1) return
    const hurt = t >= HIT
    const bob = hurt ? 0 : Math.round(Math.sin(t / 95) * 2)
    const shiver = hurt && t < LAUNCH ? Math.round(Math.sin(t / 14) * 3 * (1 - span(t, HIT, LAUNCH))) : 0
    ctx.save()
    ctx.translate(foeX + shiver + fly * width * 0.6, feet - Math.sin(fly * 2.2) * 90)
    ctx.scale(size, size)
    ctx.translate(0, -70)
    ctx.rotate(hurt ? 0.12 + fly * 7 : 0)
    ctx.drawImage(hurt ? foeHurt : foe, -75, -70 + bob, 150, 150 - bob)
    if (t >= STAMP) {
      ctx.rotate(-0.28)
      put(words.stamp, 0, 0, mix(2.6, 1, span(t, STAMP, STAMP + 110)))
    }
    ctx.restore()
  }

  // Its pages come loose and drift down over the dock.
  const drawPages = (t) => {
    const p = (t - LAUNCH) / 1000
    if (p < 0) return
    for (let i = 0; i < 22; i++) {
      const drag = 1 - Math.exp(-p * 3)
      const x = foeX + (((i * 67) % 190) - 130) * drag * size + Math.sin(p * 4 + i) * 5
      const y = Math.min(feet + 4 + (i % 5) * 3, feet - 70 - ((i * 41) % 110) * drag + p * p * (16 + (i % 6) * 5))
      const flip = y < feet ? Math.abs(Math.cos(p * 6 + i)) : 0.35
      box(ctx, x - 1, y - 1, 11, 11 * flip + 3, INK)
      box(ctx, x, y, 9, 11 * flip + 1, '#fff8e8')
      box(ctx, x, y, 9, 3 * flip + 0.5, '#e4483b')
    }
  }

  const drawBars = (t) => {
    const y = 13
    const middle = width / 2
    const left = middle - 17 - barWidth
    const life = 1 - span(t, HIT, HIT + 450)
    for (const x of [left, middle + 17]) {
      box(ctx, x - 3, y - 3, barWidth + 6, 17, INK)
      box(ctx, x - 2, y - 2, barWidth + 4, 15, '#fff')
      box(ctx, x, y, barWidth, 11, '#a3132c')
    }
    const fill = (x, wide) => {
      box(ctx, x, y, wide, 11, '#ffc928')
      box(ctx, x, y, wide, 3, '#fff2a3')
      box(ctx, x, y + 9, wide, 2, '#e08a1b')
    }
    fill(left, barWidth)
    fill(middle + 17, barWidth * life)
    ctx.drawImage(words.hero.canvas, left - 3, y + 15, words.hero.width, words.hero.height)
    ctx.drawImage(words.foe.canvas, middle + 20 + barWidth - words.foe.width, y + 15, words.foe.width, words.foe.height)
    disc(ctx, middle, y + 6, 18, INK)
    disc(ctx, middle, y + 6, 16.5, '#fff')
    disc(ctx, middle, y + 6, 14.5, '#2c62b8')
    put(seconds[Math.floor(Math.min(t, KO) / 1000)], middle, y + 7)
  }

  const drawBubble = (t) => {
    if (t < 350 || t >= FIRE) return
    const x = foeX - 14 * size
    const y = feet - 150 * size
    const text = 'QUICK SYNC?'
    ctx.font = `900 9px ${FONT}`
    const wide = ctx.measureText(text).width + 14
    const from = Math.min(x - wide / 2, width - wide - 5)
    box(ctx, from - 2, y - 13, wide + 4, 20, INK)
    box(ctx, from, y - 11, wide, 16, '#fff')
    shape(ctx, [[x - 5, y + 5], [x + 6, y + 5], [x + 4, y + 14]], INK)
    shape(ctx, [[x - 2, y + 4], [x + 4, y + 4], [x + 3, y + 10]], '#fff')
    ctx.fillStyle = INK
    ctx.textAlign = 'center'
    ctx.fillText(text, from + wide / 2, y)
  }

  const draw = (t) => {
    const shake = !reduced && t > HIT && t < HIT + 450 ? 5 * (1 - span(t, HIT, HIT + 450)) : 0
    ctx.setTransform(pixel * sharp, 0, 0, pixel * sharp, 0, 0)
    ctx.imageSmoothingEnabled = false
    // Drawn a little oversize, so a shake never shows the edge.
    ctx.drawImage(harbor, -6, -6, width + 12, height + 12)
    ctx.translate(Math.round(Math.sin(t / 11) * shake), Math.round(Math.cos(t / 13) * shake))

    for (const x of [heroX, foeX]) {
      if (x === foeX && t > LAUNCH) continue
      ctx.fillStyle = 'rgba(60, 20, 50, .35)'
      ctx.beginPath()
      ctx.ellipse(x, feet, 50 * size, 6 * size, 0, 0, 7)
      ctx.fill()
    }

    const struck = t >= HIT && t < LAUNCH
    if (struck) {
      // The world drops away for the freeze.
      ctx.fillStyle = 'rgba(70, 14, 66, .62)'
      ctx.fillRect(-10, -10, width + 20, height + 20)
      const grow = mix(0.6, 1, span(t, HIT, HIT + 120)) * size
      const turn = reduced ? 0 : Math.floor(t / 70) * 0.3
      star(ctx, foeX, blastY, 14, 125 * grow, 66 * grow, turn, '#ff8c2b')
      star(ctx, foeX, blastY, 14, 104 * grow, 54 * grow, turn, '#ffd23f')
      star(ctx, foeX, blastY, 14, 82 * grow, 44 * grow, turn, '#fff8d6')
    }
    drawFoe(t)
    drawHero(t)

    if (t >= CHARGE + 260 && t < FIRE) {
      // Sparks run into his hands, and the ball grows there.
      const p = span(t, CHARGE + 260, FIRE)
      const x = heroX - 22 * size
      const y = feet - 80 * size
      for (let i = 0; i < 14; i++) {
        const far = 58 * size * (1 - ((t / 260 + i * 0.31) % 1))
        box(ctx, x + Math.cos(i * 2.4) * far, y + Math.sin(i * 2.4) * far, 3, 3, i % 2 ? '#ffd23f' : '#ff8c2b')
      }
      star(ctx, x, y, 8, 26 * p * size, 11 * p * size, t / 90, '#ff8c2b')
      star(ctx, x, y, 8, 18 * p * size, 9 * p * size, -t / 90, '#fff8d6')
    }
    if (t >= FIRE && t < HIT) {
      const p = span(t, FIRE, HIT)
      const x = mix(handX, foeX - 40 * size, p ** 1.3)
      if (p < 0.25) star(ctx, handX, blastY, 10, 62 * size * (1 - p * 2), 26 * size * (1 - p * 2), 0.2, '#fff8d6')
      drawBlast(ctx, x, blastY, mix(17, 32, clamp(p * 2)) * size, t)
    }
    drawPages(t)
    drawBars(t)

    slam(words.round, t, 150, FIGHT, titleY, callX)
    slam(words.fight, t, FIGHT, FIGHT + 550, titleY, callX)
    slam(words.shout, t, FIRE, HIT, titleY)
    slam(words.ko, t, KO, WINS, endY)
    slam(words.wins, t, WINS, Infinity, endY - 14, endX)
    slam(words.perfect, t, WINS + 350, Infinity, endY + 24, endX)
    slam(words.refund, t, WINS + 700, Infinity, endY + 50, endX)
    drawBubble(t)
  }

  // Under reduced motion the fight is told in stills, one for each beat.
  const stills = [[0, 700], [FIGHT, 1000], [FIRE, 2150], [HIT, 2900], [KO, 4000], [WINS, 5500]]
  const began = performance.now()
  const frame = () => {
    if (!canvas.isConnected) return
    const t = Math.max(0, performance.now() - began)
    draw(reduced ? stills.findLast(([from]) => t >= from)[1] : t)
    requestAnimationFrame(frame)
  }
  frame()

  later(() => playCountdownBlip(), 150)
  later(() => playCountdownBlip({ last: true }), FIGHT)
  // The last syllable is 0.9s into the clip, and that is when the ball leaves his hands.
  later(() => playSample('/sounds/hadouken.mp3', { maxDuration: 1300 }), FIRE - 900)
  later(() => playRiser(0.5), CHARGE + 150)
  later(() => playWhoosh(0.6), FIRE)
  later(() => {
    flash(container, { color: '#fff8d6', duration: 260 })
    playThump()
    playRumble(0.6)
  }, HIT)
  later(playThump, STAMP)
  later(() => playWhoosh(0.4), LAUNCH)
  later(() => playSample('/sounds/crowd-roar.mp3', { volume: 0.8, maxDuration: duration - KO }), KO)
  later(playPowerUp, WINS)
}
