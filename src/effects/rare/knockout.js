// A title fight seen through the loser's eyes, and the loser is the backlog. One canvas, drawn
// from the clock, so a dropped frame never puts the story out of step.
import { flash } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playSample, playThump, playWhoosh } from '../sound'

export const duration = 4800
export const assets = ['/sounds/boxing-bell-count.mp3']
export const stage = '#05060d'

// The recording is three quick strikes of a ring bell with no voice, so it opens the round and
// closes the fight, and the count gets a slap of the mat for each number.
const [SWING, HIT, DOWN, KO, POSTER] = [820, 1120, 1620, 2920, 3160]
const COUNT = [[1650, '8'], [2060, '9'], [2470, '10']]
const TICKETS = ['TODO', 'P3', 'SOMEDAY', 'BUG #404', 'FIX LATER', 'ASAP??']

const clamp = (n) => Math.max(0, Math.min(1, n))
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
const noise = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const FONT = 'Impact, "Arial Black", system-ui, sans-serif'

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
  c.font = `${size}px ${FONT}`
  const wide = c.measureText(text).width
  if (wide > room) c.font = `${(size * room) / wide}px ${FONT}`
  c.fillStyle = color
  c.fillText(text, x, y)
}

function lamp(c, x, y, r, color = '255,240,205') {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${color},1)`)
  g.addColorStop(0.16, `rgba(${color},.85)`)
  g.addColorStop(0.4, `rgba(${color},.2)`)
  g.addColorStop(1, `rgba(${color},0)`)
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

function strap(c, points, width, color) {
  for (const [w, style, dy] of [[1, '#0007', 0.35], [1, color, 0], [0.3, '#fff8', -0.22]]) {
    c.lineWidth = width * w
    c.strokeStyle = style
    c.beginPath()
    points.forEach(([x, y]) => c.lineTo(x, y + width * dy))
    c.stroke()
  }
}

function drawCrowd(c, W, H) {
  for (let row = 0; row < 7; row++)
    for (let i = 0; i < 70; i++) {
      const size = H * (0.017 + row * 0.0035)
      const x = ((i + noise(i, row)) / 70) * W * 1.8
      const y = H * (0.2 + row * 0.05) + noise(i, row + 9) * size
      const light = 14 + row * 3 + noise(i, row + 20) * 16
      c.fillStyle = `rgb(${light + 8},${light + 4},${light + 24})`
      c.beginPath()
      c.arc(x, y, size, 0, 7)
      c.ellipse(x, y + size * 2.2, size * 1.8, size * 1.5, 0, 0, 7)
      c.fill()
      if (noise(i, row + 40) < 0.08) lamp(c, x, y, size * 1.3, '205,225,255')
    }
}

// The ring from where the backlog stands, in real perspective. Drawn wider than the screen, so
// there is something at the edges when the view tips over.
function drawRing(c, W, H) {
  const f = Math.min(H * 0.98, W * 0.92)
  const at = (x, y, z) => [W / 2 + (f * x) / z, H * 0.45 - (f * (y - 1.6)) / z]
  c.fillStyle = '#070914'
  c.fillRect(-W, -H, W * 3, H * 3)
  // Blurred in one go: a filter that is on for hundreds of small shapes takes a second.
  const crowd = layer(W * 1.8, H * 0.7, 0.5, (d) => drawCrowd(d, W, H))
  c.filter = `blur(${H / 300}px)`
  c.drawImage(crowd, -W * 0.4, 0, W * 1.8, H * 0.7)
  c.filter = 'none'

  const corners = [[-2.7, 5], [2.7, 5], [2.7, 0.35], [-2.7, 0.35]]
  const mat = c.createRadialGradient(W / 2, H * 0.8, 0, W / 2, H * 0.8, Math.max(W, H) * 0.75)
  mat.addColorStop(0, '#f3efe2')
  mat.addColorStop(0.45, '#a9b1c6')
  mat.addColorStop(1, '#2c3557')
  c.fillStyle = mat
  c.beginPath()
  corners.forEach(([x, z]) => c.lineTo(...at(x, 0, z)))
  c.fill()
  c.fillStyle = '#16245c'
  c.beginPath()
  for (const [x, y] of [[-2.7, 0], [2.7, 0], [2.7, -0.4], [-2.7, -0.4]]) c.lineTo(...at(x, y, 5.02))
  c.globalCompositeOperation = 'destination-over'
  c.fill()
  c.globalCompositeOperation = 'source-over'

  c.lineCap = 'round'
  ;[[0.55, '#2348c8'], [0.98, '#eef0f8'], [1.41, '#d81e2c']].forEach(([y, color]) => {
    strap(c, [at(-2.7, y, 5), at(2.7, y, 5)], f * 0.014, color)
    // The side ropes get thicker as they come towards us, one short piece at a time.
    for (const side of [-2.7, 2.7])
      for (let z = 5; z > 0.8; z -= 0.12) strap(c, [at(side, y, z), at(side, y, z - 0.13)], (f * 0.07) / z, color)
  })
  for (const side of [-1, 1]) {
    const [x, top] = at(side * 2.7, 1.7, 5)
    const g = c.createLinearGradient(x - f * 0.03, 0, x + f * 0.03, 0)
    ;[['#5a0710', 0], ['#ff5a5f', 0.35], ['#8d0d18', 1]].forEach(([color, stop]) => g.addColorStop(stop, color))
    c.fillStyle = g
    c.beginPath()
    c.roundRect(x - f * 0.03, top, f * 0.06, f * 0.33, f * 0.012)
    c.fill()
  }
  c.globalCompositeOperation = 'lighter'
  for (let i = -3; i <= 3; i++) {
    const x = W / 2 + i * f * 0.3
    const beam = c.createLinearGradient(0, 0, 0, H * 0.8)
    beam.addColorStop(0, '#ffeec04a')
    beam.addColorStop(1, '#ffeec000')
    c.fillStyle = beam
    c.beginPath()
    c.moveTo(x - f * 0.03, H * 0.05)
    c.lineTo(x + f * 0.03, H * 0.05)
    c.lineTo(W / 2 + i * f * 0.2 + f * 0.2, H * 0.8)
    c.lineTo(W / 2 + i * f * 0.2 - f * 0.2, H * 0.8)
    c.fill()
    lamp(c, x, H * 0.05, f * 0.13)
  }
  c.globalCompositeOperation = 'source-over'
}

// Flat on the mat: the rig straight above, and the ropes it fell past.
function drawCeiling(c, W, H, U) {
  const g = c.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.max(W, H) * 0.7)
  g.addColorStop(0, '#5b4a45')
  g.addColorStop(0.5, '#1d1a2c')
  g.addColorStop(1, '#05060d')
  c.fillStyle = g
  c.fillRect(-W, -H, W * 3, H * 3)
  c.lineCap = 'round'
  const [w, h] = [Math.min(W * 0.4, U * 0.62), U * 0.33]
  c.save()
  c.translate(W / 2, H * 0.42)
  c.rotate(-0.1)
  for (const s of [-1, 0, 1]) {
    for (const d of [-0.025, 0.025]) {
      strap(c, [[-w * 1.15, s * h + d * U], [w * 1.15, s * h + d * U]], U * 0.009, '#565d72')
      strap(c, [[s * w + d * U, -h * 1.15], [s * w + d * U, h * 1.15]], U * 0.009, '#565d72')
    }
  }
  c.globalCompositeOperation = 'lighter'
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) lamp(c, x * w, y * h, U * 0.23)
  c.restore()
  ;['#d81e2c', '#eef0f8', '#2348c8'].forEach((color, i) =>
    strap(c, [[-W * 0.4, H * (0.8 + i * 0.1)], [W * 1.4, H * (0.93 + i * 0.13)]], U * (0.026 + i * 0.012), color),
  )
}

// A right-hand glove coming knuckles first, in a box 400 wide.
function drawGlove(c) {
  const shape = (path, x, y, r, stops) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color))
    c.fillStyle = g
    c.fill(new Path2D(path))
  }
  const shine = (x, y, rx, ry, turn, alpha) => {
    c.save()
    c.filter = 'blur(9px)'
    c.fillStyle = `rgba(255,236,226,${alpha})`
    c.beginPath()
    c.ellipse(x, y, rx, ry, turn, 0, 7)
    c.fill()
    c.restore()
  }
  const LEATHER = ['#ff6a5c', '#e3202b', '#a80d1b', '#4d040c']
  shape('M105 300Q200 270 300 300L292 392Q200 410 116 392Z', 190, 330, 130, ['#ffffff', '#d9dbe6', '#7b8096'])
  shape('M62 190C48 84 104 26 205 24 312 22 366 84 356 190 350 282 304 336 208 338 112 338 70 286 62 190Z', 165, 110, 285, LEATHER)
  c.lineWidth = 7
  c.strokeStyle = '#5d0610aa'
  c.stroke(new Path2D('M78 222C140 256 276 258 342 216'))
  c.lineWidth = 3
  c.strokeStyle = '#ff9a8c88'
  c.stroke(new Path2D('M80 230C140 264 276 266 340 224'))
  shine(150, 82, 62, 20, -0.35, 0.8)
  shine(285, 98, 30, 12, 0.5, 0.4)
  shine(200, 300, 80, 10, 0, 0.18)
  c.shadowColor = '#30020a'
  c.shadowBlur = 22
  shape('M44 172C20 188 14 252 38 292 60 326 116 324 128 290 138 256 116 222 98 194 84 170 62 160 44 172Z', 52, 214, 112, LEATHER)
  c.shadowBlur = 0
  shine(50, 216, 9, 26, 0.1, 0.7)
  c.setLineDash([9, 7])
  c.lineWidth = 3
  c.strokeStyle = '#ffc2b0aa'
  c.stroke(new Path2D('M62 184C84 206 112 240 114 286'))
}

// The one who throws it: a hooded robe against the lights, so there is no face to get wrong.
function drawBoxer(c, U) {
  c.scale(U, U)
  const robe = c.createLinearGradient(0, -0.3, 0, 0.5)
  robe.addColorStop(0, '#2c2145')
  robe.addColorStop(1, '#0a0817')
  c.lineJoin = 'round'
  const body = new Path2D('M-.38 1-.36 .62C-.37 .2-.33 .07-.15 .02-.13-.02-.15-.07-.145-.12-.13-.26-.06-.31 0-.32 .06-.31 .13-.26 .145-.12 .15-.07 .13-.02 .15 .02 .33 .07 .37 .2 .36 .62L.38 1Z')
  c.shadowColor = '#ffd98c'
  c.shadowBlur = U * 0.03
  c.fillStyle = robe
  c.fill(body)
  c.shadowBlur = 0
  c.lineWidth = 0.006
  c.strokeStyle = '#ffd78fcc'
  c.stroke(body)
  c.fillStyle = '#030308'
  c.fill(new Path2D('M0-.25C.075-.24 .1-.17 .095-.09 .09-.02 .05 .02 0 .03-.05 .02-.09-.02-.095-.09-.1-.17-.075-.24 0-.25Z'))
  c.lineWidth = 0.022
  c.strokeStyle = '#d9a63c'
  c.stroke(new Path2D('M-.02 .05C-.06 .2-.06 .4-.05 1M.02 .05C.06 .2 .06 .4 .05 1'))
}

function drawPoster(c, w, h, name) {
  c.fillStyle = '#f2e3bd'
  c.fillRect(0, 0, w, h)
  c.save()
  c.beginPath()
  c.rect(0, 0, w, h)
  c.clip()
  c.fillStyle = '#e8ce93'
  for (let i = 0; i < 24; i += 2) {
    c.beginPath()
    c.moveTo(w / 2, h * 0.36)
    for (const k of [i, i + 1]) c.lineTo(w / 2 + Math.cos((k * Math.PI) / 12) * w, h * 0.36 + Math.sin((k * Math.PI) / 12) * w)
    c.fill()
  }
  for (let i = 0; i < 900; i++) {
    c.fillStyle = i % 2 ? '#6b45161c' : '#fff8e238'
    c.fillRect(noise(i, 1) * w, noise(i, 2) * h, noise(i, 3) * w * 0.012, noise(i, 4) * h * 0.012)
  }
  c.restore()
  c.fillStyle = '#17204d'
  c.fillRect(0, 0, w, h * 0.125)
  c.fillRect(0, h * 0.885, w, h * 0.115)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  label(c, '★  STAND-UP FIGHT NIGHT  ★', w / 2, h * 0.066, h * 0.075, w * 0.9, '#f7dc8e')
  // A long name goes on two lines, split at the space nearest the middle.
  const middle = name.length / 2
  const spaces = [...name.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))
  if (name.length > 15 && spaces.length) {
    label(c, name.slice(0, spaces[0]), w / 2, h * 0.52, h * 0.1, w * 0.9, '#17204d')
    label(c, name.slice(spaces[0] + 1), w / 2, h * 0.625, h * 0.1, w * 0.9, '#17204d')
  } else label(c, name, w / 2, h * 0.58, h * 0.2, w * 0.9, '#17204d')
  label(c, 'def.', w / 2, h * 0.705, h * 0.055, w * 0.9, '#7a4a1c')
  label(c, 'THE BACKLOG', w / 2, h * 0.795, h * 0.13, w * 0.9, '#c3151f')
  label(c, 'ROUND 1   •   REMATCH TOMORROW', w / 2, h * 0.945, h * 0.06, w * 0.9, '#f2e3bd')
}

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const calm = prefersReducedMotion()
  const W = window.innerWidth
  const H = window.innerHeight
  const U = Math.min(W > H ? H * 0.84 : H, W * 1.4)
  const ratio = Math.min(window.devicePixelRatio || 1, 2, 2000 / Math.max(W, H))

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(W * ratio)
  canvas.height = Math.round(H * ratio)
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:39'
  const ctx = canvas.getContext('2d')
  canvas.animate([{ opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, canvas, duration)

  // Both views have a margin all round, because the camera turns.
  const M = 0.3
  const view = (scale, draw) =>
    layer(W * (1 + 2 * M), H * (1 + 2 * M), ratio * scale, (c) => {
      c.translate(W * M, H * M)
      draw(c)
    })
  const ring = view(1, (c) => drawRing(c, W, H))
  const ceiling = view(0.6, (c) => drawCeiling(c, W, H, U))
  // Seen through a headache. Blurred once here, since blurring every frame is slow.
  const dazed = layer(W * (1 + 2 * M), H * (1 + 2 * M), 0.5, (c) => {
    c.filter = `blur(${U / 90}px)`
    c.drawImage(ceiling, 0, 0, W * (1 + 2 * M), H * (1 + 2 * M))
  })
  const glove = layer(400, 420, 2, drawGlove)
  const boxer = layer(U, U * 1.3, ratio, (c) => {
    c.translate(U / 2, U * 0.36)
    drawBoxer(c, U)
  })
  const pw = Math.min(W * 0.92, H * (W > H ? 1.06 : 1.2))
  const ph = Math.min(H * (W > H ? 0.8 : 0.9), pw * 1.25)
  const poster = layer(pw, ph, ratio, (c) => drawPoster(c, pw, ph, name))

  const drawView = (art, dy = 0) => ctx.drawImage(art, -W * M, -H * M + dy, W * (1 + 2 * M), H * (1 + 2 * M))
  const drawArt = (art, x, y, size, flip = 1, turn = 0) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(flip, 1)
    ctx.rotate(turn)
    ctx.drawImage(art, -size / 2, -size / 2, size, (size * art.height) / art.width)
    ctx.restore()
  }
  const shout = (text, x, y, size, color) => {
    ctx.font = `${size}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.lineWidth = size * 0.1
    ctx.strokeStyle = '#1a0308'
    ctx.strokeText(text, x, y)
    ctx.fillStyle = color
    ctx.fillText(text, x, y)
  }

  const drawFight = (t) => {
    const bob = calm ? 0 : Math.sin(t / 130) * U * 0.012
    const swing = clamp((t - SWING) / (HIT - SWING))
    const wind = calm ? 0 : smooth((t - SWING + 260) / 220) * (1 - swing)
    drawArt(boxer, W / 2 + bob * 0.6 + wind * U * 0.05, H * 0.64 + bob, U)
    drawArt(glove, W / 2 - U * 0.22 + bob, H * 0.66 - bob, U * 0.3, -1, 0.12)
    const near = calm ? smooth(swing * 3) * 0.35 : swing ** 2.6
    drawArt(
      glove,
      W / 2 + (U * 0.22 + wind * U * 0.12) * (1 - near),
      H * 0.66 + bob + wind * U * 0.05 - near * H * 0.14,
      U * (0.3 - wind * 0.03) + near * Math.max(W, H) * 1.7,
      1,
      -0.12 - wind * 0.3 + near * 0.3,
    )
    const intro = clamp(t / 140) * clamp((SWING + 60 - t) / 160)
    ctx.globalAlpha = intro
    shout('ROUND 1', W / 2, H * 0.15, U * 0.15, '#ffd84d')
    shout('P.O.V. YOU ARE THE BACKLOG', W / 2, H * 0.93, Math.min(U * 0.062, W * 0.066), '#ffffff')
    ctx.globalAlpha = 1
  }

  const drawImpact = (t) => {
    const age = (t - HIT) / 420
    if (age < 0 || age > 1) return
    ctx.save()
    ctx.translate(W / 2, H * 0.48)
    ctx.globalAlpha = 1 - age ** 3
    const grow = calm ? 0.6 : 0.35 + 0.75 * (1 - (1 - age) ** 3)
    for (const [size, color] of [[1, '#d3121f'], [0.8, '#ffb21c'], [0.56, '#fffbe6']]) {
      ctx.fillStyle = color
      ctx.beginPath()
      for (let i = 0; i < 28; i++) {
        const r = (i % 2 ? 0.52 : 0.85 + noise(i) * 0.35) * size * grow * U * 0.75
        ctx.lineTo(Math.cos((i / 14) * Math.PI) * r * 1.25, Math.sin((i / 14) * Math.PI) * r)
      }
      ctx.fill()
    }
    ctx.restore()
  }

  // Where a cartoon would see stars, a backlog sees tickets.
  const drawTickets = (t, front) => {
    TICKETS.forEach((text, i) => {
      const angle = (calm ? 0.4 : t / 620) + (i / TICKETS.length) * Math.PI * 2
      const depth = Math.sin(angle)
      if (depth > 0 !== front) return
      const size = U * (0.15 + depth * 0.035)
      ctx.save()
      ctx.translate(W / 2 + Math.cos(angle) * Math.min(W * 0.36, U * 0.62), H * 0.47 + depth * U * 0.24)
      ctx.rotate(Math.sin(angle * 2 + i) * 0.22)
      ctx.fillStyle = '#0005'
      ctx.fillRect(-size / 2 + size * 0.06, -size / 2 + size * 0.08, size, size)
      ctx.fillStyle = ['#ffe45c', '#ff9ec4', '#8be0ff'][i % 3]
      ctx.fillRect(-size / 2, -size / 2, size, size)
      ctx.fillStyle = '#0000001c'
      ctx.fillRect(-size / 2, -size / 2, size, size * 0.2)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      label(ctx, text, 0, size * 0.08, size * 0.36, size * 0.84, '#26223a')
      ctx.restore()
    })
  }

  const drawDown = (t) => {
    const sway = calm ? 0 : Math.sin(t / 260) * U * 0.02
    ctx.globalAlpha = 1
    drawView(dazed)
    // Two of everything, drifting apart and together.
    ctx.globalAlpha = 0.45
    ctx.save()
    ctx.translate(sway * 1.6, -sway * 0.7)
    drawView(dazed)
    ctx.restore()
    ctx.globalAlpha = smooth((t - DOWN + 150) / 250)
    drawTickets(t, false)
    COUNT.forEach(([at, text], i) => {
      const age = t - at
      if (age < 0 || t >= (COUNT[i + 1]?.[0] ?? KO)) return
      const size = U * 0.46 * (calm ? 1 : 1 + 1.1 * (1 - clamp(age / 130)) ** 2)
      ctx.globalAlpha = 0.3 * clamp(age / 90)
      shout(text, W / 2 - sway * 2 - U * 0.03, H * 0.47, size, '#ff5a5f')
      ctx.globalAlpha = clamp(age / 90)
      shout(text, W / 2 + sway, H * 0.47, size, '#ffffff')
    })
    ctx.globalAlpha = smooth((t - DOWN + 150) / 250)
    drawTickets(t, true)
    ctx.globalAlpha = 1
  }

  const drawResult = (t) => {
    ctx.fillStyle = `rgba(5,6,13,${0.6 * clamp((t - KO) / 200)})`
    ctx.fillRect(0, 0, W, H)
    const land = clamp((t - POSTER) / 240)
    const drop = calm ? 0 : (1 - land) ** 3
    ctx.save()
    ctx.translate(W / 2, H / 2 + drop * H * 1.1)
    ctx.rotate(-0.025 - drop * 0.25)
    ctx.globalAlpha = calm ? land : 1
    if (t >= POSTER) {
      ctx.fillStyle = '#0009'
      ctx.fillRect(-pw / 2 + U * 0.015, -ph / 2 + U * 0.02, pw, ph)
      ctx.drawImage(poster, -pw / 2, -ph / 2, pw, ph)
    }
    ctx.restore()
    // The big K.O. shrinks into the gap the poster has for it.
    const settle = smooth((t - POSTER) / 260)
    const slam = calm ? 0 : (1 - clamp((t - KO) / 140)) ** 2
    const big = Math.min(U * 0.62, W * 0.5)
    ctx.save()
    ctx.translate(W / 2, H / 2 - settle * ph * 0.185)
    ctx.rotate(-0.07)
    shout('K.O.', 0, 0, (big + (ph * 0.36 - big) * settle) * (1 + slam * 1.6), '#ee1c2b')
    ctx.restore()
  }

  const draw = (t) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.fillStyle = stage
    ctx.fillRect(0, 0, W, H)
    // Tipping over backwards: the ring slides down and out while the lights come over the top.
    const tip = t < HIT ? 0 : calm ? 1 : smooth((t - HIT) / (DOWN - HIT)) ** 1.3
    if (tip < 1) {
      const jolt = calm || t < HIT ? 0 : Math.exp(-(t - HIT) / 90) * Math.sin(t / 14) * U * 0.03
      ctx.save()
      ctx.translate(W / 2 + jolt, H / 2)
      ctx.rotate(Math.sin(tip * Math.PI) * 0.22)
      ctx.translate(-W / 2, -H / 2 + tip * H * 1.3)
      drawView(ring)
      if (t < HIT + 60) drawFight(t)
      if (tip > 0) drawView(ceiling, -H * 1.3)
      ctx.restore()
    }
    if (tip >= 1) drawDown(t)
    drawImpact(t)
    if (t >= KO) drawResult(t)
  }

  playSample(assets[0], { maxDuration: 1000 })
  later(() => playWhoosh(0.3), SWING)
  later(() => {
    playThump()
    flash(container, { color: '#fff3df', duration: 200 })
  }, HIT)
  later(playThump, DOWN - 60)
  COUNT.forEach(([at]) => later(playThump, at))
  later(() => {
    playSample(assets[0], { maxDuration: duration - KO })
    flash(container, { color: '#ff1744', duration: 220 })
  }, KO)
  later(playThump, POSTER + 150)

  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    draw(Math.max(0, now - began))
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
