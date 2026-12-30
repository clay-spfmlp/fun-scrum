// A cup final, won in stoppage time by the winner against MONDAY. One canvas, drawn from the
// clock, so a dropped frame never puts the story out of step.
import { flash } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playClink, playSample, playThump } from '../sound'

export const duration = 6800
export const assets = ['/images/trophy-gold.webp', '/sounds/drum-roll.mp3', '/sounds/crowd-roar.mp3', '/sounds/olympic-fanfare.mp3']
export const stage = '#03050f'

const [KICK, GOAL, LIFT, ENGRAVE, ENGRAVED] = [1250, 1620, 2700, 3700, 4700]
// Where the empty plaque is on the picture of the trophy, as fractions of it.
const PLAQUE = { x: 0.137, y: 0.777, w: 0.725, h: 0.158 }
const ADS = 'MERGE AIRLINES   ★   TECH DEBT BANK   ★   OFF-BY-1 INSURANCE   ★   COFFEE.EXE   ★   WORKS ON MY MACHINE   ★   '

const clamp = (n) => Math.max(0, Math.min(1, n))
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
const overshoot = (n) => 1 + 2.4 * (clamp(n) - 1) ** 3 + 1.4 * (clamp(n) - 1) ** 2
// The same "random" number every time for the same i.
const noise = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const FONT = '"Arial Black", Inter, system-ui, sans-serif'

function layer(width, height, ratio, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * ratio)
  canvas.height = Math.ceil(height * ratio)
  const ctx = canvas.getContext('2d')
  ctx.scale(ratio, ratio)
  draw(ctx)
  return canvas
}

function fitFont(ctx, text, size, room) {
  ctx.font = `900 ${size}px ${FONT}`
  const wide = ctx.measureText(text).width
  if (wide > room) ctx.font = `900 ${(size * room) / wide}px ${FONT}`
}

// A long name goes on two lines, split at the space nearest the middle.
function nameLines(name) {
  if (name.length < 14 || !name.includes(' ')) return [name]
  const spaces = [...name].flatMap((c, i) => (c === ' ' ? [i] : []))
  const at = spaces.reduce((best, i) => (Math.abs(i - name.length / 2) < Math.abs(best - name.length / 2) ? i : best))
  return [name.slice(0, at), name.slice(at + 1)]
}

const glow = (inner, outer) =>
  layer(64, 64, 1, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, inner)
    g.addColorStop(0.35, outer)
    g.addColorStop(1, 'transparent')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })

// The stands curve round the pitch: higher, lower and nearer towards the sides of the screen.
function makeStadium(W, H, ratio) {
  const wide = Math.min(1, W / H)
  const bend = (x) => (((x - W / 2) / (W / 2)) ** 2) * wide
  const near = (x) => 1 + bend(x) * 1.1
  const top = (x) => H * (0.34 - 0.2 * bend(x))
  const bottom = (x) => H * (0.6 + 0.1 * bend(x))
  const rowY = (x, r) => bottom(x) + (top(x) - bottom(x)) * r
  const worldH = H * 1.45
  const curve = (c, at) => {
    for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, at(x))
  }
  const band = (c, low, high) => {
    c.beginPath()
    for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, rowY(x, high))
    for (let x = W + 12; x >= -12; x -= 12) c.lineTo(x, rowY(x, low))
    c.closePath()
  }
  const TIERS = [[0.03, 0.3], [0.37, 0.62], [0.69, 0.95]]
  const pitchTop = H * 0.6

  const ground = layer(W, worldH, ratio, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, H * 0.4)
    sky.addColorStop(0, '#050a22')
    sky.addColorStop(1, '#1b2f63')
    c.fillStyle = sky
    c.fillRect(0, 0, W, worldH)
    c.fillStyle = '#fff'
    for (let i = 0; i < 90; i++) {
      c.globalAlpha = noise(i, 3) * 0.7
      c.fillRect(noise(i) * W, noise(i, 2) * H * 0.34, 1.4, 1.4)
    }
    c.globalAlpha = 1
    // Mown stripes and white lines, all running to one vanishing point.
    const vanish = H * 0.42
    const at = (x, depth) => {
      const y = pitchTop + (worldH - pitchTop) * depth
      return [W / 2 + (x * W * (y - vanish)) / (pitchTop - vanish) / 2, y]
    }
    for (let i = 0; i < 12; i++) {
      const [a, b] = [(i / 12) ** 1.7, ((i + 1) / 12) ** 1.7]
      c.fillStyle = i % 2 ? '#17843a' : '#1f9a47'
      c.fillRect(0, at(0, a)[1], W, at(0, b)[1] - at(0, a)[1] + 1)
    }
    c.strokeStyle = '#eafff0cc'
    c.lineWidth = Math.max(1.5, H / 300)
    const line = (...points) => {
      c.beginPath()
      points.forEach(([x, d]) => c.lineTo(...at(x, d)))
      c.stroke()
    }
    const box = Math.min(0.62, (0.55 * H) / W)
    line([-3, 0.012], [3, 0.012])
    line([-box, 0.012], [-box, 0.12], [box, 0.12], [box, 0.012])
    line([-box * 0.55, 0.012], [-box * 0.55, 0.05], [box * 0.55, 0.05], [box * 0.55, 0.012])
    const shade = c.createRadialGradient(W / 2, H * 0.85, 0, W / 2, H * 0.85, Math.max(W, H) * 0.7)
    shade.addColorStop(0, 'transparent')
    shade.addColorStop(1, '#00140bcc')
    c.fillStyle = shade
    c.fillRect(0, pitchTop, W, worldH)

    c.fillStyle = '#080d1f'
    band(c, 0, 1.03)
    c.fill()
    TIERS.forEach(([low, high], i) => {
      c.fillStyle = ['#18213f', '#141c38', '#10172f'][i]
      band(c, low, high)
      c.fill()
    })
    // The lip of the roof, with its rows of lamps.
    c.beginPath()
    curve(c, (x) => top(x) - H * 0.052 * near(x))
    for (let x = W + 12; x >= -12; x -= 12) c.lineTo(x, top(x) + H * 0.004)
    c.fillStyle = '#0b1024'
    c.fill()
    c.beginPath()
    curve(c, (x) => top(x) - H * 0.052 * near(x))
    c.strokeStyle = '#4b5f9c'
    c.lineWidth = 2
    c.stroke()
  })

  // Thousands of fans, in two groups that jump in turn.
  const shirts = ['#ffd166', '#ffd166', '#ffe9b0', '#ff5d5d', '#4cc9f0', '#f4f6ff', '#f4f6ff', '#ff9f1c', '#7a86c8']
  const seats = []
  const step = Math.max(3.6, Math.min(W, H) / 150)
  for (const [low, high] of TIERS) {
    for (let r = low + 0.014; r < high; r += (step * 0.95) / (H * 0.27)) {
      for (let x = -5; x < W + 5; x += step * near(x)) {
        const i = seats.length
        seats.push({ x: x + (noise(i) - 0.5) * step * 0.7, y: rowY(x, r) + (noise(i, 2) - 0.5) * step * 0.5, size: step * near(x) * 0.42, i })
      }
    }
  }
  const crowd = [0, 1].map((group) =>
    layer(W, H * 0.75, ratio, (c) => {
      for (const { x, y, size, i } of seats) {
        if (i % 2 !== group || noise(i, 4) < 0.06) continue
        c.globalAlpha = 0.6 + noise(i, 5) * 0.4
        c.fillStyle = shirts[Math.floor(noise(i, 6) * shirts.length)]
        c.beginPath()
        c.ellipse(x, y + size * 0.9, size * 0.95, size, 0, 0, 7)
        c.fill()
        c.fillStyle = ['#f2c9a5', '#c98f66', '#8a5a3c', '#e8b48c'][Math.floor(noise(i, 7) * 4)]
        c.beginPath()
        c.arc(x, y - size * 0.35, size * 0.6, 0, 7)
        c.fill()
      }
    }),
  )
  return { ground, crowd, seats, near, top, rowY, pitchTop, worldH }
}

// Raised arms and heads right in front of the camera, dark against the light.
function drawArm(c, x, y, size, lean, spread) {
  c.save()
  c.translate(x, y)
  c.rotate(lean)
  c.scale(size, size)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  // Once in gold and once in black, a little to one side, for light along the edge.
  for (const [color, dx] of [['#ffc65c', 0], ['#0a0c18', 0.022]]) {
    c.translate(dx, dx)
    c.fillStyle = c.strokeStyle = color
    c.beginPath()
    c.moveTo(-0.1, 0.1)
    c.bezierCurveTo(-0.14, 0.4, -0.22, 0.9, -0.26, 1.6)
    c.lineTo(0.28, 1.6)
    c.bezierCurveTo(0.24, 0.9, 0.14, 0.4, 0.1, 0.1)
    c.fill()
    c.beginPath()
    c.ellipse(0, -0.03, 0.145, 0.19, 0, 0, 7)
    c.fill()
    const finger = (fromX, fromY, toX, toY, thick) => {
      c.lineWidth = thick
      c.beginPath()
      c.moveTo(fromX, fromY)
      c.quadraticCurveTo((fromX + toX) / 2 + toX * 0.1, (fromY + toY) / 2, toX, toY)
      c.stroke()
    }
    finger(-0.1, -0.13, -0.12 - spread, -0.36, 0.068)
    finger(-0.035, -0.16, -0.04 - spread * 0.3, -0.43, 0.072)
    finger(0.035, -0.16, 0.045 + spread * 0.3, -0.41, 0.072)
    finger(0.1, -0.12, 0.115 + spread, -0.33, 0.064)
    finger(0.11, 0.06, 0.25 + spread * 0.5, -0.1, 0.076)
  }
  c.restore()
}

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const reduced = prefersReducedMotion()
  const W = window.innerWidth
  const H = window.innerHeight
  // One unit for everything in front, so a narrow phone gets a smaller cup and not a cropped one.
  const U = Math.min(H, W * 1.62)
  const ratio = Math.min(window.devicePixelRatio || 1, 2, 2000 / Math.max(W, H))

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(W * ratio)
  canvas.height = Math.round(H * ratio)
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:39'
  const ctx = canvas.getContext('2d')
  canvas.animate([{ opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, canvas, duration)

  const cup = new Image()
  cup.src = assets[0]
  const cupW = U * 0.72
  const cupH = (cupW * 1020) / 960
  const stadium = makeStadium(W, H, ratio)
  const { near, top, pitchTop } = stadium
  const lamp = glow('#ffffff', '#cfe0ff88')
  const gold = glow('#fff3c4', '#ffb52e77')
  const flame = [glow('#fffbe0', '#ffd23caa'), glow('#ffd23c', '#ff8a00aa'), glow('#ff7a00', '#d42a0099')]
  const phones = stadium.seats.filter(({ i }) => noise(i, 8) < 0.075)
  const shine = layer(cupW, cupH, ratio, () => {})

  const sideCount = Math.ceil(W / U / 0.17) + 2
  // Two rows of heads and shoulders, lower in the middle so the hands on the cup show.
  const fans = layer(W, U * 0.5, ratio, (c) => {
    c.filter = `blur(${U / 380}px)`
    for (const [row, body, edge] of [[0, '#161a30', '#5a4632'], [1, '#05070f', '#b87a2a']]) {
      const count = Math.ceil(W / (U * 0.165)) + 1
      for (let i = 0; i <= count; i++) {
        const x = (i + (row ? 0 : 0.5) + (noise(i, row) - 0.5) * 0.35) * U * 0.165 - U * 0.05
        const size = U * (0.062 + noise(i, 2 + row) * 0.014)
        const dip = Math.exp(-(((x - W / 2) / (cupW * 0.55)) ** 4)) * U * 0.05
        const y = U * (0.33 + row * 0.055 + noise(i, 4 + row) * 0.03) + dip
        for (const [color, d] of [[edge, 0], [body, U * 0.003]]) {
          c.fillStyle = color
          c.beginPath()
          c.ellipse(x + d, y + d, size * 0.52, size * 0.66, 0, 0, 7)
          c.fill()
          c.beginPath()
          c.roundRect(x - size * 1.15 + d, y + size * 0.78 + d, size * 2.3, size * 4, size * 0.75)
          c.fill()
        }
        c.fillRect(x - size * 0.27, y + size * 0.4, size * 0.54, size * 0.6)
      }
    }
  })

  // Gold paper at every distance: small and slow far off, big, blurred and fast close to us.
  const papers = Array.from({ length: Math.round(150 + Math.min(110, W / 12)) }, (_, i) => {
    const close = noise(i, 1) ** 3
    return {
      close,
      x: noise(i, 2),
      size: U * (0.006 + close * 0.042),
      speed: H * (0.00016 + close * 0.00042),
      wait: LIFT + 200 + noise(i, 3) * 2600,
      spin: 0.004 + noise(i, 4) * 0.007,
      color: i % 5,
      phase: noise(i, 5) * 7,
      strip: i % 4 === 0,
    }
  })
  const paperArt = ['#ffd84d', '#f5a70f', '#fff1b8', '#ffc21f', '#ffffff'].map((color) =>
    [0, 0.07, 0.16].map((blur) =>
      layer(48, 48, 1, (c) => {
        if (blur) c.filter = `blur(${blur * 24}px)`
        c.fillStyle = color
        c.fillRect(12, 12, 24, 24)
      }),
    ),
  )
  const drawPapers = (t, wanted) => {
    papers.forEach((p) => {
      const age = t - p.wait
      if (age < 0 || !wanted(p.close)) return
      const y = ((age * p.speed) % (H * 1.2)) - H * 0.1
      const x = p.x * W * 1.1 - W * 0.05 + Math.sin(t * 0.0016 + p.phase) * p.size * 2.2
      ctx.save()
      ctx.globalAlpha = p.close > 0.5 ? 0.78 : 1
      ctx.translate(x, y)
      ctx.rotate(p.phase + t * p.spin * 0.35)
      ctx.scale(p.strip ? 0.45 : 1, Math.cos(t * p.spin + p.phase) * (p.strip ? 1.9 : 0.8))
      const art = paperArt[p.color][p.close > 0.55 ? 2 : p.close > 0.25 ? 1 : 0]
      ctx.drawImage(art, -p.size, -p.size, p.size * 2, p.size * 2)
      ctx.restore()
    })
    ctx.globalAlpha = 1
  }
  // Two cannons, one each side, throw the first of it up past the cup.
  const drawCannons = (t) => {
    const age = (t - LIFT - 350) / 1000
    if (age < 0 || age > 3) return
    for (let i = 0; i < 150; i++) {
      const side = i % 2 ? 1 : -1
      const slow = 1 - Math.exp(-2.6 * age)
      const x = W / 2 + side * (W * 0.53 - noise(i, 1) * W * 0.5 * slow)
      const y = H * 1.02 - (0.35 + noise(i, 2) * 0.95) * H * slow + H * 0.16 * age * age
      const size = U * (0.007 + noise(i, 3) * 0.011)
      ctx.save()
      ctx.globalAlpha = clamp(3 - age)
      ctx.translate(x, y)
      ctx.rotate(i + age * 5)
      ctx.scale(1, Math.cos(age * 9 + i))
      ctx.drawImage(paperArt[i % 5][0], -size, -size, size * 2, size * 2)
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }

  const drawCrowd = (t, light) => {
    const cheering = smooth((t - GOAL) / 150)
    const slice = Math.max(8, W / 90)
    // The wave goes round once while the name is cut, and again when it is done.
    const wave = [ENGRAVE - 400, ENGRAVED + 100].map((at) => (t - at) / 1150)
    stadium.crowd.forEach((art, group) => {
      const jump = Math.abs(Math.sin(t / 150 + group * 1.6)) * H * 0.006 * cheering
      ctx.globalAlpha = 0.24 + 0.76 * light
      for (let x = 0; x < W; x += slice) {
        const swell = wave.reduce((sum, w) => sum + (w > -0.3 && w < 1.3 ? Math.exp(-((((x / W) - w) / 0.09) ** 2)) : 0), 0)
        const width = Math.min(slice, W - x)
        const from = [Math.round(x * ratio), 0, Math.ceil(width * ratio), art.height]
        const lift = (jump + swell * H * 0.02) * near(x)
        ctx.drawImage(art, ...from, x, -lift, width + 0.5, H * 0.75)
        if (swell > 0.08) {
          ctx.globalCompositeOperation = 'lighter'
          ctx.globalAlpha = swell * 0.75
          ctx.drawImage(art, ...from, x, -lift, width + 0.5, H * 0.75)
          ctx.globalCompositeOperation = 'source-over'
          ctx.globalAlpha = 0.24 + 0.76 * light
        }
      }
    })
    ctx.globalCompositeOperation = 'lighter'
    // Phone lights glimmer all the time; cameras go off all over once there's a goal.
    for (const { x, y, size, i } of phones) {
      const glimmer = 0.35 + 0.65 * Math.abs(Math.sin(t / 700 + i))
      const beat = Math.floor(t / 130)
      const snap = t > GOAL && noise(i + beat * 7, 9) < 0.03
      const r = snap ? size * 7 : size * 1.9
      ctx.globalAlpha = snap ? 1 : glimmer * (0.95 - 0.35 * light)
      ctx.drawImage(lamp, x - r, y - r, r * 2, r * 2)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  // The lit strip of adverts between the stand and the grass, bent with the stand.
  const adH = H * 0.03
  let adsW = 0
  const ads = layer(2400, adH, ratio, (c) => {
    c.font = `900 ${adH * 0.72}px ${FONT}`
    adsW = Math.min(2400, c.measureText(ADS).width)
    c.fillStyle = '#10226b'
    c.fillRect(0, 0, 2400, adH)
    c.fillStyle = '#ffe07a'
    c.textBaseline = 'middle'
    c.fillText(ADS, 0, adH * 0.55)
  })
  const drawAds = (t, light) => {
    ctx.globalAlpha = 0.45 + 0.55 * light
    const slice = 6
    let along = t * 0.03
    for (let x = 0; x < W; x += slice) {
      const big = near(x)
      const y = stadium.rowY(x, 0) - adH * 0.2
      const sx = Math.min(along % adsW, adsW - slice)
      ctx.drawImage(ads, sx * ratio, 0, (slice / big) * ratio, ads.height, x, y, slice + 0.6, adH * big)
      along += slice / big
    }
    ctx.globalAlpha = 1
  }

  const drawLights = (t, light) => {
    ctx.globalCompositeOperation = 'lighter'
    const count = Math.max(8, Math.round(W / 75))
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count) * W
      const y = top(x) - H * 0.026 * near(x)
      const r = H * (0.014 + 0.04 * light) * near(x)
      ctx.globalAlpha = 0.25 + 0.75 * light
      ctx.drawImage(lamp, x - r * 1.3, y - r, r * 2.6, r * 2)
    }
    // Long beams that cross over the pitch.
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1
      const x = W / 2 + side * W * (0.5 - Math.floor(i / 2) * 0.13)
      const y = top(x) - H * 0.02
      const aim = Math.atan2(H * 0.75, -side * W * (0.34 - i * 0.035)) + Math.sin(t / 900 + i * 2) * 0.09
      const long = Math.hypot(W, H) * 0.75
      const beam = ctx.createRadialGradient(x, y, 0, x, y, long)
      beam.addColorStop(0, '#dfeaff66')
      beam.addColorStop(0.4, '#c4d8ff22')
      beam.addColorStop(1, 'transparent')
      ctx.globalAlpha = light * 0.75
      ctx.fillStyle = beam
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(aim - 0.07) * long, y + Math.sin(aim - 0.07) * long)
      ctx.lineTo(x + Math.cos(aim + 0.07) * long, y + Math.sin(aim + 0.07) * long)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  const board = { w: Math.min(W * 0.92, H * 0.92), h: H * 0.27 }
  if (board.w < board.h * 1.7) board.h = board.w / 1.7
  board.x = (W - board.w) / 2
  board.y = H * 0.325 - board.h
  const drawBoard = (t, tilt) => {
    const { x, w, h } = board
    // Winched up out of the way before the cup comes.
    const y = board.y - tilt * H * 0.2
    const scored = t > GOAL
    ctx.strokeStyle = '#56638f'
    ctx.lineWidth = 3
    ctx.beginPath()
    for (const side of [0.2, 0.8]) {
      ctx.moveTo(x + w * side, y)
      ctx.lineTo(x + w * side, -H)
    }
    ctx.stroke()
    ctx.fillStyle = '#232c4d'
    ctx.fillRect(x - h * 0.04, y - h * 0.04, w + h * 0.08, h * 1.08)
    ctx.fillStyle = '#050818'
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = scored ? '#ffce3a' : '#23398f'
    ctx.fillRect(x, y, w, h * 0.2)
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillStyle = scored ? '#231500' : '#fff'
    fitFont(ctx, 'STAND-UP CUP FINAL', h * 0.12, w * 0.6)
    ctx.fillText('STAND-UP CUP FINAL', x + w * 0.03, y + h * 0.108)
    ctx.textAlign = 'right'
    ctx.fillText(scored ? 'FULL TIME' : `90+4:${String(56 + Math.floor(t / 420)).padStart(2, '0')}`, x + w * 0.97, y + h * 0.108)
    const pop = scored ? 1 + 0.5 * (1 - clamp((t - GOAL) / 350)) : 1
    ;[[name, scored ? '1' : '0', 0.375, scored ? '#ffe07a' : '#fff'], ['MONDAY', '0', 0.635, scored ? '#7583ad' : '#fff']].forEach(([team, score, row, color], i) => {
      ctx.fillStyle = color
      ctx.textAlign = 'left'
      fitFont(ctx, team, h * 0.23, w * 0.78)
      ctx.fillText(team, x + w * 0.03, y + h * row)
      ctx.textAlign = 'center'
      ctx.font = `900 ${h * 0.25 * (i ? 1 : pop)}px ${FONT}`
      ctx.fillText(score, x + w * 0.92, y + h * row)
    })
    ctx.fillStyle = scored ? '#58e07f' : '#8fa6ff'
    ctx.textAlign = 'center'
    const news = scored ? "GOAL! 90+5' — UPDATE UNDER 2 MINUTES" : 'LAST KICK OF THE MATCH…'
    fitFont(ctx, news, h * 0.105, w * 0.94)
    ctx.fillText(news, x + w / 2, y + h * 0.87)
    // The dots of an LED screen.
    ctx.fillStyle = '#00000038'
    for (let row = 0; row < h; row += 3) ctx.fillRect(x, y + row, w, 1)
  }

  const goal = { w: U * 0.34, h: U * 0.125 }
  const drawGoal = (t) => {
    const x = W / 2 - goal.w / 2
    const y = pitchTop + H * 0.012
    // The net bulges where the ball goes in, high on the right.
    const hit = t > GOAL - 30 ? Math.exp(-(t - GOAL + 30) / 420) * Math.cos((t - GOAL + 30) / 90) : 0
    const net = (u, v) => {
      const pull = hit * U * 0.028 * Math.exp(-(((u - 0.82) / 0.2) ** 2) - ((v - 0.72) / 0.35) ** 2)
      return [x + goal.w * (0.04 + u * 0.92) + pull, y - goal.h * (0.06 + v * 0.9) - pull]
    }
    ctx.strokeStyle = '#ffffff66'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 0; i <= 22; i++) for (let k = 0; k <= 8; k++) ctx[k ? 'lineTo' : 'moveTo'](...net(i / 22, k / 8))
    for (let k = 0; k <= 8; k++) for (let i = 0; i <= 22; i++) ctx[i ? 'lineTo' : 'moveTo'](...net(i / 22, k / 8))
    ctx.stroke()
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = Math.max(3, U * 0.007)
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x, y - goal.h)
    ctx.lineTo(x + goal.w, y - goal.h)
    ctx.lineTo(x + goal.w, y)
    ctx.stroke()
  }
  const drawBall = (t) => {
    const flight = clamp((t - KICK) / (GOAL - KICK))
    const place = (f) => {
      const drop = f >= 1 ? Math.min(1, ((t - GOAL) / 480) ** 2) : 0
      return {
        x: W / 2 + goal.w * 0.31 * f ** 0.8,
        y: H * 0.86 + (pitchTop - goal.h * 0.72 - H * 0.86) * f - Math.sin(f * Math.PI) * H * 0.07 + drop * goal.h * 0.72,
        r: U * (0.036 - 0.021 * f ** 0.6),
      }
    }
    if (flight > 0 && flight < 1) {
      ctx.fillStyle = '#ffffff'
      for (let k = 1; k < 9; k++) {
        const ghost = place(Math.max(0, flight - k * 0.035))
        ctx.globalAlpha = 0.28 * (1 - k / 9)
        ctx.beginPath()
        ctx.arc(ghost.x, ghost.y, ghost.r * 0.9, 0, 7)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }
    const { x, y, r } = place(flight)
    if (!flight) {
      ctx.fillStyle = '#00000066'
      ctx.beginPath()
      ctx.ellipse(x, y + r * 0.95, r * 1.2, r * 0.3, 0, 0, 7)
      ctx.fill()
    }
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, 7)
    ctx.clip()
    const skin = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.1)
    skin.addColorStop(0, '#fff')
    skin.addColorStop(0.65, '#dfe5f2')
    skin.addColorStop(1, '#8591b3')
    ctx.fillStyle = skin
    ctx.fillRect(-r, -r, r * 2, r * 2)
    ctx.rotate(0.3 + flight * 9)
    ctx.fillStyle = ctx.strokeStyle = '#161a2b'
    ctx.lineWidth = r * 0.06
    for (let p = 0; p < 6; p++) {
      // One patch in the middle and five round the edge, joined by seams.
      const around = (p * Math.PI * 2) / 5
      const [px, py, size] = p < 5 ? [Math.cos(around) * r * 0.92, Math.sin(around) * r * 0.92, 0.34] : [0, 0, 0.36]
      ctx.beginPath()
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5 + (p < 5 ? around + Math.PI : 0)
        ctx.lineTo(px + Math.cos(a) * r * size, py + Math.sin(a) * r * size)
      }
      ctx.closePath()
      ctx.fill()
      if (p === 5) continue
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(px, py)
      ctx.stroke()
    }
    ctx.restore()
  }

  // A ring of flame jets round the cup, each worked out from when its sparks left the ground.
  const jets = Array.from({ length: 10 }, (_, i) => {
    const angle = Math.PI * (0.94 + (i / 9) * 1.12)
    return { x: W / 2 + Math.cos(angle) * W * 0.45, y: H * 0.8 + Math.sin(angle) * H * 0.2, big: 0.72 + 0.4 * (1 + Math.sin(angle)), i }
  })
  const jetPower = (t, i) => {
    const burst = (at, long) => smooth((t - at) / 120) * (1 - smooth((t - at - long) / 350))
    return Math.min(1, burst(LIFT + 330 + Math.abs(i - 4.5) * 45, 900) + burst(ENGRAVED + Math.abs(i - 4.5) * 60, 1100))
  }
  const drawJets = (t) => {
    // The orange body is painted over the grass and only the heart is added as light:
    // added light on green grass comes out lime.
    for (const [heart, art] of [[0, flame[2]], [0, flame[1]], [1, flame[0]]]) {
      ctx.globalCompositeOperation = heart ? 'lighter' : 'source-over'
      const wide = art === flame[2] ? 1.35 : heart ? 0.5 : 0.9
      const tall = art === flame[2] ? 1.12 : heart ? 0.6 : 0.9
      for (const { x, y, big, i } of jets) {
        for (let k = 0; k < 24; k++) {
          const life = 620
          const age = (t + k * (life / 24) + i * 71) % life
          const power = jetPower(t - age, i)
          if (power < 0.03) continue
          const f = age / life
          const high = H * 0.36 * big * tall * power * (1 - (1 - f) ** 1.8)
          const r = Math.min(U, W) * big * wide * (0.022 + 0.055 * f) * (1 - f * 0.4)
          const drift = Math.sin(k * 2.4 + t / 110 + f * 5) * r * 0.7 * f
          ctx.globalAlpha = (1 - f) ** 0.6 * 0.85
          ctx.drawImage(art, x - r + drift, y - high - r * 1.5, r * 2, r * 3)
        }
        const pool = jetPower(t, i) * Math.min(U, W) * 0.16 * big * wide
        ctx.globalAlpha = 0.4
        ctx.drawImage(art, x - pool, y - pool * 0.25, pool * 2, pool * 0.5)
      }
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  const lines = nameLines(name)
  const letters = lines.join('').length
  const drawEngraving = (t, x, y) => {
    const p = { x: x + PLAQUE.x * cupW, y: y + PLAQUE.y * cupH, w: PLAQUE.w * cupW, h: PLAQUE.h * cupH }
    const metal = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + p.h)
    ;['#c98a1e', '#ffe08a', '#d99a2b', '#fff0b3', '#c98a1e'].forEach((c, i) => metal.addColorStop(i / 4, c))
    ctx.fillStyle = metal
    ctx.fillRect(p.x, p.y, p.w, p.h)
    const cut = (text, tx, ty) => {
      ctx.fillStyle = '#fff6cf'
      ctx.fillText(text, tx + 0.8, ty + 1.4)
      ctx.fillStyle = '#3a1c00'
      ctx.fillText(text, tx, ty)
    }
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    fitFont(ctx, 'STAND-UP WORLD CHAMPION', p.h * 0.17, p.w * 0.9)
    cut('STAND-UP WORLD CHAMPION', p.x + p.w / 2, p.y + p.h * 0.16)
    ctx.textAlign = 'left'
    let left = clamp((t - ENGRAVE) / (ENGRAVED - ENGRAVE)) * letters
    const longest = lines.reduce((a, b) => (a.length >= b.length ? a : b))
    let tip = null
    lines.forEach((text, i) => {
      if (left <= 0) return
      fitFont(ctx, longest, p.h * (lines.length > 1 ? 0.36 : 0.62), p.w * 0.92)
      const from = p.x + (p.w - ctx.measureText(text).width) / 2
      const middle = p.y + p.h * (lines.length > 1 ? 0.45 + i * 0.35 : 0.62)
      const shown = text.slice(0, Math.ceil(left))
      cut(shown, from, middle)
      if (left < text.length) tip = [from + ctx.measureText(shown).width, middle]
      left -= text.length
    })
    if (!tip || t > ENGRAVED) return
    // Sparks fly from the letter being cut.
    ctx.globalCompositeOperation = 'lighter'
    const r = U * (0.03 + 0.012 * Math.sin(t / 17))
    ctx.drawImage(gold, tip[0] - r, tip[1] - r, r * 2, r * 2)
    ctx.strokeStyle = '#fff0b8'
    ctx.lineWidth = Math.max(1.5, U / 420)
    ctx.beginPath()
    for (let k = 0; k < 16; k++) {
      const f = ((t / 260 + k / 16) % 1) * U * 0.09
      const angle = -Math.PI * (0.05 + 0.9 * noise(k, Math.floor(t / 260 + k / 16)))
      const [sx, sy] = [tip[0] + Math.cos(angle) * f, tip[1] + Math.sin(angle) * f + (f * f) / (U * 0.12)]
      ctx.moveTo(sx, sy)
      ctx.lineTo(sx - Math.cos(angle) * U * 0.012, sy - Math.sin(angle) * U * 0.012)
    }
    ctx.stroke()
    ctx.globalCompositeOperation = 'source-over'
  }

  const drawStar = (x, y, size, turn) => {
    if (size <= 0) return
    ctx.save()
    ctx.translate(x, y)
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(lamp, -size * 0.7, -size * 0.7, size * 1.4, size * 1.4)
    ctx.rotate(turn)
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? size * 0.09 : size
      ctx.lineTo(Math.cos((k * Math.PI) / 4) * r, Math.sin((k * Math.PI) / 4) * r)
    }
    ctx.fill()
    ctx.restore()
  }

  const drawCup = (t) => {
    const up = overshoot((t - LIFT) / 750)
    // Held up by the crowd, so it goes up and down with their cheering.
    const pump = t > LIFT + 750 ? Math.abs(Math.sin((t - LIFT - 750) / 210)) * U * 0.014 : 0
    const x = W / 2 - cupW / 2
    const y = H - U * 0.16 - cupH + (1 - up) * (cupH + U * 0.3) - pump

    ctx.globalCompositeOperation = 'lighter'
    const middle = y + cupH * 0.36
    ctx.globalAlpha = 0.5 * clamp(up)
    const halo = U * 0.75
    ctx.drawImage(gold, W / 2 - halo, middle - halo, halo * 2, halo * 2)
    ctx.fillStyle = '#ffd97a'
    ctx.globalAlpha = 0.1 * clamp(up)
    for (let i = 0; i < 14; i++) {
      const angle = (i * Math.PI) / 7 + t / 3800
      const long = Math.max(W, H)
      ctx.beginPath()
      ctx.moveTo(W / 2, middle)
      ctx.lineTo(W / 2 + Math.cos(angle) * long, middle + Math.sin(angle) * long)
      ctx.lineTo(W / 2 + Math.cos(angle + 0.2) * long, middle + Math.sin(angle + 0.2) * long)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'

    if (cup.complete && cup.naturalWidth) {
      ctx.drawImage(cup, x, y, cupW, cupH)
      drawEngraving(t, x, y)
      // A band of light slides over the gold, once on the way up and once when the name is done.
      const slide = [LIFT + 450, ENGRAVED + 80].map((at) => (t - at) / 750).find((f) => f > 0 && f < 1)
      if (slide) {
        const c = shine.getContext('2d')
        c.globalCompositeOperation = 'copy'
        c.drawImage(cup, 0, 0, cupW, cupH)
        c.globalCompositeOperation = 'source-in'
        const at = -cupW * 0.4 + slide * cupW * 1.8
        const band = c.createLinearGradient(at, 0, at + cupW * 0.22, cupW * 0.09)
        band.addColorStop(0, '#fff0')
        band.addColorStop(0.5, '#fffbe688')
        band.addColorStop(1, '#fff0')
        c.fillStyle = band
        c.fillRect(0, 0, cupW, cupH)
        ctx.globalCompositeOperation = 'lighter'
        ctx.drawImage(shine, x, y, cupW, cupH)
        ctx.globalCompositeOperation = 'source-over'
      }
    }
    ;[[0.29, 0.05, LIFT + 900], [0.72, 0.3, LIFT + 1500], [0.17, 0.12, ENGRAVED - 250], [0.83, 0.79, ENGRAVED + 250], [0.36, 0.13, ENGRAVED + 550], [0.86, 0.11, ENGRAVED + 1000]].forEach(([sx, sy, at]) => {
      const f = (t - at) / 650
      if (f > 0 && f < 1) drawStar(x + sx * cupW, y + sy * cupH, Math.sin(f * Math.PI) * U * 0.085, f * 1.2)
    })

    // The hands that hold it, under its bottom edge.
    const edge = y + cupH
    for (const [place, lean] of [[0.09, 0.16], [0.3, 0.06], [0.5, -0.02], [0.71, -0.07], [0.91, -0.17]])
      drawArm(ctx, x + place * cupW, edge + U * 0.035, U * 0.15, lean, 0.04)
  }

  const drawFans = (t) => {
    const come = smooth((t - LIFT + 250) / 600)
    if (!come) return
    const down = (1 - come) * U * 0.45
    // Arms at the sides only: the middle is for the cup.
    for (let i = 0; i < sideCount * 2; i++) {
      const side = i % 2 ? 1 : -1
      const out = cupW * 0.56 + Math.floor(i / 2) * U * 0.115 + noise(i, 2) * U * 0.03
      const wave = Math.sin(t / 190 + i * 1.7)
      const size = U * (0.15 + noise(i, 3) * 0.05)
      drawArm(ctx, W / 2 + side * out, H - U * (0.16 + noise(i, 4) * 0.08) + down - Math.abs(wave) * U * 0.02, size, -side * 0.08 + wave * 0.14, 0.07)
    }
    ctx.drawImage(fans, 0, H - U * 0.42 + down - Math.abs(Math.sin(t / 210)) * U * 0.008, W, U * 0.5)
  }

  const draw = (t) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.globalAlpha = 1
    const light = 0.12 + 0.88 * smooth((t - GOAL) / 120)
    // The camera creeps in on the last kick, jolts at the goal, then tips down for the cup.
    const tilt = smooth((t - LIFT + 250) / 800)
    const zoom = 1 + 0.07 * smooth(t / GOAL) - 0.03 * tilt
    const jolt = t > GOAL ? Math.exp(-(t - GOAL) / 160) * Math.sin(t / 16) * U * 0.008 : 0
    ctx.save()
    ctx.translate(W / 2, H * 0.45 + jolt)
    ctx.scale(zoom, zoom)
    ctx.translate(-W / 2, -H * 0.45 - tilt * H * 0.24)
    ctx.drawImage(stadium.ground, 0, 0, W, stadium.worldH)
    if (light < 1) {
      ctx.fillStyle = `rgba(3, 5, 20, ${0.62 * (1 - light)})`
      ctx.fillRect(0, 0, W, stadium.worldH)
    }
    drawCrowd(t, light)
    drawAds(t, light)
    drawLights(t, light)
    drawBoard(t, tilt)
    if (t < GOAL) {
      // Before the goal the only light on the grass is on the ball.
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = 0.5
      ctx.drawImage(lamp, W / 2 - U * 0.3, H * 0.86 - U * 0.09, U * 0.6, U * 0.2)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }
    drawGoal(t)
    drawBall(t)
    ctx.restore()
    if (tilt) {
      // The house lights go down a little, so the gold and the fire are the brightest things.
      const dusk = ctx.createRadialGradient(W / 2, H * 0.4, U * 0.2, W / 2, H * 0.4, Math.max(W, H) * 0.7)
      dusk.addColorStop(0, '#0a0c2438')
      dusk.addColorStop(1, '#050618a8')
      ctx.globalAlpha = tilt
      ctx.fillStyle = dusk
      ctx.fillRect(0, 0, W, H)
      ctx.globalAlpha = 1
    }

    if (t < LIFT - 250) return
    drawJets(t)
    drawPapers(t, (close) => close < 0.12)
    drawCup(t)
    drawFans(t)
    drawCannons(t)
    drawPapers(t, (close) => close >= 0.12)
  }

  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    const t = Math.max(0, now - began)
    // Reduced motion gets three still pictures: the last kick, the score, the cup.
    draw(reduced ? (t < GOAL ? 700 : t < LIFT ? GOAL + 500 : ENGRAVED + 950) : t)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  // The drum roll swells from two seconds in, and has to stop on the goal.
  playSample('/sounds/drum-roll.mp3', { start: 2, maxDuration: GOAL })
  later(playThump, KICK)
  later(() => {
    playSample('/sounds/crowd-roar.mp3')
    if (!reduced) flash(container, { color: '#fff3cf80', duration: 350 })
  }, GOAL)
  // The fanfare's big chord is 3.4 seconds in; this puts it on the last letter of the name.
  later(() => playSample('/sounds/olympic-fanfare.mp3', { start: 3.4 - (ENGRAVED - LIFT) / 1000, maxDuration: duration - LIFT }), LIFT)
  later(() => {
    playClink()
    playSample('/sounds/crowd-roar.mp3', { volume: 0.6, maxDuration: duration - ENGRAVED })
  }, ENGRAVED)
}
