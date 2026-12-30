// "Wake up": an old monitor in a dark room, two pills in a pair of round glasses, and the truth about the backlog.
import { flash, screenShake } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playPowerUp, playSample, playThump, playTypewriter, playWhoosh } from '../sound'

const RINGTONE = '/sounds/matrix-ringtone.mp3'

export const duration = 7500
export const assets = [RINGTONE]
export const stage = '#010a04'

// The story, in ms.
const CHOICE = 2700
const PICK = 3850
const TAKEN = 4500
const NAMED = 5450
const TRUTH = 5600

const GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホ0123456789<>*+'
const MONO = '"Courier New", ui-monospace, monospace'
const FONT = '"Arial Black", system-ui, sans-serif'

const clamp = (n) => Math.max(0, Math.min(1, n))
const span = (t, from, to) => clamp((t - from) / (to - from))
const smooth = (p) => p * p * (3 - 2 * p)
// Looks random, but is the same every time.
const noise = (n) => Math.abs(Math.sin(n * 91.7 + 5) * 43758.5) % 1

function layer(width, height, ratio, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width * ratio))
  canvas.height = Math.max(1, Math.ceil(height * ratio))
  // Painted without the graphics card, which needs a moment to warm up and would hold up the first frames.
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(ratio, ratio)
  draw(ctx)
  return canvas
}

// Words into rows of about `most` letters.
function rowsOf(text, most) {
  const rows = ['']
  for (const word of text.split(' ')) {
    const last = rows.at(-1)
    if (last && last.length + word.length >= most) rows.push(word)
    else rows[rows.length - 1] = last ? `${last} ${word}` : word
  }
  return rows
}

function gradient(ctx, box, stops) {
  const paint = box.length === 6 ? ctx.createRadialGradient(...box) : ctx.createLinearGradient(...box)
  stops.forEach(([at, color]) => paint.addColorStop(at, color))
  return paint
}

function glow(ctx, x, y, rx, ry, color, turn = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  ctx.scale(rx, ry)
  ctx.fillStyle = gradient(ctx, [0, 0, 0, 0, 0, 1], [[0, color], [1, `${color.slice(0, 7)}00`]])
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

function fillBox(ctx, x, y, w, h, r, paint) {
  ctx.fillStyle = paint
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

// A tube screen: straight sides would look like a modern one, so they bulge.
function tube(ctx, x, y, w, h) {
  const [b, r] = [w * 0.022, w * 0.07]
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.quadraticCurveTo(x + w / 2, y - b, x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.quadraticCurveTo(x + w + b, y + h / 2, x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.quadraticCurveTo(x + w / 2, y + h + b, x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.quadraticCurveTo(x - b, y + h / 2, x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawPill(ctx, x, y, size, light, main, dark) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.42)
  const [l, r] = [size, size * 0.42]
  glow(ctx, 0, 0, l * 1.7, l * 1.25, `${main}77`)
  fillBox(ctx, -l, -r, l * 2, r * 2, r, gradient(ctx, [0, -r, 0, r], [[0, light], [0.35, main], [0.8, dark], [1, main]]))
  // The two halves overlap a little, like a real capsule.
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, -r * 2, l * 2, r * 4)
  ctx.clip()
  fillBox(ctx, -l, -r * 1.06, l * 2.03, r * 2.12, r * 1.06, gradient(ctx, [0, -r, 0, r], [[0, '#ffffff'], [0.3, light], [0.8, main], [1, light]]))
  ctx.restore()
  ctx.fillStyle = `${dark}aa`
  ctx.fillRect(0, -r * 1.05, size * 0.03, r * 2.1)
  fillBox(ctx, -l * 0.72, -r * 0.68, l * 1.4, r * 0.3, r * 0.15, '#ffffffb8')
  ctx.restore()
}

// An open palm held out from below, lit by the screen. `r` is the size of the lens it is seen in.
function drawPalm(ctx, r, side) {
  ctx.save()
  ctx.scale(side, 1)
  const skin = (y0, y1) => gradient(ctx, [0, y0, 0, y1], [[0, '#6c9478'], [0.45, '#4a6b54'], [1, '#101f16']])
  const finger = (points, width) => {
    const path = () => {
      ctx.beginPath()
      ctx.moveTo(points[0] * r, points[1] * r)
      ctx.quadraticCurveTo(points[2] * r, points[3] * r, points[4] * r, points[5] * r)
    }
    ctx.lineCap = 'round'
    // Lit from one side: every layer is a bit thinner, brighter and further over.
    for (const [grow, color] of [[1.12, '#0a1b11'], [1, '#33503d'], [0.8, '#45664f'], [0.6, '#587d64'], [0.38, '#6c9478']]) {
      ctx.save()
      ctx.translate((grow - 1) * width * r * 0.35, 0)
      path()
      ctx.lineWidth = width * r * grow
      ctx.strokeStyle = color
      ctx.stroke()
      ctx.restore()
    }
  }
  // Far fingers first, each a little shorter toward the outside.
  finger([-0.3, 0.34, -0.5, -0.1, -0.47, -0.4], 0.23)
  finger([-0.1, 0.3, -0.19, -0.24, -0.17, -0.6], 0.25)
  finger([0.13, 0.3, 0.13, -0.24, 0.14, -0.62], 0.25)
  finger([0.33, 0.34, 0.42, -0.1, 0.43, -0.44], 0.24)
  ctx.fillStyle = skin(0, r)
  ctx.beginPath()
  ctx.moveTo(-0.46 * r, 0.2 * r)
  ctx.bezierCurveTo(-0.3 * r, -0.02 * r, 0.32 * r, -0.02 * r, 0.46 * r, 0.22 * r)
  ctx.bezierCurveTo(0.6 * r, 0.6 * r, 0.34 * r, 0.86 * r, 0.3 * r, 1.2 * r)
  ctx.lineTo(-0.34 * r, 1.2 * r)
  ctx.bezierCurveTo(-0.36 * r, 0.86 * r, -0.62 * r, 0.6 * r, -0.46 * r, 0.2 * r)
  ctx.fill()
  finger([0.34, 0.74, 0.72, 0.56, 0.76, 0.12], 0.27)
  glow(ctx, 0.32 * r, 0.62 * r, 0.3 * r, 0.34 * r, '#a9cbb288', 0.5)
  glow(ctx, 0, 0.4 * r, 0.42 * r, 0.2 * r, '#0a1a10cc')
  ctx.restore()
}

// He is all shadow, except for the light round his edges and what his glasses show.
const drawFace = (cx, cy, r) => (ctx) => {
  const at = (x, y) => [cx + x * r, cy + y * r]
  const curve = (...n) => ctx.bezierCurveTo(...at(n[0], n[1]), ...at(n[2], n[3]), ...at(n[4], n[5]))
  const coat = () => {
    ctx.beginPath()
    ctx.moveTo(...at(-1.75, 3.35))
    curve(-2.1, 4.5, -4.4, 4.5, -5.4, 5.6)
    ctx.lineTo(...at(-5.4, 9))
    ctx.lineTo(...at(5.4, 9))
    ctx.lineTo(...at(5.4, 5.6))
    curve(4.4, 4.5, 2.1, 4.5, 1.75, 3.35)
    ctx.lineTo(...at(0.25, 5.6))
    ctx.lineTo(...at(-0.25, 5.6))
    ctx.closePath()
  }
  const neck = () => {
    ctx.beginPath()
    ctx.rect(...at(-1.45, 2), 2.9 * r, 4 * r)
  }
  const head = () => {
    ctx.beginPath()
    ctx.moveTo(...at(0, -2.75))
    curve(1.5, -2.75, 2.42, -1.7, 2.4, -0.3)
    curve(2.75, -0.4, 2.7, 0.9, 2.28, 1.05)
    curve(2.24, 2.5, 1.75, 3.6, 0.6, 3.72)
    ctx.lineTo(...at(-0.6, 3.72))
    curve(-1.75, 3.6, -2.24, 2.5, -2.28, 1.05)
    curve(-2.7, 0.9, -2.75, -0.4, -2.4, -0.3)
    curve(-2.42, -1.7, -1.5, -2.75, 0, -2.75)
    ctx.closePath()
  }
  const rim = (path, paint) => {
    ctx.save()
    path()
    ctx.fillStyle = paint
    ctx.fill()
    ctx.clip()
    for (let i = 0; i < 16; i++) {
      path()
      ctx.lineWidth = 1.1 * r * (1 - i / 16) ** 1.8 + 1
      ctx.strokeStyle = i > 13 ? '#a5ffc877' : '#3fe27d16'
      ctx.stroke()
    }
    ctx.restore()
  }
  rim(neck, '#030b06')
  rim(coat, '#020704')
  rim(head, gradient(ctx, [0, cy - r * 2.7, 0, cy + r * 3.8], [[0, '#12291b'], [0.3, '#0d1f14'], [0.6, '#0a180f'], [1, '#040a06']]))
  // The planes of a face, only just there.
  glow(ctx, ...at(0, -1.75), 1.5 * r, 0.7 * r, '#5fae7c3a')
  for (const side of [-1, 1]) {
    glow(ctx, ...at(side * 1.45, 1.5), 0.75 * r, 0.4 * r, '#6fc08d38', side * -0.5)
    glow(ctx, ...at(side * 1.15, -1.06), 0.95 * r, 0.16 * r, '#7fd09c55', side * 0.12)
    glow(ctx, ...at(side * 0.3, 1.42), 0.22 * r, 0.16 * r, '#7fd09c40')
    glow(ctx, ...at(side * 0.17, 1.56), 0.13 * r, 0.07 * r, '#000000')
    glow(ctx, ...at(side * 1.25, 2.6), 0.4 * r, 0.8 * r, '#00000088', side * 0.4)
  }
  glow(ctx, ...at(0, 0.75), 0.13 * r, 0.75 * r, '#a5f0c066')
  glow(ctx, ...at(0, 1.3), 0.24 * r, 0.2 * r, '#a5f0c04d')
  glow(ctx, ...at(0, 2.32), 0.72 * r, 0.13 * r, '#000000cc')
  glow(ctx, ...at(0, 2.18), 0.6 * r, 0.12 * r, '#7fd09c3a')
  glow(ctx, ...at(0, 2.52), 0.5 * r, 0.15 * r, '#8fe0ac55')
  glow(ctx, ...at(0, 3.3), 0.6 * r, 0.3 * r, '#7fd09c2a')
}

export function run(container, { winner } = {}) {
  const name = winner || 'dev'
  const [W, H] = [window.innerWidth, window.innerHeight]
  const tall = H > W
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.width = W * ratio
  canvas.height = H * ratio
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:42'
  const ctx = canvas.getContext('2d')
  ctx.scale(ratio, ratio)
  spawn(container, canvas, duration)

  // Every character in four strengths, drawn once: thousands are on screen at a time.
  const cell = Math.round(tall ? W / 23 : W / 68)
  const shades = ['#eafff1', '#5dff8f', '#1fd65b', '#0c7a35']
  const atlas = layer(GLYPHS.length * cell, 4 * cell, ratio, (c) => {
    c.font = `700 ${cell * 0.95}px monospace`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    shades.forEach((color, row) => {
      c.fillStyle = color
      ;[...GLYPHS].forEach((glyph, i) => c.fillText(glyph, (i + 0.5) * cell, (row + 0.5) * cell))
    })
  })
  const stamp = (n, shade, x, y) => ctx.drawImage(atlas, (n % GLYPHS.length) * cell * ratio, shade * cell * ratio, cell * ratio, cell * ratio, x, y, cell, cell)

  const columns = Math.ceil(W / cell)
  const rows = Math.ceil(H / cell)
  const streams = Array.from({ length: columns * 2 }, (_, i) => ({ column: i % columns, speed: 0.012 + noise(i) * 0.02, offset: noise(i + 300) * 90, length: 9 + Math.floor(noise(i + 600) * 18) }))
  const drawRain = (t, strength) => {
    if (strength <= 0) return
    for (const s of streams) {
      const head = Math.floor((t * s.speed + s.offset) % (rows + s.length + 4))
      for (let k = 0; k < s.length; k++) {
        const row = head - k
        if (row < 0 || row > rows) continue
        ctx.globalAlpha = strength * (1 - k / s.length)
        stamp(row * 7 + s.column * 13 + (k < 3 ? Math.floor(t / 90) : 0), k ? (k < 4 ? 1 : 2) : 0, s.column * cell, row * cell)
      }
    }
    ctx.globalAlpha = 1
  }

  // --- The room --------------------------------------------------------------
  const desk = H * (tall ? 0.72 : 0.8)
  const box = tall ? { w: W * 0.95, h: Math.min(W * 1.02, H * 0.56) } : { w: Math.min(W * 0.72, H * 1.05), h: H * 0.68 }
  box.x = (W - box.w) / 2
  box.y = desk - H * 0.045 - box.h
  const edge = box.w * 0.07
  const screen = { x: box.x + edge, y: box.y + edge * 0.9, w: box.w - edge * 2, h: box.h - edge * 2.6 }
  const room = layer(W, H, ratio, (c) => {
    const cx = W / 2
    glow(c, cx, box.y + box.h / 2, box.w * 1.05, box.h * 0.95, '#1fd65b3a')
    c.fillStyle = gradient(c, [0, desk, 0, H], [[0, '#12331f'], [0.25, '#0a1e12'], [1, '#030a06']])
    c.fillRect(0, desk, W, H - desk)
    c.fillStyle = '#3fbf6d55'
    c.fillRect(0, desk, W, 1.5)
    glow(c, cx, desk + H * 0.05, box.w * 0.62, H * 0.13, '#4dff8a66')
    // The stand, then the case, darker the further it is from the glass.
    fillBox(c, cx - box.w * 0.2, desk - H * 0.06, box.w * 0.4, H * 0.06, 4, '#0c140f')
    fillBox(c, cx - box.w * 0.3, desk - H * 0.014, box.w * 0.6, H * 0.03, H * 0.012, gradient(c, [0, desk - H * 0.014, 0, desk + H * 0.016], [[0, '#4b5a4b'], [1, '#141c16']]))
    fillBox(c, box.x, box.y, box.w, box.h, edge * 0.7, gradient(c, [0, box.y, 0, box.y + box.h], [[0, '#59675a'], [0.06, '#3a463b'], [0.8, '#29332a'], [1, '#141b16']]))
    fillBox(c, box.x + edge * 0.45, box.y + edge * 0.42, box.w - edge * 0.9, box.h - edge * 1.65, edge * 0.9, gradient(c, [0, box.y, 0, box.y + box.h], [[0, '#0b110c'], [0.85, '#1f5a35'], [1, '#2f7d4c']]))
    c.font = `700 ${edge * 0.42}px ${MONO}`
    c.textBaseline = 'middle'
    c.fillStyle = '#9fb3a0'
    c.fillText('STANDTRON 99', box.x + edge, box.y + box.h - edge * 0.62)
    for (let i = 0; i < 7; i++) fillBox(c, box.x + box.w - edge * (3.6 - i * 0.24), box.y + box.h - edge * 0.85, edge * 0.1, edge * 0.46, 1, '#0c120d')
    fillBox(c, box.x + box.w - edge * 1.35, box.y + box.h - edge * 0.75, edge * 0.3, edge * 0.26, 3, '#7dffa8')
    glow(c, box.x + box.w - edge * 1.2, box.y + box.h - edge * 0.62, edge * 0.7, edge * 0.7, '#4dff8a99')
    // A keyboard, wider toward us, lit from above by the screen.
    const [ky, kh, kw] = [desk + H * (tall ? 0.06 : 0.055), H * (tall ? 0.13 : 0.12), box.w * (tall ? 0.86 : 0.66)]
    const across = (u, v) => cx + (u - 0.5) * kw * (1 + v * 0.14)
    const quad = (u0, v0, u1, v1, paint, drop = 0) => {
      c.fillStyle = paint
      c.beginPath()
      for (const [u, v] of [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]) c.lineTo(across(u, v), ky + v * kh + drop)
      c.closePath()
      c.fill()
    }
    quad(-0.03, -0.1, 1.03, 1.14, '#020604', kh * 0.09)
    quad(-0.03, -0.1, 1.03, 1.14, '#26342a')
    for (let row = 0; row < 5; row++) {
      const keys = row === 4 ? [0.14, 0.14, 0.44, 0.14, 0.14] : Array(row === 3 ? 11 : 13).fill(1 / (row === 3 ? 11 : 13))
      let u = 0
      keys.forEach((w, i) => {
        quad(u + 0.006, row / 5 + 0.03, u + w - 0.006, (row + 1) / 5 - 0.02, '#0a120d', kh * 0.03)
        quad(u + 0.008, row / 5 + 0.03, u + w - 0.008, (row + 1) / 5 - 0.05, ['#6fa583', '#5d8f71', '#4b765d', '#3b5f4a', '#30503e'][row])
        if ((row * 5 + i) % 13 === 4) quad(u + 0.008, row / 5 + 0.03, u + w - 0.008, (row + 1) / 5 - 0.05, '#a7ffc6')
        u += w
      })
    }
  })

  // Typed one letter at a time, each line replacing the last, like the terminal in the film.
  let next = 150
  const lines = [['Wake up,', ...rowsOf(`${name}...`, tall ? 13 : 17)], ['The sprint', 'has you...']].map((words) => {
    const letters = words.join(' ').length
    const line = { words, at: next, speed: Math.min(42, 750 / letters) }
    next += letters * line.speed + 470
    line.until = next
    const longest = Math.max(...line.words.map((row) => row.length))
    line.size = Math.min((screen.w * 0.86) / (longest * 0.602), (screen.h * 0.72) / (line.words.length * 1.25), screen.h * 0.24)
    return line
  })
  const drawTerminal = (t) => {
    ctx.save()
    tube(ctx, screen.x, screen.y, screen.w, screen.h)
    ctx.fillStyle = gradient(ctx, [W / 2, screen.y + screen.h / 2, 0, W / 2, screen.y + screen.h / 2, screen.w * 0.75], [[0, '#0b4a24'], [0.6, '#06301a'], [1, '#02140a']])
    ctx.fill()
    ctx.clip()
    drawRain(t * 0.8, 0.16)
    const line = lines[t < lines[0].until ? 0 : 1]
    let left = Math.max(0, Math.floor((t - line.at) / line.speed))
    ctx.font = `700 ${line.size}px ${MONO}`
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillStyle = '#8dffb0'
    ctx.shadowColor = '#2bff72'
    ctx.shadowBlur = line.size * 0.45 * ratio
    const [x, y] = [screen.x + screen.w * 0.07, screen.y + screen.h * 0.47 - (line.words.length - 1) * line.size * 0.625]
    let cursor = [x, y]
    line.words.forEach((row, i) => {
      const shown = row.slice(0, left)
      left = Math.max(0, left - row.length - 1)
      if (!shown) return
      ctx.fillText(shown, x, y + i * line.size * 1.25)
      cursor = [x + ctx.measureText(shown).width + line.size * 0.1, y + i * line.size * 1.25]
    })
    if (Math.floor(t / 260) % 2 === 0 || left === 0) ctx.fillRect(cursor[0], cursor[1] - line.size * 0.45, line.size * 0.52, line.size * 0.85)
    ctx.shadowBlur = 0
    ctx.fillStyle = '#00140955'
    for (let row = screen.y - 10; row < screen.y + screen.h + 10; row += 4) ctx.fillRect(screen.x - 20, row, screen.w + 40, 1.6)
    // The refresh band that a camera would see rolling down it.
    const roll = screen.y + ((t * 0.16) % (screen.h * 1.5)) - screen.h * 0.25
    ctx.fillStyle = gradient(ctx, [0, roll, 0, roll + screen.h * 0.22], [[0, '#8dffb000'], [0.8, '#8dffb01c'], [1, '#8dffb000']])
    ctx.fillRect(screen.x - 20, roll, screen.w + 40, screen.h * 0.22)
    ctx.fillStyle = gradient(ctx, [screen.x, screen.y, screen.x + screen.w * 0.7, screen.y + screen.h], [[0, '#ffffff24'], [0.3, '#ffffff0a'], [0.31, '#ffffff00'], [1, '#ffffff00']])
    ctx.fillRect(screen.x - 20, screen.y - 20, screen.w + 40, screen.h + 40)
    ctx.restore()
  }
  const drawRoom = (t) => {
    const dive = span(t, CHOICE - 350, CHOICE + 100) ** 2
    ctx.save()
    const [cx, cy] = [W / 2, screen.y + screen.h / 2]
    ctx.translate(cx, cy)
    ctx.scale(1 + dive * 2.2, 1 + dive * 2.2)
    ctx.translate(-cx, -cy)
    ctx.globalAlpha = 1 - span(t, CHOICE - 80, CHOICE + 100)
    const alpha = ctx.globalAlpha
    if (alpha) {
      ctx.drawImage(room, 0, 0, W, H)
      if (alpha === 1) drawTerminal(t)
      // The white rabbit goes by along the desk.
      const hop = (t - 1350) / 1150
      if (hop > 0 && hop < 1) {
        const size = Math.min(W * 0.2, H * 0.17)
        const beat = (hop * 5) % 1
        ctx.save()
        ctx.translate(W + size - hop * (W + size * 2), desk + H * 0.055 - Math.sin(beat * Math.PI) * size * 0.42)
        ctx.rotate((beat - 0.5) * -0.35)
        ctx.font = `${size}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'alphabetic'
        ctx.fillStyle = '#fff'
        ctx.fillText('🐇', 0, 0)
        ctx.restore()
      }
    }
    ctx.restore()
  }

  // --- The choice --------------------------------------------------------------
  const lens = tall ? W * 0.205 : H * 0.215
  const eyes = { x: W / 2, y: H * (tall ? 0.41 : 0.42), apart: lens * 1.17 }
  const face = layer(W, H, ratio, drawFace(eyes.x, eyes.y, lens))
  const PILLS = [
    { side: -1, words: 'SNOOZE', colors: ['#a9d0ff', '#2f7bff', '#0b2f9e'], ink: '#8fc0ff' },
    { side: 1, words: 'STAND UP', colors: ['#ffc0c0', '#ff2b3d', '#8f0a18'], ink: '#ff8a90' },
  ]
  const glasses = PILLS.map(({ side }) =>
    layer(lens * 2.4, lens * 2.4, ratio, (c) => {
      c.translate(lens * 1.2, lens * 1.2)
      c.save()
      c.beginPath()
      c.arc(0, 0, lens, 0, 7)
      c.clip()
      c.fillStyle = gradient(c, [0, -lens, 0, lens], [[0, '#0b2c18'], [0.5, '#04150b'], [1, '#010503']])
      c.fillRect(-lens, -lens, lens * 2, lens * 2)
      glow(c, 0, 0.1 * lens, lens, lens * 0.9, '#3fbf6d44')
      drawPalm(c, lens * 0.98, side)
      c.restore()
    }),
  )
  const drawGlasses = (t) => {
    const metal = (x) => gradient(ctx, [x - lens, eyes.y - lens, x + lens, eyes.y + lens], [[0, '#e9fff1'], [0.3, '#5c7a68'], [0.55, '#c9e8d5'], [0.8, '#33493c'], [1, '#a5c9b3']])
    ctx.lineWidth = lens * 0.07
    ctx.strokeStyle = metal(eyes.x)
    ctx.beginPath()
    ctx.moveTo(eyes.x - eyes.apart + lens * 0.98, eyes.y - lens * 0.1)
    ctx.quadraticCurveTo(eyes.x, eyes.y - lens * 0.42, eyes.x + eyes.apart - lens * 0.98, eyes.y - lens * 0.1)
    ctx.stroke()
    const picked = span(t, PICK, PICK + 250)
    PILLS.forEach(({ side, words, colors, ink }, i) => {
      const x = eyes.x + side * eyes.apart
      const shown = smooth(span(t, CHOICE + 100 + i * 180, CHOICE + 480 + i * 180))
      const refused = i ? 0 : picked
      ctx.drawImage(glasses[i], x - lens * 1.2, eyes.y - lens * 1.2, lens * 2.4, lens * 2.4)
      ctx.save()
      ctx.beginPath()
      ctx.arc(x, eyes.y, lens, 0, 7)
      ctx.clip()
      const float = Math.sin(t / 260 + i * 2) * lens * 0.025
      ctx.globalAlpha = shown * (1 - refused * 0.85)
      if (!i || t < PICK) drawPill(ctx, x, eyes.y + lens * (0.2 + (1 - shown) * 0.5) + float, lens * 0.52, ...colors)
      ctx.globalAlpha = 1
      ctx.fillStyle = `rgba(0,5,2,${1 - shown + refused * 0.6})`
      ctx.fillRect(x - lens, eyes.y - lens, lens * 2, lens * 2)
      // Light slides over the glass.
      ctx.strokeStyle = '#ffffff40'
      ctx.lineWidth = lens * 0.09
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.arc(x, eyes.y, lens * 0.84, Math.PI * 1.08, Math.PI * 1.42)
      ctx.stroke()
      const slide = x - lens * 2 + span(t, CHOICE + 150, CHOICE + 1000) * lens * 4
      ctx.fillStyle = '#ffffff2e'
      ctx.beginPath()
      ctx.moveTo(slide, eyes.y - lens)
      ctx.lineTo(slide + lens * 0.4, eyes.y - lens)
      ctx.lineTo(slide - lens * 0.4, eyes.y + lens)
      ctx.lineTo(slide - lens * 0.8, eyes.y + lens)
      ctx.fill()
      ctx.restore()
      ctx.strokeStyle = '#010302'
      ctx.lineWidth = lens * 0.13
      ctx.beginPath()
      ctx.arc(x, eyes.y, lens, 0, 7)
      ctx.stroke()
      ctx.strokeStyle = metal(x)
      ctx.lineWidth = lens * 0.07
      ctx.stroke()
      const size = Math.min(lens * 0.42, (lens * 2.15) / (words.length * 0.72))
      ctx.font = `900 ${size * (i ? 1 + picked * 0.08 : 1)}px ${FONT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.globalAlpha = shown * (1 - refused * 0.8)
      ctx.lineWidth = size * 0.3
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#010503'
      ctx.strokeText(words, x, eyes.y + lens * 1.42)
      ctx.fillStyle = i && picked ? '#fff' : ink
      ctx.fillText(words, x, eyes.y + lens * 1.42)
      ctx.globalAlpha = 1
    })
  }
  const drawChoice = (t) => {
    const near = 1 + 0.06 * span(t, CHOICE, TAKEN)
    ctx.save()
    ctx.globalAlpha = span(t, CHOICE - 80, CHOICE + 150)
    ctx.translate(eyes.x, eyes.y)
    ctx.scale(near, near)
    ctx.translate(-eyes.x, -eyes.y)
    ctx.drawImage(face, 0, 0, W, H)
    if (t > CHOICE) drawGlasses(t)
    ctx.restore()
    if (t < PICK) return
    // The red one comes out of the glass and at you.
    const p = span(t, PICK, TAKEN) ** 2.2
    const from = eyes.x + eyes.apart * near
    drawPill(ctx, from + (W / 2 - from) * p, eyes.y + lens * 0.2 + (H / 2 - eyes.y) * p, lens * 0.52 * near + Math.max(W, H) * 0.85 * p, ...PILLS[1].colors)
  }

  // --- The truth ---------------------------------------------------------------
  // His face again, as characters: how bright each one is comes from the picture of him.
  const looks = layer(columns, rows, 1, (c) => {
    c.drawImage(face, 0, 0, columns, rows)
    for (const side of [-1, 1]) {
      c.strokeStyle = '#d8ffe6'
      c.lineWidth = 1.4
      c.beginPath()
      c.arc((eyes.x + side * eyes.apart) / cell, eyes.y / cell, lens / cell, 0, 7)
      c.stroke()
    }
  })
    .getContext('2d')
    .getImageData(0, 0, columns, rows).data
  const drawDissolve = (t) => {
    const age = t - TAKEN
    if (age > 1100) return
    for (let x = 0; x < columns; x++) {
      const falling = Math.max(0, age - 120 - noise(x) * 380)
      const drop = falling * falling * 0.0019
      for (let y = 0; y < rows; y++) {
        const light = looks[(y * columns + x) * 4 + 1] / 120
        if (light < 0.12 || y * cell + drop > H) continue
        ctx.globalAlpha = clamp(light) * (1 - span(age, 700, 1100))
        stamp(y * 5 + x * 11 + Math.floor(t / 110), light > 0.8 ? 0 : light > 0.4 ? 1 : 2, x * cell, y * cell + drop)
      }
    }
    ctx.globalAlpha = 1
  }

  const heading = rowsOf(`${name},`, tall ? 11 : 20)
  const fit = (c, rowsToFit, most, wide) => {
    c.font = `900 100px ${FONT}`
    return Math.min(most, (wide * 100) / Math.max(...rowsToFit.map((row) => c.measureText(row).width)))
  }
  const nameSize = fit(ctx, heading, (H * (tall ? 0.15 : 0.2)) / Math.max(1, heading.length * 0.65), W * 0.92)
  const nameH = heading.length * nameSize * 1.12
  const nameTop = H * (tall ? 0.36 : 0.25) - nameH / 2
  const writeName = (c, how) => heading.forEach((row, i) => c[how](row, W / 2, (i + 0.55) * nameSize * 1.12))
  const lettered = (solid) =>
    layer(W, nameH, ratio, (c) => {
      c.font = `900 ${nameSize}px ${FONT}`
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      if (solid) {
        c.lineJoin = 'round'
        c.lineWidth = nameSize * 0.16
        c.strokeStyle = '#021a0b'
        writeName(c, 'strokeText')
        c.fillStyle = gradient(c, [0, 0, 0, nameH], [[0, '#ffffff'], [1, '#9dffbd']])
        writeName(c, 'fillText')
        return
      }
      c.fillStyle = '#0f8a3c'
      writeName(c, 'fillText')
      c.globalCompositeOperation = 'source-atop'
      const small = Math.max(7, nameSize / 6)
      c.font = `700 ${small}px monospace`
      c.fillStyle = '#eafff1'
      for (let x = 0, n = 0; x < W; x += small * 0.9) for (let y = 0; y < nameH + small; y += small * 0.95) c.fillText(GLYPHS[(n++ * 17) % GLYPHS.length], x, y)
    })
  const coded = lettered(false)
  const solid = lettered(true)
  const drawName = (t) => {
    // It falls in as strips of code, each with a tail, and sets into letters once it has landed.
    const strip = Math.max(6, W / 70)
    const set = span(t, NAMED, NAMED + 250)
    if (set < 1) {
      for (let i = 0; i * strip < W; i++) {
        const p = span(t, TAKEN + 150 + noise(i + 40) * 420, TAKEN + 560 + noise(i + 40) * 420)
        if (!p) continue
        const wide = Math.min(strip, W - i * strip)
        const fall = (1 - p * p) * (nameTop + nameH)
        for (let k = p < 1 ? 5 : 0; k >= 0; k--) {
          ctx.globalAlpha = (1 - k / 6) * (k ? 0.5 : 1)
          ctx.drawImage(coded, i * strip * ratio, 0, wide * ratio, coded.height, i * strip, nameTop - fall - k * nameSize * 0.32, wide, nameH)
        }
      }
    }
    ctx.globalAlpha = set
    if (set) ctx.drawImage(solid, 0, nameTop, W, nameH)
    ctx.globalAlpha = 1
  }

  // "BACKLOG" bends like the spoon did, then stands up straight.
  const size = {}
  size.small = fit(ctx, ['THERE IS NO'], H * (tall ? 0.08 : 0.13), W * 0.8)
  size.big = fit(ctx, ['BACKLOG'], H * (tall ? 0.2 : 0.32), W * (tall ? 0.94 : 0.86))
  const word = layer(W, size.big * 1.3, ratio, (c) => {
    c.font = `900 ${size.big}px ${FONT}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    c.lineWidth = size.big * 0.14
    c.strokeStyle = '#021a0b'
    c.strokeText('BACKLOG', W / 2, size.big * 0.65)
    c.fillStyle = gradient(c, [0, size.big * 0.25, 0, size.big], [[0, '#b6ff9e'], [0.5, '#39ff14'], [1, '#0fae2c']])
    c.fillText('BACKLOG', W / 2, size.big * 0.65)
  })
  const drawTruth = (t) => {
    const p = span(t, TRUTH, TRUTH + 180)
    const top = nameTop + nameH + H * (tall ? 0.05 : 0.03)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.font = `900 ${size.small * (1.6 - p * 0.6)}px ${FONT}`
    ctx.globalAlpha = p
    ctx.lineWidth = size.small * 0.2
    ctx.strokeStyle = '#021a0b'
    ctx.strokeText('THERE IS NO', W / 2, top + size.small * 0.55)
    ctx.fillStyle = '#eafff1'
    ctx.fillText('THERE IS NO', W / 2, top + size.small * 0.55)
    const q = span(t, TRUTH + 200, TRUTH + 380)
    const age = Math.max(0, t - TRUTH - 200)
    const bend = Math.exp(-age / 420) * Math.cos(age / 95) * size.big * 0.75
    ctx.globalAlpha = q
    for (let x = 0; x < W; x += 3) {
      const u = (x / W - 0.5) * 2
      ctx.drawImage(word, x * ratio, 0, 3 * ratio, word.height, x, top + size.small * 1.12 + bend * (0.4 - u * u), 3.3, size.big * 1.3)
    }
    ctx.globalAlpha = 1
  }

  const reduced = prefersReducedMotion()
  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    let t = now - began
    canvas.style.opacity = clamp((duration - t) / 220)
    // Reduced motion gets four still pictures: both lines, the pills and the truth.
    if (reduced) t = t < lines[0].until ? lines[0].until - 300 : t < CHOICE ? 2340 : t < TAKEN ? PICK - 100 : duration - 300
    ctx.fillStyle = stage
    ctx.fillRect(0, 0, W, H)
    if (t < TAKEN) {
      drawRain(t, 0.34)
      if (t < CHOICE + 100) drawRoom(t)
      if (t > CHOICE - 80) drawChoice(t)
    } else {
      drawRain(t, 0.35 + 0.45 * span(t, TAKEN, TAKEN + 500) - 0.3 * span(t, NAMED, TRUTH + 300))
      drawDissolve(t)
      const dim = span(t, NAMED, TRUTH + 300)
      ctx.globalAlpha = dim
      glow(ctx, W / 2, nameTop + H * 0.22, W * 0.75, H * 0.42, '#010a04cc')
      ctx.globalAlpha = 1
      drawName(t)
      if (t > TRUTH) drawTruth(t)
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  playTypewriter(0.7)
  later(() => playTypewriter(0.7), 1350)
  later(() => playWhoosh(0.4), CHOICE)
  later(() => playPowerUp(), PICK)
  later(() => {
    flash(container, { color: '#39ff14', duration: 200 })
    screenShake(container, { duration: 300 })
    playThump()
    playSample(RINGTONE)
  }, TAKEN)
  later(() => playThump(), TRUTH + 200)
}
