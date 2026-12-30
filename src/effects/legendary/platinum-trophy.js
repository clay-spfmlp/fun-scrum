// The end of a 90s fighting game: a masked ninja (the winner) finishes THE BLOCKER, a brick wall
// with fists, in a temple courtyard. One canvas, drawn from the clock, to stay with the music.
import { ownSound } from '../clips'
import { confettiBurst, flash, screenShake } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playSample } from '../sound'

export const duration = 7400
export const assets = ['/sounds/finish-it-fight.mp3', '/sounds/finish-it-voice.mp3', '/sounds/flawless-voice.mp3', '/sounds/crowd-roar.mp3']
export const stage = '#0a0818'

// The loudest hit in the music is at 2.7 s and is the punch; 1.85, 3.45, 4.85 and 5.3 are beats too.
const [SHOUT, CROUCH, RUSH, HIT, GO, FATAL, SPEED, FLAWLESS, WINS] = [500, 1850, 2380, 2700, 3000, 3450, 3850, 4850, 5300]
const FATALITIES = ['UNBLOCKALITY', 'BUREAUCRALITY', 'DEPENDENCALITY']
const FONT = 'Impact, "Arial Black", "Haettenschweiler", system-ui, sans-serif'
// The picture is a little larger than the screen, so a shake never shows its edge.
const BLEED = 30

const clamp = (n) => Math.max(0, Math.min(1, n))
const span = (t, from, to) => clamp((t - from) / (to - from))
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
const mix = (a, b, p) => a + (b - a) * p
// The same "random" number every time for the same i.
const noise = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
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
const stops = (g, list) => {
  list.forEach(([at, color]) => g.addColorStop(at, color))
  return g
}
const across = (ctx, x0, y0, x1, y1, list) => stops(ctx.createLinearGradient(x0, y0, x1, y1), list)
const round = (ctx, x, y, r, list) => stops(ctx.createRadialGradient(x, y, 0, x, y, r), list)

function poly(ctx, points, fill, line, width = 2) {
  ctx.beginPath()
  points.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (line) {
    ctx.strokeStyle = line
    ctx.lineWidth = width
    ctx.stroke()
  }
}

// Cloudy noise that repeats at its edges, for fog, smoke and the face of the moon.
function clouds(size, [r, g, b], alpha) {
  const map = new Float32Array(size * size)
  for (let cells = 4, amount = 0.5; cells <= 64; cells *= 2, amount /= 2) {
    const grid = Array.from({ length: cells * cells }, (_, i) => noise(i, cells))
    for (let i = 0; i < map.length; i++) {
      const [gx, gy] = [((i % size) / size) * cells, (Math.floor(i / size) / size) * cells]
      const [x0, y0] = [Math.floor(gx), Math.floor(gy)]
      const at = (dx, dy) => grid[((y0 + dy) % cells) * cells + ((x0 + dx) % cells)]
      const fx = smooth(gx - x0)
      map[i] += amount * mix(mix(at(0, 0), at(1, 0), fx), mix(at(0, 1), at(1, 1), fx), smooth(gy - y0))
    }
  }
  return layer(size, size, 1, (ctx) => {
    const image = ctx.createImageData(size, size)
    map.forEach((v, i) => image.data.set([r, g, b, 255 * clamp(alpha(v, Math.floor(i / size) / size))], i * 4))
    ctx.putImageData(image, 0, 0)
  })
}

const glow = (...list) =>
  layer(128, 128, 1, (ctx) => {
    ctx.fillStyle = round(ctx, 64, 64, 64, list)
    ctx.fillRect(0, 0, 128, 128)
  })

// ---- The courtyard ----

function drawStatue(ctx, x, base, size, side) {
  ctx.save()
  ctx.translate(x, base)
  ctx.scale(size * side, size)
  const stone = across(ctx, -60, 0, 60, 0, [[0, '#12132a'], [0.55, '#343659'], [0.85, '#6a6f9c'], [1, '#a9b4dc']])
  const slab = (half, top, high) => {
    ctx.fillStyle = stone
    ctx.fillRect(-half, top, half * 2, high)
    ctx.fillStyle = 'rgba(190,205,255,.35)'
    ctx.fillRect(-half, top, half * 2, 3)
  }
  slab(72, -28, 28)
  slab(60, -72, 44)
  slab(68, -84, 12)
  // A hooded guardian leaning on a sword.
  ctx.beginPath()
  ctx.moveTo(-44, -84)
  ctx.quadraticCurveTo(-40, -190, -52, -252)
  ctx.quadraticCurveTo(-46, -288, -20, -296)
  ctx.quadraticCurveTo(-22, -346, 4, -362)
  ctx.quadraticCurveTo(28, -344, 24, -296)
  ctx.quadraticCurveTo(50, -288, 54, -252)
  ctx.quadraticCurveTo(42, -190, 46, -84)
  ctx.closePath()
  ctx.fillStyle = stone
  ctx.fill()
  ctx.strokeStyle = 'rgba(5,5,20,.5)'
  ctx.lineWidth = 4
  for (const k of [-26, -12, 16, 30]) {
    ctx.beginPath()
    ctx.moveTo(k, -88)
    ctx.quadraticCurveTo(k * 0.7, -170, k * 1.2, -236)
    ctx.stroke()
  }
  poly(ctx, [[-10, -302], [-8, -334], [6, -346], [18, -334], [19, -302], [5, -290]], '#05050f')
  ctx.fillStyle = '#ff3b2a'
  ctx.fillRect(0, -322, 6, 3)
  ctx.fillRect(11, -322, 5, 3)
  poly(ctx, [[-1, -220], [11, -220], [9, -96], [5, -86], [1, -96]], across(ctx, -1, 0, 11, 0, [[0, '#2a2c4c'], [0.5, '#8f98c6'], [1, '#3b3e66']]))
  ctx.fillStyle = '#7d84b4'
  ctx.fillRect(-16, -224, 42, 7)
  ctx.fillRect(1, -246, 8, 24)
  poly(ctx, [[-48, -256], [-20, -262], [16, -238], [14, -222], [-14, -228], [-44, -222]], stone)
  poly(ctx, [[52, -256], [28, -262], [-6, -238], [-4, -224], [22, -226], [46, -222]], stone)
  ctx.restore()
}

function drawPagoda(ctx, x, base, size) {
  ctx.save()
  ctx.translate(x, base)
  ctx.scale(size, size)
  for (let i = 0; i < 5; i++) {
    const half = 96 - i * 15
    const y = -i * 62
    ctx.fillStyle = '#150f2c'
    ctx.fillRect(-half * 0.66, y - 44, half * 1.32, 46)
    for (let k = -2; k <= 2; k++) {
      ctx.fillStyle = (k + i) % 3 ? '#ffb454' : '#7a3f3a'
      ctx.fillRect(k * half * 0.24 - 5, y - 32, 10, 19)
    }
    // Roof: turned-up corners, a dark face and a moonlit ridge.
    ctx.beginPath()
    ctx.moveTo(-half - 24, y - 56)
    ctx.quadraticCurveTo(-half * 0.8, y - 42, -half * 0.42, y - 72)
    ctx.lineTo(half * 0.42, y - 72)
    ctx.quadraticCurveTo(half * 0.8, y - 42, half + 24, y - 56)
    ctx.quadraticCurveTo(half * 0.8, y - 32, half * 0.7, y - 36)
    ctx.lineTo(-half * 0.7, y - 36)
    ctx.quadraticCurveTo(-half * 0.8, y - 32, -half - 24, y - 56)
    ctx.fillStyle = across(ctx, 0, y - 72, 0, y - 34, [[0, '#413568'], [1, '#0e0a20']])
    ctx.fill()
    ctx.strokeStyle = 'rgba(190,200,255,.4)'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  poly(ctx, [[-5, -318], [0, -376], [5, -318]], '#241c42')
  ctx.restore()
}

function drawCourtyard(ctx, W, H, feet, tall, fog) {
  const back = feet - H * (tall ? 0.1 : 0.13)
  ctx.fillStyle = across(ctx, 0, 0, 0, back, [[0, '#060819'], [0.45, '#1c1c4a'], [0.8, '#57376f'], [1, '#a4566d']])
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(255,255,255,${noise(i, 3) * 0.8})`
    ctx.fillRect(noise(i) * W, noise(i, 2) * back * 0.7, 1.5, 1.5)
  }
  const [mx, my, mr] = tall ? [W * 0.5, H * 0.35, W * 0.36] : [W * 0.5, H * 0.37, H * 0.26]
  ctx.fillStyle = round(ctx, mx, my, mr * 2.6, [[0, 'rgba(255,226,180,.6)'], [0.4, 'rgba(230,150,150,.26)'], [1, 'rgba(120,80,160,0)']])
  ctx.fillRect(0, 0, W, H)
  ctx.save()
  ctx.beginPath()
  ctx.arc(mx, my, mr, 0, 7)
  ctx.clip()
  ctx.fillStyle = round(ctx, mx - mr * 0.2, my - mr * 0.25, mr * 1.4, [[0, '#fffbe8'], [0.55, '#f7dda6'], [1, '#c98a72']])
  ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2)
  ctx.globalAlpha = 0.4
  ctx.drawImage(fog, mx - mr, my - mr, mr * 3.2, mr * 3.2)
  ctx.restore()

  for (const [base, high, step, color] of [[0, 0.2, 0.09, '#33275a'], [0, 0.12, 0.07, '#1f1840']]) {
    ctx.beginPath()
    ctx.moveTo(-5, back)
    for (let i = 0; i * step <= 1.1; i++) ctx.lineTo(i * step * W, back - base - H * high * (0.35 + noise(i, high * 50) * 0.65))
    ctx.lineTo(W + 5, back)
    ctx.fillStyle = color
    ctx.fill()
  }
  const unit = tall ? W / 390 : H / 720
  drawPagoda(ctx, W * 0.5, back, unit * (tall ? 0.95 : 1.12))
  for (const side of [-1, 1]) if (!tall) drawPagoda(ctx, W * 0.5 + side * W * 0.26, back, unit * 0.62)
  // The courtyard wall, with a tiled top.
  const wall = H * 0.07
  ctx.fillStyle = across(ctx, 0, back - wall, 0, back, [[0, '#2b2147'], [1, '#150f2a']])
  ctx.fillRect(0, back - wall, W, wall)
  ctx.fillStyle = '#0d0a1e'
  ctx.fillRect(0, back - wall - 7 * unit, W, 9 * unit)
  for (let x = 0; x < W; x += 13 * unit) {
    ctx.fillStyle = '#6a5a94'
    ctx.fillRect(x, back - wall - 7 * unit, 8 * unit, 3 * unit)
  }

  // Wet stone tiles that run to one vanishing point, with the moon in them.
  ctx.fillStyle = across(ctx, 0, back, 0, H, [[0, '#5a3f63'], [0.3, '#372a52'], [1, '#0f0b20']])
  ctx.fillRect(0, back, W, H - back)
  const eye = back - H * 0.1
  const rows = Array.from({ length: 11 }, (_, i) => back + (H - back) * (i / 10) ** 1.9)
  for (let r = 0; r < 10; r++) {
    for (let k = -14; k < 14; k++) {
      const at = (n, y) => W / 2 + ((n + (r % 2) * 0.5) * 120 * unit * (y - eye)) / (H - eye)
      const shade = noise(k + 20, r + 5)
      poly(ctx, [[at(k, rows[r]), rows[r]], [at(k + 1, rows[r]), rows[r]], [at(k + 1, rows[r + 1]), rows[r + 1]], [at(k, rows[r + 1]), rows[r + 1]]], `rgba(${shade > 0.5 ? '170,160,230' : '0,0,20'},${Math.abs(shade - 0.5) * 0.3})`, 'rgba(6,4,18,.7)', 1.2)
    }
  }
  ctx.globalCompositeOperation = 'lighter'
  ctx.save()
  ctx.translate(mx, mix(back, H, 0.3))
  ctx.scale(1, 0.3)
  ctx.fillStyle = round(ctx, 0, 0, mr * 1.7, [[0, 'rgba(255,205,150,.5)'], [1, 'rgba(180,90,120,0)']])
  ctx.fillRect(-W, -H, W * 2, H * 2)
  ctx.restore()
  ctx.globalCompositeOperation = 'source-over'
  const statue = unit * (tall ? 0.94 : 1.12)
  drawStatue(ctx, W * (tall ? 0.115 : 0.1), back + H * 0.025, statue, 1)
  drawStatue(ctx, W * (tall ? 0.885 : 0.9), back + H * 0.025, statue, -1)
}

// ---- The ninja. Joints in units: 400 high, feet at y = 0, facing right. ----

const POSES = {
  guard: { hip: [0, -188], lean: 0.1, head: 0, back: [[-52, -104], [-88, 0]], front: [[62, -112], [74, 0]], punch: [[-70, -232], [2, -262]], lead: [[104, -248], [126, -326]], air: 0 },
  crouch: { hip: [-34, -138], lean: 0.32, head: 0.12, back: [[-92, -84], [-112, 0]], front: [[52, -110], [66, 0]], punch: [[-82, -150], [-62, -78]], lead: [[78, -190], [100, -262]], air: 0 },
  upper: { hip: [8, -238], lean: -0.12, head: -0.34, back: [[-14, -132], [-52, -34]], front: [[78, -226], [48, -128]], punch: [[74, -418], [70, -520]], lead: [[-88, -300], [-62, -222]], air: 1 },
  fall: { hip: [0, -196], lean: 0.16, head: 0.1, back: [[-52, -112], [-84, -10]], front: [[64, -126], [60, -8]], punch: [[-84, -300], [-104, -226]], lead: [[92, -276], [128, -236]], air: 0.4 },
  win: { hip: [0, -198], lean: 0, head: -0.1, back: [[-34, -100], [-48, 0]], front: [[36, -102], [48, 0]], punch: [[-86, -358], [-52, -446]], lead: [[96, -254], [42, -204]], air: 0 },
}
const between = (a, b, p) => (Array.isArray(a) ? a.map((v, i) => between(v, b[i], p)) : mix(a, b, p))
const blendPose = (a, b, p) => Object.fromEntries(Object.keys(a).map((key) => [key, between(a[key], b[key], p)]))

const SKIN = ['#4a2420', '#a9613f', '#eab083']
const CLOTH = ['#080b18', '#1e2745', '#4b5f98']
const WRAP = ['#4d4a50', '#b9b2a4', '#fbf5e4']
const RED = ['#3f0713', '#ae1529', '#f5503f']
const GOLD = ['#5c3410', '#d99a2b', '#fff0a8']

// One limb as a tapered muscle, dark on the far side and edged with moonlight on the near one.
function limb(ctx, a, b, r0, r1, bulge, at, colors) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const [dx, dy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  const facing = -dy * 0.75 + dx * -0.66 > 0 ? 1 : -1
  const [nx, ny] = [-dy * facing, dx * facing]
  const wide = (p) => mix(r0, r1, p) + bulge * Math.exp(-(((p - at) / 0.26) ** 2))
  const points = []
  for (let i = 0; i <= 10; i++) points.push([a[0] + dx * long * (i / 10) + nx * wide(i / 10), a[1] + dy * long * (i / 10) + ny * wide(i / 10)])
  for (let i = 0; i <= 4; i++) {
    const turn = (i / 4) * Math.PI
    points.push([b[0] + (nx * Math.cos(turn) + dx * Math.sin(turn)) * r1, b[1] + (ny * Math.cos(turn) + dy * Math.sin(turn)) * r1])
  }
  for (let i = 10; i >= 0; i--) points.push([a[0] + dx * long * (i / 10) - nx * wide(i / 10) * 0.88, a[1] + dy * long * (i / 10) - ny * wide(i / 10) * 0.88])
  for (let i = 0; i <= 4; i++) {
    const turn = Math.PI + (i / 4) * Math.PI
    points.push([a[0] + (nx * Math.cos(turn) + dx * Math.sin(turn)) * r0 * 0.9, a[1] + (ny * Math.cos(turn) + dy * Math.sin(turn)) * r0 * 0.9])
  }
  const r = Math.max(r0, r1) + bulge * 0.7
  poly(ctx, points, across(ctx, a[0] - nx * r, a[1] - ny * r, a[0] + nx * r, a[1] + ny * r, [[0, colors[0]], [0.5, colors[1]], [0.86, colors[2]], [0.94, '#dff0ff'], [1, '#dff0ff']]), '#05060f', 2.5)
  return { nx, ny, dx, dy, long, wide }
}

function bands(ctx, a, { nx, ny, dx, dy, long, wide }, count, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  for (let i = 1; i < count; i++) {
    const p = i / count
    const [x, y, w] = [a[0] + dx * long * p, a[1] + dy * long * p, wide(p) * 0.86]
    ctx.beginPath()
    ctx.moveTo(x + nx * w, y + ny * w)
    ctx.quadraticCurveTo(x + dx * 6, y + dy * 6, x - nx * w + dx * 7, y - ny * w + dy * 7)
    ctx.stroke()
  }
}

function drawArm(ctx, shoulder, [elbow, hand]) {
  limb(ctx, shoulder, elbow, 23, 16, 7, 0.45, SKIN)
  const fore = limb(ctx, elbow, hand, 18, 13, 5, 0.25, WRAP)
  bands(ctx, elbow, fore, 7, 'rgba(60,50,60,.55)')
  // The fist, square to the forearm.
  ctx.save()
  ctx.translate(...hand)
  ctx.rotate(Math.atan2(fore.dy, fore.dx) + Math.PI / 2)
  poly(ctx, [[-17, 6], [-20, -12], [-14, -27], [12, -29], [20, -16], [18, 6]], across(ctx, -20, 0, 20, 0, [[0, SKIN[0]], [0.5, SKIN[1]], [1, SKIN[2]]]), '#05060f', 2.5)
  ctx.strokeStyle = 'rgba(50,20,20,.7)'
  ctx.lineWidth = 2
  for (const x of [-8, 1, 10]) {
    ctx.beginPath()
    ctx.moveTo(x, -27)
    ctx.lineTo(x, -13)
    ctx.stroke()
  }
  poly(ctx, [[-19, -9], [16, -11], [18, 2], [-17, 4]], across(ctx, -20, 0, 20, 0, [[0, WRAP[0]], [0.6, WRAP[1]], [1, WRAP[2]]]), '#05060f', 1.5)
  ctx.restore()
}

function drawLeg(ctx, hip, [knee, foot], air) {
  limb(ctx, hip, knee, 35, 21, 6, 0.35, CLOTH)
  const ankle = [foot[0], foot[1] - 16]
  const shin = limb(ctx, knee, ankle, 22, 13, 7, 0.3, CLOTH)
  // Shin guard, strapped on.
  const from = [mix(knee[0], ankle[0], 0.12) + 4, mix(knee[1], ankle[1], 0.12)]
  const to = [mix(knee[0], ankle[0], 0.8) + 3, mix(knee[1], ankle[1], 0.8)]
  bands(ctx, from, limb(ctx, from, to, 15, 10, 3, 0.2, RED), 4, GOLD[1])
  ctx.save()
  ctx.translate(...foot)
  ctx.rotate(air * (Math.atan2(shin.dy, shin.dx) - 0.75))
  ctx.beginPath()
  ctx.moveTo(-17, 0)
  ctx.quadraticCurveTo(-20, -24, -10, -30)
  ctx.lineTo(13, -30)
  ctx.quadraticCurveTo(20, -16, 42, -11)
  ctx.quadraticCurveTo(50, -6, 48, 0)
  ctx.closePath()
  ctx.fillStyle = across(ctx, 0, -30, 0, 0, [[0, '#4b5f98'], [0.4, '#1a2240'], [1, '#070a16']])
  ctx.fill()
  ctx.strokeStyle = '#05060f'
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.restore()
}

function drawNinja(ctx, pose, t, wind) {
  ctx.lineJoin = ctx.lineCap = 'round'
  const { hip, lean, air } = pose
  const local = (x, y) => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)]
  const neck = local(4, -128)
  // Two scarf tails, streaming behind.
  for (const k of [1, 0]) {
    const top = []
    const low = []
    for (let i = 0; i <= 14; i++) {
      const p = i / 14
      const x = neck[0] - 12 - p * (190 - k * 34) * wind.reach
      const y = neck[1] + 8 + k * 16 + p * wind.drop + Math.sin(p * 6 - t / 110 + k) * 17 * p
      const w = 10 + Math.sin(p * 3) * 8
      top.push([x, y - w])
      low.unshift([x + 6 * p, y + w])
    }
    poly(ctx, [...top, ...low], across(ctx, neck[0], 0, neck[0] - 190, 0, [[0, RED[k ? 0 : 1]], [0.4, RED[k ? 1 : 2]], [0.7, RED[k ? 0 : 1]], [1, RED[k ? 1 : 2]]]), '#1c0209', 2)
  }
  drawArm(ctx, local(44, -108), pose.lead)
  drawLeg(ctx, local(-20, 2), pose.back, air)
  drawLeg(ctx, local(18, 4), pose.front, air)

  ctx.save()
  ctx.translate(...hip)
  ctx.rotate(lean)
  // Body: bare arms, a dark undersuit and a red vest with gold edges.
  const chest = [[-26, -132], [26, -134], [60, -118], [58, -76], [40, -34], [40, 12], [-40, 12], [-38, -34], [-56, -74], [-60, -114]]
  poly(ctx, chest, across(ctx, -60, 0, 60, 0, [[0, CLOTH[0]], [0.5, CLOTH[1]], [1, CLOTH[2]]]), '#05060f', 3)
  poly(ctx, [[-26, -132], [-60, -114], [-56, -74], [-38, -34], [-38, 0], [-2, 0], [12, -72]], across(ctx, -60, -60, 14, -80, [[0, RED[0]], [0.7, RED[1]], [1, '#d42a36']]), '#1c0209', 2)
  poly(ctx, [[26, -134], [60, -118], [58, -76], [40, -34], [40, 0], [-2, 0], [12, -72]], across(ctx, 0, -60, 60, -90, [[0, RED[1]], [0.7, RED[2]], [1, '#ffd9cf']]), '#1c0209', 2)
  poly(ctx, [[-16, -134], [18, -135], [13, -88]], across(ctx, 0, -135, 0, -88, [[0, SKIN[0]], [1, SKIN[1]]]))
  // Shading for the chest and the ribs.
  ctx.strokeStyle = 'rgba(40,0,10,.45)'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(-50, -84)
  ctx.quadraticCurveTo(-26, -64, 2, -78)
  ctx.moveTo(22, -78)
  ctx.quadraticCurveTo(40, -66, 54, -82)
  ctx.moveTo(-36, -46)
  ctx.quadraticCurveTo(-20, -36, -4, -40)
  ctx.moveTo(16, -40)
  ctx.quadraticCurveTo(28, -36, 40, -46)
  ctx.stroke()
  for (const [color, width] of [['#3a1c06', 9], [GOLD[1], 6], [GOLD[2], 1.8]]) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(-22, -132)
    ctx.lineTo(12, -76)
    ctx.lineTo(24, -133)
    ctx.moveTo(12, -76)
    ctx.lineTo(-2, 0)
    ctx.stroke()
  }
  // Skirt of the vest, then the sash.
  const flap = Math.sin(t / 150) * 5
  poly(ctx, [[-38, 6], [2, 8], [-6 + flap, 84], [-44 + flap, 70]], across(ctx, -40, 0, 6, 0, [[0, RED[0]], [1, RED[1]]]), '#1c0209', 2)
  poly(ctx, [[2, 8], [40, 6], [46 + flap, 68], [8 + flap, 88]], across(ctx, 0, 0, 46, 0, [[0, RED[1]], [1, RED[2]]]), '#1c0209', 2)
  poly(ctx, [[-42, -12], [42, -12], [43, 12], [-43, 12]], across(ctx, -42, 0, 42, 0, [[0, '#07080f'], [0.6, '#20243a'], [1, '#6a76a8']]), '#05060f', 2)
  ctx.fillStyle = round(ctx, 4, -3, 16, [[0, GOLD[2]], [0.6, GOLD[1]], [1, GOLD[0]]])
  ctx.beginPath()
  ctx.arc(0, 0, 13, 0, 7)
  ctx.fill()
  ctx.strokeStyle = '#3a1c06'
  ctx.lineWidth = 3
  ctx.stroke()

  // Neck and head: a dark hood, a red mask, and pale eyes under a gold plate.
  ctx.translate(6, -132)
  ctx.rotate(pose.head)
  poly(ctx, [[-20, 6], [20, 5], [17, -18], [-17, -18]], CLOTH[0])
  ctx.translate(4, -44)
  ctx.beginPath()
  ctx.moveTo(-24, 28)
  ctx.bezierCurveTo(-42, 8, -40, -38, -4, -44)
  ctx.bezierCurveTo(28, -46, 38, -20, 34, 2)
  ctx.quadraticCurveTo(32, 26, 16, 34)
  ctx.quadraticCurveTo(-6, 40, -24, 28)
  ctx.fillStyle = across(ctx, -36, 10, 36, -20, [[0, CLOTH[0]], [0.55, CLOTH[1]], [0.9, CLOTH[2]], [1, '#dff0ff']])
  ctx.fill()
  ctx.strokeStyle = '#05060f'
  ctx.lineWidth = 3
  ctx.stroke()
  poly(ctx, [[-14, -13], [34, -15], [35, 3], [-12, 5]], across(ctx, -14, 0, 35, 0, [[0, SKIN[0]], [0.6, SKIN[1]], [1, SKIN[2]]]))
  poly(ctx, [[-15, 1], [12, 6], [36, -1], [32, 20], [16, 36], [-8, 34], [-22, 20]], across(ctx, -20, 20, 36, 0, [[0, RED[0]], [0.55, RED[1]], [1, RED[2]]]), '#1c0209', 2)
  ctx.strokeStyle = 'rgba(50,0,12,.6)'
  ctx.lineWidth = 2
  for (const y of [13, 21, 28]) {
    ctx.beginPath()
    ctx.moveTo(-14, y - 3)
    ctx.quadraticCurveTo(10, y + 4, 31, y - 6)
    ctx.stroke()
  }
  poly(ctx, [[-1, -5], [13, -2], [11, 3], [2, 2]], '#fff')
  poly(ctx, [[20, -2], [33, -6], [31, 1], [22, 3]], '#fff')
  poly(ctx, [[-4, -10], [15, -4], [14, -1], [-4, -5]], '#120810')
  poly(ctx, [[18, -4], [35, -11], [35, -6], [19, -1]], '#120810')
  poly(ctx, [[-20, -30], [33, -30], [36, -13], [-18, -10]], across(ctx, -20, -20, 36, -24, [[0, GOLD[0]], [0.55, GOLD[1]], [0.85, GOLD[2]], [1, GOLD[1]]]), '#3a1c06', 2)
  ctx.strokeStyle = '#5c2208'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(4, -22)
  ctx.lineTo(11, -15)
  ctx.lineTo(23, -27)
  ctx.stroke()
  ctx.restore()

  drawArm(ctx, local(-46, -106), pose.punch)
  // Shoulder plates, over the tops of the arms.
  for (const [x, y] of [[-52, -112], [52, -114]]) {
    const [px, py] = local(x, y)
    ctx.fillStyle = round(ctx, px + 8, py - 12, 40, [[0, '#ff8d78'], [0.35, RED[1]], [1, RED[0]]])
    ctx.beginPath()
    ctx.ellipse(px, py, 27, 22, lean + Math.sign(x) * 0.45, 0, 7)
    ctx.fill()
    ctx.strokeStyle = GOLD[1]
    ctx.lineWidth = 4
    ctx.stroke()
  }
}

// ---- The Blocker: loose pieces, so that the wall that stands is the wall that explodes. ----

const BRICK = { w: 47, h: 30 }
function makeBrick(seed, ratio) {
  const { w, h } = BRICK
  return layer(w, h, ratio, (ctx) => {
    const hue = 6 + noise(seed) * 12
    const lift = noise(seed, 2) * 12
    ctx.fillStyle = '#1a0d12'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = across(ctx, 0, 0, w * 0.3, h, [[0, `hsl(${hue},56%,${46 + lift}%)`], [1, `hsl(${hue - 6},60%,${22 + lift * 0.6}%)`]])
    ctx.fillRect(1.5, 1.5, w - 3, h - 3)
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = noise(i, seed + 3) > 0.5 ? 'rgba(255,190,150,.16)' : 'rgba(30,0,10,.24)'
      const s = 1 + noise(i, seed + 4) * 5
      ctx.fillRect(2 + noise(i, seed + 5) * (w - 8), 2 + noise(i, seed + 6) * (h - 8), s, s * 0.7)
    }
    ctx.fillStyle = 'rgba(255,214,180,.55)'
    ctx.fillRect(1.5, 1.5, w - 3, 2.5)
    ctx.fillRect(1.5, 1.5, 2, h - 3)
    ctx.fillStyle = 'rgba(20,0,10,.55)'
    ctx.fillRect(1.5, h - 5, w - 3, 3.5)
    ctx.fillRect(w - 4, 2, 2.5, h - 4)
  })
}

function makeBlocker(ratio) {
  const bricks = Array.from({ length: 7 }, (_, i) => makeBrick(i + 1, ratio))
  const pieces = []
  const add = (image, x, y, w, h) => pieces.push({ image, x, y, w, h })
  const brick = (x, y, w = BRICK.w, h = BRICK.h) => add(bricks[pieces.length * 3 % 7], x, y, w, h)
  const { w, h } = BRICK
  for (let row = 0; row < 13; row++) {
    const shift = row % 2 ? w / 2 : 0
    for (let col = 0; col < (row % 2 ? 3 : 4); col++) brick((col - 1.5) * w + shift, -h * (row + 0.5) - 8)
    if (row % 2) for (const side of [-1, 1]) brick(side * w * 1.75, -h * (row + 0.5) - 8, w / 2)
  }
  for (const col of [0, 2, 3]) brick((col - 1.5) * w, -h * 13.5 - 8)
  // Arms of smaller bricks, ending in fists of two big ones.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) brick(side * (110 + Math.sin(i / 2) * 9), -318 + i * 25, i % 2 ? 42 : 37, 26)
    brick(side * 118, -140, 60, 32)
    brick(side * 118, -110, 56, 32)
  }
  const face = (width, height, draw, x, y) => add(layer(width, height, ratio, draw), x, y, width, height)
  for (const side of [-1, 1]) {
    face(66, 52, (ctx) => {
      if (side < 0) {
        ctx.translate(66, 0)
        ctx.scale(-1, 1)
      }
      poly(ctx, [[4, 14], [58, 4], [62, 42], [14, 48]], '#0b0408')
      ctx.fillStyle = round(ctx, 32, 32, 20, [[0, '#fff6b8'], [0.3, '#ffc02e'], [0.6, '#ff3d10'], [1, 'rgba(120,0,0,0)']])
      ctx.fillRect(4, 8, 58, 42)
      poly(ctx, [[0, 20], [62, -2], [66, 10], [4, 34]], across(ctx, 0, 0, 0, 34, [[0, '#a9a3b4'], [1, '#3f3a4e']]), '#14101c', 2.5)
    }, side * 42, -310)
  }
  face(118, 46, (ctx) => {
    poly(ctx, [[8, 30], [30, 8], [90, 6], [112, 28], [100, 42], [18, 44]], '#0b0408', '#2a0f12', 3)
    for (let i = 0; i < 5; i++) poly(ctx, [[22 + i * 16, 10], [35 + i * 16, 10], [33 + i * 16, 23], [24 + i * 16, 22]], '#cfc6b6', '#3a2c2c', 1.5)
    for (let i = 0; i < 4; i++) poly(ctx, [[30 + i * 16, 42], [43 + i * 16, 42], [40 + i * 16, 31], [32 + i * 16, 32]], '#a89c8c', '#3a2c2c', 1.5)
  }, 0, -248)
  face(150, 62, (ctx) => {
    poly(ctx, [[2, 6], [147, 2], [149, 56], [4, 60]], '#ffc727', '#1d1306', 4)
    ctx.save()
    poly(ctx, [[2, 6], [147, 2], [149, 56], [4, 60]])
    ctx.clip()
    for (let i = -1; i < 9; i++) for (const y of [3, 48]) poly(ctx, [[i * 20, y + 11], [i * 20 + 10, y + 11], [i * 20 + 19, y], [i * 20 + 9, y]], '#17120d')
    ctx.restore()
    ctx.fillStyle = '#17120d'
    ctx.font = `900 27px ${FONT}`
    ctx.textAlign = 'center'
    ctx.fillText('BLOCKED', 75, 41, 128)
  }, 0, -172)
  // How each piece leaves: away from the fist, up, and some of them at the camera.
  pieces.forEach((piece, i) => {
    piece.vx = 90 + piece.x * 2.1 + (noise(i, 31) - 0.35) * 520
    piece.vy = -330 - noise(i, 32) * 800 - (piece.y < -250 ? 220 : 0)
    piece.spin = (noise(i, 33) - 0.5) * 11
    piece.near = noise(i, 34) > 0.87 ? 1.2 + noise(i, 35) * 1.6 : 0
    piece.rest = noise(i, 36) * 40 - 14
  })
  return pieces
}

const GRAVITY = 1500
// Where a piece is `s` seconds after the blow: a throw, then it lies where it lands.
function drawPiece(ctx, { image, x, y, w, h, vx, vy, spin, near, rest }, s) {
  const land = near ? Infinity : (-vy + Math.sqrt(vy * vy + 2 * GRAVITY * (rest - y))) / GRAVITY
  const time = Math.min(s, land)
  const slide = near ? 0 : (1 - Math.exp(-Math.max(0, s - land) * 5)) * vx * 0.06
  const size = 1 + near * time * 1.6
  const down = s > land
  ctx.save()
  ctx.translate(x + vx * time + slide, y + vy * time + (GRAVITY * time * time) / 2)
  ctx.rotate(down ? Math.round((spin * land) / Math.PI) * Math.PI + (noise(w, x) - 0.5) * 0.5 : spin * time)
  // It tumbles towards us too, which shows as its height opening and closing.
  ctx.scale(size, size * (down ? 0.85 : mix(1, Math.abs(Math.cos(spin * time * 0.8)) * 0.75 + 0.25, clamp(time * 6))))
  ctx.drawImage(image, -w / 2, -h / 2, w, h)
  ctx.restore()
}

export function run(container, { winner } = {}) {
  const calm = prefersReducedMotion()
  const { clientWidth: W, clientHeight: H } = document.documentElement
  const tall = H > W
  const ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2.4e6 / (W * H)))
  const unit = tall ? Math.min(W / 480, H / 900) : Math.min((H * 0.61) / 400, W / 1100)
  const feet = H * (tall ? 0.83 : 0.925)
  const [heroX, foeX] = tall ? [W * 0.235, W * 0.7] : [W / 2 - 215 * unit, W / 2 + 200 * unit]
  const hitX = foeX - 100 * unit
  const blow = [foeX - 34 * unit, feet - 330 * unit]

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.width = Math.round((W + BLEED * 2) * ratio)
  canvas.height = Math.round((H + BLEED * 2) * ratio)
  canvas.style.cssText = `position:fixed;left:${-BLEED}px;top:${-BLEED}px;width:${W + BLEED * 2}px;height:${H + BLEED * 2}px;pointer-events:none;z-index:42`
  canvas.animate([{ opacity: 0 }, { opacity: 1, offset: 0.03 }, { opacity: 1, offset: 0.96 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, canvas, duration)
  const ctx = canvas.getContext('2d')

  const fade = (y) => Math.sin(y * Math.PI) ** 1.5
  const fog = clouds(256, [186, 170, 235], (v, y) => (v - 0.4) * 2.4 * fade(y))
  const night = clouds(256, [28, 20, 58], (v, y) => (v - 0.42) * 4 * fade(y))
  const dust = clouds(256, [206, 150, 130], (v, y) => (v - 0.3) * 2 * fade(y))
  const fire = glow([0, 'rgba(255,246,200,1)'], [0.25, 'rgba(255,180,60,.75)'], [0.6, 'rgba(255,80,20,.25)'], [1, 'rgba(160,20,0,0)'])
  const puff = glow([0, 'rgba(214,160,140,.55)'], [0.5, 'rgba(150,100,110,.3)'], [1, 'rgba(90,60,90,0)'])
  const yard = layer(W, H, ratio, (c) => drawCourtyard(c, W, H, feet, tall, night))
  const pieces = makeBlocker(unit * ratio)

  const light = (sprite, x, y, rx, ry, alpha) => {
    ctx.globalAlpha = clamp(alpha)
    ctx.drawImage(sprite, x - rx, y - ry, rx * 2, ry * 2)
    ctx.globalAlpha = 1
  }
  const drift = (sprite, t, y, height, alpha, speed) => {
    const wide = Math.max(W, height * 2)
    const x = (((calm ? 0 : t) * speed * wide) / 12000) % wide
    ctx.globalAlpha = clamp(alpha)
    for (const shift of [-wide, 0, wide]) ctx.drawImage(sprite, x + shift, y, wide + 1, height)
    ctx.globalAlpha = 1
  }

  const drawTorch = (x, top, base, t, k) => {
    ctx.fillStyle = across(ctx, x - 5 * unit, 0, x + 5 * unit, 0, [[0, '#120b16'], [0.5, '#6b4a3a'], [1, '#1c1018']])
    ctx.fillRect(x - 5 * unit, top, 10 * unit, base - top)
    poly(ctx, [[x - 26 * unit, top - 6 * unit], [x + 26 * unit, top - 6 * unit], [x + 14 * unit, top + 20 * unit], [x - 14 * unit, top + 20 * unit]], across(ctx, x - 26 * unit, 0, x + 26 * unit, 0, [[0, '#2a1a1c'], [0.5, '#b07a4a'], [1, '#2a1a1c']]), '#0b0610', 2)
    ctx.globalCompositeOperation = 'lighter'
    light(fire, x, top - 20 * unit, 190 * unit, 190 * unit, 0.4 + 0.07 * Math.sin(t / 70 + k))
    for (let i = 0; i < 16; i++) {
      const life = (noise(i, k) + (calm ? 0 : t / (420 + noise(i, k + 1) * 300))) % 1
      const r = mix(26, 5, life) * unit
      light(fire, x + ((noise(i, k + 2) - 0.5) * 34 * (1 - life) + Math.sin(life * 7 + i) * 5) * unit, top - (4 + life * 92) * unit, r, r * 1.6, Math.sin(life * Math.PI))
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  // The world stops for the blow, crawls, then runs again.
  const flight = (t) => (Math.min(Math.max(0, t - GO), SPEED - GO) * 0.32 + Math.max(0, t - SPEED)) / 1000

  const poseAt = (t) => {
    const keys = [[0, 'guard'], [CROUCH, 'guard'], [CROUCH + 200, 'crouch'], [HIT - 110, 'crouch'], [HIT, 'upper'], [SPEED - 50, 'upper'], [SPEED + 260, 'fall'], [SPEED + 480, 'crouch'], [SPEED + 700, 'guard'], [FLAWLESS - 80, 'guard'], [FLAWLESS + 160, 'win']]
    const next = keys.findIndex(([at]) => at > t)
    if (next < 0) return POSES.win
    return blendPose(POSES[keys[next - 1][1]], POSES[keys[next][1]], smooth(span(t, keys[next - 1][0], keys[next][0])))
  }
  const heroAt = (t) => {
    const rush = span(t, RUSH, HIT - 40) ** 2
    const home = smooth(span(t, SPEED + 620, FLAWLESS))
    return mix(mix(heroX - (tall ? 0 : 14) * unit * smooth(span(t, CROUCH, RUSH)), hitX, rush), W * (tall ? 0.5 : 0.2), home)
  }

  const drawHero = (t) => {
    const jump = calm ? 0 : t < CROUCH || t > FLAWLESS ? Math.abs(Math.sin(t / 170)) * (t > FLAWLESS ? 3 : 7) : 0
    const rise = 30 * smooth(span(t, HIT - 60, HIT)) + 20 * span(t, GO, SPEED) - 50 * span(t, SPEED, SPEED + 280) ** 2
    const fast = t > RUSH && t < SPEED ? 1 : 0
    const pose = poseAt(t)
    const draw = (x, alpha) => {
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.translate(x, feet - (jump + rise) * unit)
      ctx.scale(unit, unit)
      drawNinja(ctx, pose, calm ? 0 : t, { reach: fast ? 1.15 : 0.9, drop: fast ? (t > HIT ? 170 : 10) : 62 })
      ctx.restore()
    }
    const x = heroAt(t)
    // After-images of the dash.
    if (t > RUSH && t < HIT + 60 && !calm) for (const k of [3, 2, 1]) draw(heroAt(Math.max(RUSH, t - k * 45)), 0.16)
    draw(x, 1)
  }

  const drawBlocker = (t) => {
    ctx.save()
    ctx.translate(foeX, feet)
    ctx.scale(unit, unit)
    if (t < GO) {
      // Punch-drunk on its feet; lifted off them by the blow.
      const struck = t >= HIT
      ctx.translate(struck ? 10 : 0, struck ? -34 * span(t, HIT, HIT + 60) : 0)
      ctx.rotate(struck ? 0.11 : calm ? 0 : Math.sin(t / 260) * 0.045)
      // The thickness of the wall, down its right side.
      poly(ctx, [[94, -8], [118, -22], [118, -412], [94, -398]], across(ctx, 94, 0, 118, 0, [[0, '#4a1a18'], [1, '#1d0a12']]))
    }
    const s = flight(t)
    pieces.forEach((piece) => (t < GO || !piece.near) && drawPiece(ctx, piece, s))
    if (t < CROUCH + 300) {
      for (let i = 0; i < 5; i++) {
        const a = (calm ? 0 : t / 380) + (i * Math.PI * 2) / 5
        const [x, y, r] = [Math.cos(a) * 96, -462 + Math.sin(a) * 20, 13 + Math.sin(a) * 4]
        poly(ctx, Array.from({ length: 10 }, (_, k) => [x + Math.cos(k * 0.628 - 1.57) * r * (k % 2 ? 0.45 : 1), y + Math.sin(k * 0.628 - 1.57) * r * (k % 2 ? 0.45 : 1)]), '#ffe066', '#7a4a08', 2)
      }
    }
    ctx.restore()
  }
  const drawNearBricks = (t) => {
    const s = flight(t)
    ctx.save()
    ctx.translate(foeX, feet)
    ctx.scale(unit, unit)
    pieces.forEach((piece) => piece.near && drawPiece(ctx, piece, s))
    ctx.restore()
  }

  // Light breaking out of the wall, and the star of the blow.
  const drawBlow = (t) => {
    if (t < HIT || t > SPEED) return
    const p = span(t, HIT, HIT + 90)
    const out = 1 - smooth(span(t, GO, SPEED))
    ctx.save()
    ctx.translate(...blow)
    ctx.globalCompositeOperation = 'lighter'
    light(fire, 0, 0, 420 * unit * p, 420 * unit * p, out)
    ctx.globalCompositeOperation = 'source-over'
    if (t < GO + 120) {
      const star = (n, big, small, color) => poly(ctx, Array.from({ length: n * 2 }, (_, i) => {
        const r = (i % 2 ? small : big * (0.62 + noise(i, n) * 0.5)) * unit * mix(0.5, 1, p)
        return [Math.cos((i * Math.PI) / n) * r, Math.sin((i * Math.PI) / n) * r]
      }), color)
      ctx.globalAlpha = 1 - span(t, GO, GO + 120)
      star(13, 210, 70, '#ff7a1c')
      star(11, 160, 54, '#ffd84a')
      star(9, 112, 38, '#ffffff')
      ctx.strokeStyle = '#fff8dc'
      ctx.lineCap = 'round'
      for (let i = 0; i < 9; i++) {
        let [x, y] = [0, 0]
        const a = 0.1 + (i / 9) * 1.9
        ctx.lineWidth = (5 - (i % 3)) * unit
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (let k = 0; k < 6 * p; k++) {
          const turn = a + (noise(k, i + 90) - 0.5) * 1.5
          x += Math.cos(turn) * 48 * unit
          y += Math.sin(turn) * 48 * unit
          ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  const drawDust = (t) => {
    if (t < GO) return
    const s = flight(t)
    const gone = 1 - smooth(span(t, SPEED + 300, FLAWLESS))
    for (let i = 0; i < 26; i++) {
      const spread = 1 - Math.exp(-s * 3.4)
      const r = mix(40, 190, spread) * unit * (0.6 + noise(i, 52) * 0.7)
      light(puff, foeX + (noise(i, 50) - 0.42) * 560 * unit * spread, feet - (noise(i, 51) * 330 + 20) * unit, r, r * 0.8, gone * 0.75)
    }
    drift(dust, t, feet - H * 0.2, H * 0.32, gone * 0.6 * span(t, GO, SPEED), 2)
  }

  const words = new Map()
  // Metal lettering, slanted light on top, drawn once for each text.
  const say = (text, size, room, colors, halo) => {
    if (!words.has(text)) {
      ctx.font = `900 ${size}px ${FONT}`
      const px = size * Math.min(1, room / (ctx.measureText(text).width + size * (0.2 + text.length * 0.07)))
      ctx.font = `900 ${px}px ${FONT}`
      // The outlines need air between the letters.
      const gap = `${px * 0.07}px`
      ctx.letterSpacing = gap
      const wide = ctx.measureText(text).width + px * 1.2
      ctx.letterSpacing = '0px'
      const image = layer(wide, px * 2, ratio, (c) => {
        c.font = `900 ${px}px ${FONT}`
        c.letterSpacing = gap
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.lineJoin = 'round'
        c.shadowColor = halo
        c.shadowBlur = px * 0.35 * ratio
        c.lineWidth = px * 0.2
        c.strokeStyle = '#12040c'
        c.strokeText(text, wide / 2, px)
        c.shadowBlur = 0
        c.lineWidth = px * 0.045
        c.strokeStyle = colors[0]
        c.strokeText(text, wide / 2, px)
        c.fillStyle = across(c, 0, px * 0.55, 0, px * 1.45, [[0, colors[1]], [0.48, colors[2]], [0.52, colors[3]], [1, colors[4]]])
        c.fillText(text, wide / 2, px)
      })
      words.set(text, { image, wide, high: px * 2 })
    }
    return words.get(text)
  }
  const put = (word, y, scale, alpha, x = W / 2) => {
    ctx.globalAlpha = clamp(alpha)
    ctx.drawImage(word.image, x - (word.wide * scale) / 2, y - (word.high * scale) / 2, word.wide * scale, word.high * scale)
    ctx.globalAlpha = 1
  }
  const slam = (word, t, from, to, y, x) => {
    if (t < from || t > to) return
    put(word, y, calm ? 1 : mix(2.6, 1, smooth(span(t, from, from + 150))), Math.min(span(t, from, from + 80), 1 - span(t, to - 120, to)), x)
  }
  const blood = ['#ffb08a', '#ff8a6a', '#f0202c', '#b50518', '#ff4a3a']
  const gold = ['#7a3f08', '#fffbe0', '#ffd65a', '#e8961a', '#ffe9a0']
  const steel = ['#28406e', '#ffffff', '#cfe2ff', '#7fa4dc', '#eef6ff']
  const name = (winner || 'YOU').toUpperCase()
  const wins = winner ? 'WINS' : 'WIN'
  const fatality = FATALITIES[Math.floor(Math.random() * FATALITIES.length)]
  const title = (text, size, colors, halo) => say(text, size, W * 0.94, colors, halo)
  const shout = title('FINISH IT!', tall ? W * 0.27 : H * 0.17, blood, '#ff1a1a')
  const kill = title(fatality, tall ? W * 0.2 : H * 0.17, blood, '#ff1a1a')
  // The last words go above the winner on a phone, and beside them on a wide screen.
  const beside = tall ? W * 0.94 : W * 0.6
  const perfect = say('FLAWLESS STAND-UP', tall ? W * 0.13 : H * 0.12, beside, steel, '#4a7cff')
  // A long name takes two lines, split at the space nearest its middle.
  const cut = [...name].flatMap((c, i) => (c === ' ' ? [i] : [])).sort((a, b) => Math.abs(a - name.length / 2) - Math.abs(b - name.length / 2))[0]
  const rows = name.length > 14 && cut ? [name.slice(0, cut), name.slice(cut + 1), wins] : [name, wins]
  const ending = rows.map((text) => say(text, (tall ? W * 0.42 : H * 0.44) / rows.length, beside, gold, '#ff9a1c'))
  const endX = tall ? W / 2 : W * 0.655

  const barWide = W * (tall ? 0.445 : 0.41)
  const barHigh = tall ? H * 0.031 : H * 0.052
  const labels = [name, 'THE BLOCKER'].map((text) => say(` ${text} `, barHigh * 0.78, barWide * 0.9, ['#000', '#fff', '#fff', '#e6e9ff', '#fff'], 'transparent'))
  const drawBars = (t) => {
    const y = H * (tall ? 0.045 : 0.045)
    const life = 0.09 * (1 - span(t, HIT, HIT + 200))
    ;[W * 0.025, W * 0.975 - barWide].forEach((x, i) => {
      ctx.fillStyle = '#05040c'
      ctx.fillRect(x - 5, y - 5, barWide + 10, barHigh + 10)
      ctx.strokeStyle = across(ctx, 0, y - 5, 0, y + barHigh + 5, [[0, GOLD[2]], [0.5, GOLD[1]], [1, GOLD[0]]])
      ctx.lineWidth = 3
      ctx.strokeRect(x - 4, y - 4, barWide + 8, barHigh + 8)
      ctx.fillStyle = across(ctx, 0, y, 0, y + barHigh, [[0, '#7a0c18'], [1, '#30040c']])
      ctx.fillRect(x, y, barWide, barHigh)
      const alarm = !calm && Math.floor(t / 180) % 2
      ctx.fillStyle = across(ctx, 0, y, 0, y + barHigh, i ? [[0, alarm ? '#fff' : '#ff9a4a'], [1, '#ff2a1a']] : [[0, '#c8ffb0'], [0.45, '#37d04a'], [0.5, '#1ba637'], [1, '#0a6a2a']])
      ctx.fillRect(x, y, barWide * (i ? life : 1), barHigh)
      const label = labels[i]
      put(label, y + barHigh / 2, 1, 1, i ? x + barWide - label.wide / 2 : x + label.wide / 2)
    })
  }

  const draw = (t) => {
    ctx.setTransform(ratio, 0, 0, ratio, BLEED * ratio, BLEED * ratio)
    // On a phone the camera moves in on the blow. A wide screen has no room above the fighters,
    // so there it tilts up after the fist instead.
    const blown = smooth(span(t, HIT - 60, HIT)) * (1 - smooth(span(t, SPEED, SPEED + 400)))
    const close = calm ? 0 : tall ? 0.05 * smooth(span(t, 0, RUSH)) * (1 - smooth(span(t, SPEED, FLAWLESS))) + 0.08 * blown : 0
    ctx.fillStyle = '#060819'
    ctx.fillRect(-BLEED, -BLEED, W + BLEED * 2, H)
    ctx.save()
    // Closing in on the blow keeps the feet on the floor of the picture.
    ctx.translate(blow[0], feet + (tall ? 0 : H * 0.12 * blown))
    ctx.scale(1 + close, 1 + close)
    ctx.translate(-blow[0], -feet)
    ctx.drawImage(yard, -BLEED, -BLEED, W + BLEED * 2, H + BLEED * 2)
    drift(night, t, H * 0.12, H * 0.26, 0.75, 0.7)
    drift(night, t, H * 0.3, H * 0.22, 0.6, -0.5)
    for (const [i, x] of (tall ? [0.035, 0.965] : [0.205, 0.795]).entries()) drawTorch(W * x, feet - (tall ? 395 : 330) * unit, feet - H * 0.07, t, i * 7 + 3)
    drift(fog, t, feet - H * 0.2, H * 0.24, 0.6, 1)

    const frozen = t >= HIT && t < GO
    if (t >= HIT && t < SPEED) {
      // The temple goes dark red for the blow, with lines racing out of it.
      ctx.globalAlpha = 1 - smooth(span(t, GO + 200, SPEED))
      ctx.fillStyle = 'rgba(46,0,16,.8)'
      ctx.fillRect(-W, -H, W * 3, H * 3)
      if (frozen) {
        for (let i = 0; i < 44; i++) {
          const a = noise(i, 80) * Math.PI * 2
          const [from, wide] = [(200 + noise(i, 81) * 160) * unit, 0.008 + noise(i, 82) * 0.022]
          poly(ctx, [[blow[0] + Math.cos(a) * from, blow[1] + Math.sin(a) * from], [blow[0] + Math.cos(a - wide) * H * 2, blow[1] + Math.sin(a - wide) * H * 2], [blow[0] + Math.cos(a + wide) * H * 2, blow[1] + Math.sin(a + wide) * H * 2]], i % 3 ? 'rgba(255,60,40,.55)' : 'rgba(255,214,120,.7)')
        }
      }
      ctx.globalAlpha = 1
    }
    for (const [x, wide, alpha] of [[heroAt(t), 118, 0.6], [foeX, 160, t < GO ? 0.65 : 0]]) {
      ctx.fillStyle = `rgba(4,2,14,${alpha})`
      ctx.beginPath()
      ctx.ellipse(x, feet, wide * unit, 13 * unit, 0, 0, 7)
      ctx.fill()
    }
    drawBlocker(t)
    drawDust(t)
    drawBlow(t)
    drawHero(t)
    if (t >= GO) drawNearBricks(t)
    drift(fog, t, feet - H * 0.05, H * 0.26, 0.55, -1.6)
    ctx.restore()

    const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.5, W / 2, H / 2, Math.hypot(W, H) * 0.58)
    ctx.fillStyle = stops(edge, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,8,.7)']])
    ctx.fillRect(-BLEED, -BLEED, W + BLEED * 2, H + BLEED * 2)
    drawBars(t)
    slam(shout, t, SHOUT, CROUCH + 150, H * (tall ? 0.22 : 0.205))
    slam(kill, t, FATAL, FLAWLESS - 100, H * (tall ? 0.21 : 0.205))
    slam(perfect, t, FLAWLESS, duration + 200, H * (tall ? 0.13 : 0.27), endX)
    ending.forEach((word, i) => slam(word, t, WINS + i * 160, duration + 200, H * (tall ? 0.205 + (i * (rows.length > 2 ? 0.064 : 0.09)) - (rows.length - 2) * 0.012 : 0.44 + i * (rows.length > 2 ? 0.15 : 0.2)), endX))
  }

  const start = performance.now()
  const tick = () => {
    if (!canvas.isConnected) return
    draw(performance.now() - start)
    requestAnimationFrame(tick)
  }
  tick()

  playSample('/sounds/finish-it-fight.mp3')
  later(() => playSample(ownSound('finish-him') ?? '/sounds/finish-it-voice.mp3', { volume: 1.3, maxDuration: 2600 }), SHOUT)
  later(() => {
    flash(container, { color: '#ffffff', duration: 160 })
    playSample('/sounds/crowd-roar.mp3', { volume: 0.5, maxDuration: 4500 })
  }, HIT)
  // Nothing shakes while the picture is frozen: it breaks loose when the wall does.
  later(() => screenShake(container, { duration: 450 }), GO)
  later(() => playSample(ownSound('flawless-victory') ?? '/sounds/flawless-voice.mp3', { volume: 1.3, maxDuration: 2500 }), FLAWLESS)
  later(() => confettiBurst({ colors: ['#ffd166', '#ff4757', '#ffffff'], particleCount: 240 }), WINS)
}
