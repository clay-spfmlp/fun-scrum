// The last level of an old shooter: the winner's ship against Legacy Code, last touched in 2009.
// It scrolls sideways on a wide screen and upwards on a phone, so the fight always fills the screen.
import { flash, screenShake } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playPew, playPowerUp, playRumble, playSample, playSiren, playThump } from '../sound'

const BOSS = '/images/boss.webp'
const VICTORY = '/sounds/8bit-boss-victory.mp3'

export const duration = 7400
export const assets = [BOSS, VICTORY]
export const stage = '#0b0230'

// The story, in ms.
const ENTER = 1500
const FIGHT = 2100
const TESTS = 2750
const DOCS = 3600
const DEAD = 4900
const CLEAR = 5350

const INK = '#160726'
const FONT = '"Arial Black", Impact, system-ui, sans-serif'
const GOLD = ['#fff6c2', '#ffe066', '#ffb703']
const WORDS = ['GOTO', 'IE6', 'VB6', 'SOAP', 'FTP']

const clamp = (n) => Math.max(0, Math.min(1, n))
const span = (t, from, to) => clamp((t - from) / (to - from))
const mix = (a, b, p) => a + (b - a) * p
// Looks random, but is the same every time.
const noise = (n) => Math.abs(Math.sin(n * 127.1 + 3) * 43758.5) % 1

function layer(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width))
  canvas.height = Math.max(1, Math.ceil(height))
  draw(canvas.getContext('2d'))
  return canvas
}

function disc(ctx, x, y, r, fill) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0, r), 0, 7)
  ctx.fill()
}

function shape(ctx, points, fill) {
  ctx.fillStyle = fill
  ctx.beginPath()
  points.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  ctx.fill()
}

// Outlined lettering with hard pixel edges, made once and kept as a picture.
function letterer() {
  const made = new Map()
  const ruler = document.createElement('canvas').getContext('2d')
  return (text, size, colors, room) => {
    const key = [text, size, colors, room].join('|')
    if (!made.has(key)) {
      ruler.font = `900 ${size}px ${FONT}`
      const px = Math.max(7, Math.floor(size * Math.min(1, (room - 6) / ruler.measureText(text).width)))
      ruler.font = `900 ${px}px ${FONT}`
      const edge = px > 20 ? 3 : 2
      const art = layer(ruler.measureText(text).width + edge * 2, px * 1.2 + edge * 2, (ctx) => {
        ctx.font = ruler.font
        ctx.textBaseline = 'middle'
        ctx.lineJoin = 'round'
        const y = ctx.canvas.height / 2
        ctx.lineWidth = edge * 2
        ctx.strokeStyle = INK
        ctx.strokeText(text, edge, y)
        const paint = ctx.createLinearGradient(0, y - px * 0.4, 0, y + px * 0.4)
        colors.forEach((color, i) => {
          paint.addColorStop(i / colors.length, color)
          paint.addColorStop((i + 1) / colors.length, color)
        })
        ctx.fillStyle = paint
        ctx.fillText(text, edge, y)
        const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
        for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 110 ? 255 : 0
        ctx.putImageData(image, 0, 0)
      })
      made.set(key, art)
    }
    return made.get(key)
  }
}

// Seen from above and pointing right; the phone turns it to point up.
const drawShip = (ctx) => {
  ctx.translate(34, 26)
  for (const [grow, wing, trim, hull, light] of [[2, INK, INK, INK, INK], [0, '#3a86ff', '#ffb703', '#cfd9ee', '#ffffff']]) {
    ctx.lineJoin = 'round'
    for (const side of [-1, 1]) {
      const part = (points, fill) => {
        const placed = points.map(([x, y]) => [x, y * side])
        shape(ctx, placed, fill)
        ctx.strokeStyle = fill
        ctx.lineWidth = grow * 2
        if (grow) ctx.stroke()
      }
      part([[-24, 3], [-24, 11], [-14, 8], [-12, 3]], trim)
      part([[8, 4], [-8, 22], [-18, 22], [-14, 4]], wing)
      part([[-8, 22], [-18, 22], [-17, 18], [-4, 18]], trim)
      part([[8, 19], [-12, 19], [-12, 16], [8, 16]], hull)
      part([[31, 0], [16, 5], [-20, 7], [-24, 0]], hull)
      part([[31, 0], [16, 2], [-20, 3], [-24, 0]], light)
    }
  }
  ctx.fillStyle = '#5a189a'
  ctx.beginPath()
  ctx.ellipse(8, 0, 9, 4, 0, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#7bf1ff'
  ctx.fillRect(6, -2, 8, 2)
}

const drawPlanet = (r) => (ctx) => {
  ctx.translate(r * 1.8, r * 1.2)
  const ring = (from, to) => {
    for (const [size, color] of [[1.72, '#7a4aa8'], [1.6, '#d48bc4'], [1.46, '#8d57b0'], [1.36, '#f0b6c9']]) {
      ctx.strokeStyle = color
      ctx.lineWidth = r * 0.09
      ctx.beginPath()
      ctx.ellipse(0, 0, r * size, r * size * 0.26, -0.32, from, to)
      ctx.stroke()
    }
  }
  ring(Math.PI, Math.PI * 2)
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, 7)
  ctx.clip()
  const bands = ['#ffd6a0', '#ffb387', '#f58a86', '#ffc194', '#e0708c', '#f58a86', '#b9508c', '#8d3d86']
  ctx.rotate(-0.32)
  bands.forEach((color, i) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(0, -r + (i * r) / 4, r * 1.3, r * 0.34, 0, 0, 7)
    ctx.rect(-r * 1.3, -r + (i * r) / 4, r * 2.6, r * 2)
    ctx.fill()
  })
  ctx.fillStyle = '#ffe2b8'
  ctx.beginPath()
  ctx.ellipse(-r * 0.3, r * 0.1, r * 0.22, r * 0.09, 0, 0, 7)
  ctx.fill()
  // Night falls across it in steps.
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#1d064433'
    ctx.beginPath()
    const [x, size] = [-r * (0.3 + i * 0.09), r * (1.18 - i * 0.07)]
    ctx.rect(-r * 2, -r * 2, r * 4, r * 4)
    ctx.moveTo(x + size, -r * 0.3)
    ctx.arc(x, -r * 0.3, size, 0, Math.PI * 2, true)
    ctx.fill()
  }
  ctx.restore()
  ring(0, Math.PI)
}

const drawSky = (W, H) => (ctx) => {
  const colors = ['#0b0230', '#170540', '#26094f', '#3a0f5e', '#561768', '#7a2370', '#a83873', '#d85a72']
  const band = Math.ceil(H / colors.length)
  colors.forEach((color, i) => {
    ctx.fillStyle = color
    ctx.fillRect(0, i * band, W, band)
    // A checkerboard edge, the way old hardware faked a gradient.
    if (i) for (let y = 0; y < 6; y++) for (let x = (y % 2) * 2; x < W; x += y < 3 ? 4 : 8) ctx.fillRect(x, i * band - 1 - y, 2, 1)
  })
}

// One stretch of skyline, exactly as wide as it repeats.
const drawCity = (W, tall, body, lit, seed) => (ctx) => {
  for (let x = 0, i = seed; x < W; i++) {
    const wide = Math.min(W - x, 18 + Math.floor(noise(i) * 20))
    const high = Math.floor(tall * (0.4 + noise(i + 50) * 0.6))
    const top = ctx.canvas.height - high
    ctx.fillStyle = body
    ctx.fillRect(x, top, wide - 1, high)
    if (i % 3 === 0) ctx.fillRect(x + wide / 2, top - 10, 1, 10)
    if (i % 4 === 1) ctx.fillRect(x + 3, top - 4, wide - 8, 4)
    ctx.fillStyle = lit
    for (let wy = top + 4; wy < ctx.canvas.height; wy += 6) for (let wx = x + 3; wx < x + wide - 4; wx += 5) if (noise(wx * 3 + wy * 7 + seed) > 0.55) ctx.fillRect(wx, wy, 2, 3)
    x += wide
  }
}

const drawCloud = (colors) => (ctx) => {
  const puffs = [[20, 26, 13], [38, 18, 17], [60, 15, 15], [78, 22, 14], [94, 28, 9]]
  colors.forEach((color, i) => puffs.forEach(([x, y, r]) => disc(ctx, x - i * 2, y - i * 3 + 4, r - i * 3, color)))
}

const drawMedal = (ctx) => {
  ctx.translate(60, 78)
  shape(ctx, [[-44, -78], [-14, -78], [16, -20], [-12, -16]], '#b3123c')
  shape(ctx, [[-36, -78], [-22, -78], [6, -20], [-6, -18]], '#fff')
  shape(ctx, [[44, -78], [14, -78], [-16, -20], [12, -16]], '#ef2b56')
  shape(ctx, [[36, -78], [22, -78], [-6, -20], [6, -18]], '#fff')
  for (let i = 0; i < 20; i++) disc(ctx, Math.cos((i * Math.PI) / 10) * 39, Math.sin((i * Math.PI) / 10) * 39, 7, INK)
  for (let i = 0; i < 20; i++) disc(ctx, Math.cos((i * Math.PI) / 10) * 38, Math.sin((i * Math.PI) / 10) * 38, 5, i > 9 ? '#ffe066' : '#d98200')
  disc(ctx, 0, 0, 39, '#a85b00')
  disc(ctx, 0, -1, 37, '#ffb703')
  disc(ctx, -1, -2, 33, '#ffd64a')
  disc(ctx, 0, 0, 29, '#c47500')
  disc(ctx, 1, 1, 27, '#f0a000')
  const star = (r, dy) => Array.from({ length: 10 }, (_, i) => [Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r), dy - Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r)])
  shape(ctx, star(23, 3), '#a85b00')
  shape(ctx, star(23, 0), '#fff3b0')
}

// Fire in layers: smoke outside, then orange and yellow, and a white heart that goes first.
function blast(ctx, x, y, size, age, seed = 1) {
  if (age <= 0 || age >= 1) return
  const grown = 1 - (1 - age) ** 3
  const ring = (count, reach, r, color, from, to) => {
    const left = 1 - span(age, from, to)
    if (!left) return
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + noise(seed + i) * 0.9
      const far = size * reach * grown * (0.6 + noise(seed + i * 3) * 0.5)
      disc(ctx, x + Math.cos(angle) * far, y + Math.sin(angle) * far - age * size * 0.15, size * r * left * (0.7 + noise(i + seed) * 0.5), color)
    }
  }
  ring(9, 0.9, 0.36, '#3b1746', 0.35, 1)
  ring(9, 0.72, 0.4, '#d62828', 0.25, 0.85)
  ring(8, 0.55, 0.38, '#ff7b00', 0.2, 0.7)
  ring(7, 0.36, 0.34, '#ffd23f', 0.12, 0.55)
  disc(ctx, x, y, size * 0.6 * (1 - span(age, 0.05, 0.35)), '#fff')
  for (let i = 0; i < 12; i++) {
    const angle = i * 0.52 + seed
    const far = size * (0.5 + noise(seed + i * 9)) * 1.5 * grown
    const bit = Math.ceil((1 - age) * size * 0.07)
    ctx.fillStyle = i % 2 ? '#ffe066' : '#fff'
    ctx.fillRect(Math.floor(x + Math.cos(angle) * far), Math.floor(y + Math.sin(angle) * far), bit, bit)
  }
}

export function run(container, { winner } = {}) {
  const name = (winner || 'PLAYER 1').toUpperCase()
  const tall = window.innerHeight > window.innerWidth
  // Never under 270 tall, or a wide window would squash the score off the bottom.
  const W = tall ? 300 : Math.max(480, Math.round((270 * window.innerWidth) / window.innerHeight))
  const H = Math.round((W * window.innerHeight) / window.innerWidth)
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.width = W
  canvas.height = H
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none;z-index:42'
  const ctx = canvas.getContext('2d')
  spawn(container, canvas, duration)

  // A long name gets the line to itself, and a very long one gets two, so it stays readable.
  const spaces = [...name.matchAll(/ /g)].map((m) => m.index)
  const split = name.length > 15 && spaces.length ? spaces.reduce((a, b) => (Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a)) : 0
  const winLines = split ? [name.slice(0, split), name.slice(split + 1), 'WINS'] : name.length > 9 ? [name, 'WINS'] : [`${name} WINS`]

  const text = letterer()
  const label = (words, x, y, size, colors, room = W - 16) => {
    const art = text(words, size, colors, room)
    ctx.drawImage(art, Math.round(x - art.width / 2), Math.round(y - art.height / 2))
    return art
  }

  // `along` runs from the ship's end (0) to the boss's end (1), `across` from -1 to 1.
  const place = (along, across) => (tall ? [W * (0.5 + across * 0.36), H * (1 - along)] : [W * along, H * (0.55 + across * 0.3)])
  const shipAt = (t) => place(0.15, Math.sin(t / 340) * 0.85)
  const bossSize = tall ? [252, 187] : [204, 151]
  const bossAt = (t) => {
    const [x, y] = place(tall ? 0.72 : 0.77, Math.sin(Math.min(t, DEAD) / 430) * (tall ? 0.2 : 0.35))
    const away = (1 - span(t, ENTER, FIGHT)) ** 3
    return tall ? [x, y - away * H * 0.5] : [x + away * W * 0.5, y]
  }

  const art = {
    sky: layer(W, H, drawSky(W, H)),
    ship: layer(68, 52, drawShip),
    planet: layer(tall ? 288 : 252, tall ? 192 : 168, drawPlanet(tall ? 80 : 70)),
    far: layer(W, 150, drawCity(W, tall ? 130 : 88, '#4a1a66', '#c9629a', 7)),
    near: layer(W, 110, drawCity(W, tall ? 78 : 50, '#1c0836', '#ffd23f', 90)),
    cloud: layer(110, 50, drawCloud(['#6b2a7d', '#a24a94', '#dc83ac'])),
    haze: layer(110, 50, drawCloud(['#3a1360', '#4f1c73', '#672a86'])),
    medal: layer(120, 125, drawMedal),
  }
  // The boss, and the same shape in one flat color for when it is hit and when it is only a warning.
  const boss = new Image()
  const cut = {}
  const tint = (color) =>
    layer(...bossSize, (c) => {
      c.drawImage(boss, 0, 0, ...bossSize)
      if (!color) return
      c.globalCompositeOperation = 'source-in'
      c.fillStyle = color
      c.fillRect(0, 0, ...bossSize)
    })
  boss.onload = () => Object.assign(cut, { plain: tint(), hit: tint('#fff'), shadow: tint('#7a0b2e') })
  boss.src = BOSS

  const drawWorld = (t) => {
    ctx.drawImage(art.sky, 0, 0)
    for (let i = 0; i < 80; i++) {
      const deep = 1 + (i % 3)
      const moved = t * 0.03 * deep
      const x = tall ? noise(i) * W : (((noise(i) * W - moved) % W) + W) % W
      const y = tall ? (noise(i + 200) * H + moved) % H : noise(i + 200) * H * 0.8
      ctx.fillStyle = ['#a678c9', '#e3c8f2', '#ffffff'][deep - 1]
      ctx.fillRect(Math.floor(x), Math.floor(y), tall ? 1 : deep, tall ? deep : 1)
    }
    const planet = tall ? [W * 0.3, H * 0.5 + t * 0.006] : [W * 0.36 - t * 0.004, H * 0.36]
    ctx.drawImage(art.planet, Math.round(planet[0] - art.planet.width / 2), Math.round(planet[1] - art.planet.height / 2))
    const clouds = (picture, count, speed, size, seed) => {
      for (let i = 0; i < count; i++) {
        const [w, h] = [110 * size, 50 * size]
        const lap = (length, room) => ((noise(i + seed) * length + (i * length) / count + t * speed) % (length + room)) - room
        const x = tall ? noise(i * 5 + seed) * (W + w) - w : W - lap(W, w) - w
        const y = tall ? lap(H, h) : H * (0.1 + noise(i * 5 + seed) * 0.55)
        ctx.drawImage(picture, Math.round(x), Math.round(y), w, h)
      }
    }
    clouds(art.haze, 4, 0.03, 1.5, 11)
    // Taking off on a phone, the city sinks away; flying sideways it goes by.
    for (const [picture, speed, sink] of [[art.far, 0.03, 0.004], [art.near, 0.075, 0.008]]) {
      const x = tall ? 0 : -((t * speed) % W)
      const y = H - picture.height + (tall ? t * sink : 0)
      ctx.drawImage(picture, Math.round(x), Math.round(y))
      if (!tall) ctx.drawImage(picture, Math.round(x) + W, Math.round(y))
    }
    clouds(art.cloud, 3, 0.11, 1, 31)
  }

  const drawShots = (t) => {
    const speed = tall ? 0.62 : 0.55
    const goal = bossAt(t)
    for (let s = FIGHT; s < Math.min(t, DOCS); s += 105) {
      const [x, y] = shipAt(s)
      const gone = speed * (t - s) + 26
      if (gone > Math.abs(tall ? y - goal[1] : goal[0] - x) - 30) continue
      // Three ways at once after picking up the unit tests, and green, naturally.
      const tested = s > TESTS
      for (const way of tested ? [-1, 0, 1] : [0]) {
        for (const side of [-1, 1]) {
          const off = way * gone * 0.16 + side * (tested ? 4 : 7)
          const [bx, by] = tall ? [x + off, y - gone] : [x + gone, y + off]
          const [w, h] = tall ? [3, 13] : [13, 3]
          ctx.fillStyle = tested ? '#1fbf5f' : '#2aa9ff'
          ctx.fillRect(Math.round(bx - w / 2) - 1, Math.round(by - h / 2) - 1, w + 2, h + 2)
          ctx.fillStyle = '#f2fff8'
          ctx.fillRect(Math.round(bx - w / 2), Math.round(by - h / 2), w, h)
        }
      }
    }
    // It sprays back, but leaves out any shot that would have hit.
    for (let s = FIGHT + 150, n = 0; s < Math.min(t, DEAD - 200); s += 330, n++) {
      const from = bossAt(s)
      for (let k = -4; k <= 4; k++) {
        const angle = k * 0.21 + Math.sin(s) * 0.1
        const pace = tall ? 0.2 : 0.17
        const reached = (tall ? H * 0.57 : W * 0.62) / (pace * Math.cos(angle))
        const ship = shipAt(s + reached)
        const landing = (tall ? from[0] : from[1]) + Math.sin(angle) * pace * reached
        if (Math.abs(landing - ship[tall ? 0 : 1]) < 32) continue
        const far = pace * (t - s)
        const [x, y] = tall ? [from[0] + Math.sin(angle) * far, from[1] + 40 + Math.cos(angle) * far] : [from[0] - 40 - Math.cos(angle) * far, from[1] + Math.sin(angle) * far]
        if (n % 2 && k % 3 === 0) {
          label(WORDS[(n + k + 9) % WORDS.length], x, y, 13, ['#ffd0dd', '#ff7aa2'])
          continue
        }
        disc(ctx, x, y, 5, '#ff2e7e')
        disc(ctx, x, y, 3, '#ffe1ec')
      }
    }
  }

  // Everything known about the code, in one beam.
  const drawBeam = (t) => {
    if (t < DOCS || t > DEAD) return
    const [x, y] = shipAt(t)
    const [bx, by] = bossAt(t)
    const wide = (tall ? 44 : 34) * span(t, DOCS, DOCS + 160) * (0.88 + 0.12 * Math.sin(t / 22))
    const long = tall ? y - by - 24 : bx - x - 24
    for (const [part, color] of [[1, '#4361ee'], [0.74, '#4cc9f0'], [0.42, '#ffffff']]) {
      const w = Math.round(wide * part)
      ctx.fillStyle = color
      if (tall) ctx.fillRect(Math.round(x - w / 2), Math.round(y - 24 - long), w, Math.round(long))
      else ctx.fillRect(Math.round(x + 24), Math.round(y - w / 2), Math.round(long), w)
      disc(ctx, tall ? x : x + 28, tall ? y - 28 : y, w * 0.62, color)
    }
    // Lines of text run along it.
    ctx.fillStyle = '#4361ee'
    for (let i = 0; i < 16; i++) {
      const far = (i * 37 + t * 0.7) % long
      const off = ((i % 3) - 1) * 5
      if (tall) ctx.fillRect(Math.round(x + off), Math.round(y - 24 - far), 2, 9 + (i % 4) * 3)
      else ctx.fillRect(Math.round(x + 24 + far), Math.round(y + off), 9 + (i % 4) * 3, 2)
    }
    const [hx, hy] = tall ? [x, y - 24 - long] : [x + 24 + long, y]
    blast(ctx, hx, hy, 46, ((t - DOCS) % 260) / 260, Math.floor(t / 260))
  }

  const drawPrize = (t, at, words, color) => {
    const [gx, gy] = shipAt(Math.max(t, at))
    if (t > at - 850 && t < at) {
      const p = span(t, at - 850, at)
      const [sx, sy] = place(0.72, Math.sin(at / 340) * 0.3)
      const [x, y] = [mix(sx, gx, p), mix(sy, gy, p)]
      const picture = text(words, 17, ['#fff'], W)
      const w = picture.width + 14
      const left = Math.max(4, Math.min(W - w - 4, x - w / 2))
      ctx.fillStyle = Math.floor(t / 120) % 2 ? '#fff' : '#ffe066'
      ctx.beginPath()
      ctx.roundRect(left - 2, y - 15, w + 4, 30, 15)
      ctx.fill()
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.roundRect(left, y - 13, w, 26, 13)
      ctx.fill()
      ctx.drawImage(picture, Math.round(left + 7), Math.round(y - picture.height / 2))
    }
    const got = span(t, at, at + 800)
    if (got > 0 && got < 1) {
      ctx.strokeStyle = '#fff'
      ctx.lineWidth = 3 * (1 - got)
      ctx.beginPath()
      ctx.arc(gx, gy, 20 + 60 * got, 0, 7)
      ctx.stroke()
      const [x, y] = tall ? [W / 2, H * 0.68] : [W * 0.3, H * 0.32]
      label(`${words}!`, x, y - got * 14, 25, ['#fff', color], W * 0.8)
    }
  }

  const drawBoss = (t) => {
    if (!cut.plain || t < ENTER) return
    const [w, h] = bossSize
    const [x, y] = bossAt(t)
    if (t < DEAD) {
      const pain = t > DOCS ? 4 : t > FIGHT + 300 ? 1 : 0
      const [dx, dy] = [Math.round(x - w / 2 + Math.sin(t) * pain), Math.round(y - h / 2 + Math.cos(t * 1.3) * pain)]
      ctx.drawImage(cut.plain, dx, dy)
      if (pain) {
        ctx.globalAlpha = t > DEAD - 260 ? 0.75 : Math.floor(t / 70) % 3 ? 0 : 0.35
        ctx.drawImage(cut.hit, dx, dy)
        ctx.globalAlpha = 1
      }
      // The more it has taken, the more of it is on fire.
      for (let i = 0; i < 5; i++) if (t > TESTS + i * 380) blast(ctx, x - w * 0.28 + noise(i + 4) * w * 0.55, y - h * 0.25 + noise(i + 8) * h * 0.5 - 8, 24, ((t + i * 97) % 480) / 480, i * 7)
      return
    }
    const age = (t - DEAD) / 1000
    if (age > 1.9) return
    for (let i = 0; i < 80; i++) {
      const [cx, cy] = [i % 10, Math.floor(i / 10)]
      const px = x + (cx - 4.5) * (w / 10) + (cx - 4.5 + noise(i) * 4 - 2) * 46 * age
      const py = y + (cy - 3.5) * (h / 8) + (cy - 5.5 - noise(i + 90) * 4) * 32 * age + 210 * age * age
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate((noise(i) - 0.5) * 9 * age)
      ctx.drawImage(cut.plain, (cx * w) / 10, (cy * h) / 8, w / 10, h / 8, -w / 20, -h / 16, w / 10, h / 8)
      ctx.restore()
    }
  }

  const drawDeath = (t) => {
    const [x, y] = bossAt(DEAD)
    const [w, h] = bossSize
    for (let i = 0; i < 12; i++) blast(ctx, x + (noise(i + 20) - 0.5) * w, y + (noise(i + 60) - 0.5) * h, 40 + noise(i) * 26, (t - DEAD + 700 - i * 75) / 520, i * 5)
    const age = (t - DEAD) / 1100
    if (age <= 0 || age >= 1) return
    ctx.lineWidth = 12 * (1 - age) + 1
    for (const [reach, color] of [[1.2, '#ffffff'], [0.95, '#ff9f1c']]) {
      ctx.strokeStyle = color
      ctx.beginPath()
      ctx.arc(x, y, Math.max(W, H) * reach * age ** 0.7, 0, 7)
      ctx.stroke()
    }
    blast(ctx, x, y, w * 0.95, age, 3)
    blast(ctx, x - w * 0.35, y + h * 0.3, w * 0.5, age * 1.4 - 0.15, 17)
    blast(ctx, x + w * 0.35, y - h * 0.2, w * 0.5, age * 1.4 - 0.25, 29)
  }

  const drawPlayer = (t) => {
    const arrive = (1 - span(t, 0, 800)) ** 3
    // A victory pass, off the far end of the screen.
    const leave = Math.max(0, t - CLEAR - 250) ** 2 * 0.0011
    let [x, y] = shipAt(t)
    if (tall) y += arrive * 140 - leave
    else x += leave - arrive * 140
    if (x > W + 60 || y < -60) return
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y))
    if (tall) ctx.rotate(-Math.PI / 2)
    ctx.scale(1, 1 - 0.28 * Math.abs(Math.cos(t / 340)))
    const flame = (12 + (Math.floor(t / 50) % 3) * 6) * (t > CLEAR ? 2 : 1)
    for (const [size, color] of [[1, '#ff7b00'], [0.6, '#ffe066'], [0.3, '#fff']]) shape(ctx, [[-22, -6 * size], [-24 - flame * size, 0], [-22, 6 * size]], color)
    ctx.drawImage(art.ship, -34, -26)
    ctx.restore()
  }

  const drawHud = (t) => {
    if (t < FIGHT - 250 || t > DEAD + 350) return
    const health = 1 - 0.2 * span(t, FIGHT + 300, TESTS) - 0.35 * span(t, TESTS, DOCS) - 0.45 * span(t, DOCS, DEAD - 100)
    const wide = W * (tall ? 0.9 : 0.56)
    const x = (W - wide) / 2
    label('LEGACY CODE', W / 2, 17, 20, ['#fff', '#ff8fab'])
    ctx.fillStyle = INK
    ctx.fillRect(x - 3, 30, wide + 6, 14)
    ctx.fillStyle = '#5c0a2a'
    ctx.fillRect(x, 33, wide, 8)
    ctx.fillStyle = health > 0.4 ? '#ff1744' : '#ffb703'
    ctx.fillRect(x, 33, wide * health, 8)
    ctx.fillStyle = '#ffffff88'
    ctx.fillRect(x, 33, wide * health, 2)
    const tag = text(name, 16, ['#fff', '#7bffea'], W * 0.7)
    ctx.drawImage(tag, 6, H - tag.height - 5)
  }

  const drawWarning = (t) => {
    const gone = span(t, ENTER, ENTER + 250)
    if (gone === 1) return
    ctx.globalAlpha = 1 - gone
    ctx.fillStyle = '#3d0418aa'
    ctx.fillRect(0, 0, W, H)
    const mid = H * (tall ? 0.6 : 0.5)
    const half = tall ? H * 0.22 : H * 0.36
    ctx.fillStyle = '#12000ad8'
    ctx.fillRect(0, mid - half, W, half * 2)
    // Something large is coming.
    if (cut.shadow) {
      const [w, h] = bossSize.map((n) => n * ((tall ? 0.95 : 1.1) + 0.2 * span(t, 0, ENTER)))
      ctx.drawImage(cut.shadow, (W - w) / 2, tall ? mid - half - h : mid - h / 2, w, h)
    }
    for (const [y, way] of [[mid - half, 1], [mid + half - 16, -1]]) {
      ctx.fillStyle = '#ffd60a'
      ctx.fillRect(0, y, W, 16)
      for (let x = -40 + ((((t * 0.05 * way) % 28) + 28) % 28); x < W + 20; x += 28) shape(ctx, [[x, y + 16], [x + 12, y], [x + 26, y], [x + 14, y + 16]], INK)
    }
    if (t % 500 < 380) label('WARNING', W / 2, mid - half * 0.45, 72, ['#ffd0d8', '#ff4d6d', '#ff1744'], W - 30)
    const lines = tall ? [['LEGACY CODE', 32, 0.05], ['APPROACHING', 32, 0.32]] : [['LEGACY CODE APPROACHING', 28, 0.17]]
    lines.forEach(([words, size, y]) => label(words, W / 2, mid + half * y, size, ['#fff', '#ffe066'], W - 24))
    if (t > 350) label('LAST TOUCHED 2009', W / 2, mid + half * (tall ? 0.63 : 0.55), 21, ['#ffb0c0'], W - 30)
    ctx.globalAlpha = 1
  }

  const drawClear = (t) => {
    const age = t - CLEAR
    if (age < 0) return
    ctx.globalAlpha = 0.5 * clamp(age / 300)
    ctx.fillStyle = INK
    ctx.fillRect(0, 0, W, H)
    ctx.globalAlpha = 1
    const pop = (at, draw, x, y) => {
      const p = clamp((age - at) / 170)
      if (!p) return
      ctx.save()
      ctx.translate(Math.round(x), Math.round(y))
      ctx.scale(1.5 - p * 0.5, 1.5 - p * 0.5)
      draw()
      ctx.restore()
    }
    const [mx, my, tx] = tall ? [W / 2, H * 0.4, W / 2] : [W * 0.2, H * 0.57, W * 0.67]
    // Rays turn behind the medal.
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6 + age / 2600
      const long = (tall ? 175 : 125) * clamp(age / 350)
      ctx.globalAlpha = 0.4
      shape(ctx, [[mx, my], [mx + Math.cos(angle) * long, my + Math.sin(angle) * long], [mx + Math.cos(angle + 0.26) * long, my + Math.sin(angle + 0.26) * long]], '#ffb703')
    }
    ctx.globalAlpha = 1
    const size = tall ? 1.45 : 1.25
    pop(120, () => ctx.drawImage(art.medal, -60 * size, -78 * size, 120 * size, 125 * size), mx, my + 8)
    const glint = (age - 500) % 900
    if (glint > 0 && glint < 260) {
      const r = 16 * Math.sin((glint / 260) * Math.PI)
      const [gx, gy] = [mx + 30 * size, my - 22 * size]
      shape(ctx, [[gx - r, gy], [gx, gy - 2], [gx, gy - r], [gx + 2, gy], [gx + r, gy], [gx, gy + 2], [gx, gy + r], [gx - 2, gy]], '#fff')
    }
    pop(0, () => label('STAGE CLEAR', 0, 0, tall ? 46 : 54, GOLD, W - 14), W / 2, H * (tall ? 0.13 : 0.15))
    const room = tall ? W - 14 : W * 0.6
    winLines.forEach((words, i) => {
      const step = H * (tall ? 0.075 : 0.15) * (winLines.length > 2 ? 0.75 : 1)
      pop(280 + i * 90, () => label(words, 0, 0, winLines.length > 2 ? 32 : 44, ['#fff', '#7bffea'], room), tx, H * (tall ? 0.67 : 0.48) + (i - (winLines.length - 1) / 2) * step)
    })
    const score = (Math.round(200900 * clamp((age - 450) / 700)) * 10).toLocaleString('en-US')
    if (age > 420) {
      const y = H * (tall ? 0.8 : 0.72)
      label('SCORE', tx, y, 18, ['#ffb0c0'])
      ;[...score].forEach((digit, i) => label(digit, tx + (i - (score.length - 1) / 2) * 20, y + (digit === ',' ? 27 : 24), 30, GOLD))
    }
    if (age > 1150) label('CODE COVERAGE 4%', tx, H * (tall ? 0.9 : 0.93), 17, ['#7dffa8'], room)
  }

  const reduced = prefersReducedMotion()
  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    let t = now - began
    canvas.style.opacity = clamp((duration - t) / 220)
    // Reduced motion gets three still pictures: the warning, the fight and the medal.
    if (reduced) t = t < ENTER ? 700 : t < CLEAR ? DOCS + 500 : duration - 600
    ctx.save()
    const shake = reduced ? 0 : t > DEAD && t < DEAD + 600 ? 7 * (1 - (t - DEAD) / 600) : t > DOCS && t < DEAD ? 1.6 : 0
    ctx.translate(Math.round(Math.sin(t * 0.9) * shake), Math.round(Math.cos(t * 1.3) * shake))
    drawWorld(t)
    drawShots(t)
    drawBoss(t)
    drawBeam(t)
    if (t > FIGHT) drawDeath(t)
    drawPlayer(t)
    drawPrize(t, TESTS, 'UNIT TESTS', '#1a9e4b')
    drawPrize(t, DOCS, 'DOCS', '#2f6bff')
    ctx.restore()
    drawHud(t)
    drawWarning(t)
    drawClear(t)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  playSiren(1.3)
  later(() => playRumble(0.7), ENTER)
  for (let at = FIGHT; at < DOCS; at += 210) later(() => playPew(), at)
  for (const at of [TESTS, DOCS]) later(() => playPowerUp(), at)
  later(() => playRumble(1.1), DOCS + 100)
  for (const at of [4150, 4370, 4590, 4810]) later(() => playThump(), at)
  later(() => {
    flash(container, { color: '#ffffff', duration: 200 })
    screenShake(container, { duration: 700 })
    playRumble(1)
  }, DEAD)
  later(() => playSample(VICTORY), CLEAR)
}
