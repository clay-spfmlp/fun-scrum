// "Wait for it", say the lights, and then a bass drops. The fish. Tonight's DJ is the winner.
import { confettiBurst, flash, screenShake } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playRiser, playSample } from '../sound'

const FISH = '/images/bass.webp'
const MUSIC = '/sounds/bass-drop.mp3'

export const duration = 6600
export const assets = [FISH, MUSIC]
export const stage = '#0a0218'

// The clip opens with 0.35s of silence and has next to no build of its own. So a synth riser does the
// build, everything stops for a moment, and the clip starts early enough for its hit to meet the fish.
const FREEZE = 1500
const DROP = 2000
const CLIP_LEAD = 340
// Measured from the clip: the beat, and when the bass comes in again after its gaps.
const BEAT = 430
const HITS = [0, 1300, 2800, 3450]

const FONT = '"Arial Black", system-ui, sans-serif'
const [PINK, BLUE, VIOLET, GOLD] = ['#ff2e93', '#35d6ff', '#9b5cff', '#ffd166']

const clamp = (n) => Math.max(0, Math.min(1, n))
const span = (t, from, to) => clamp((t - from) / (to - from))
// Looks random, but is the same every time.
const noise = (n) => Math.abs(Math.sin(n * 113.3 + 2) * 43758.5) % 1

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

function gradient(ctx, box, stops) {
  const paint = box.length === 6 ? ctx.createRadialGradient(...box) : ctx.createLinearGradient(...box)
  stops.forEach(([at, color]) => paint.addColorStop(at, color))
  return paint
}

function fillBox(ctx, x, y, w, h, r, paint) {
  ctx.fillStyle = paint
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

function disc(ctx, x, y, r, paint) {
  ctx.fillStyle = paint
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0, r), 0, 7)
  ctx.fill()
}

const glow = (color) =>
  layer(128, 128, 1, (c) => disc(c, 64, 64, 64, gradient(c, [64, 64, 0, 64, 64, 64], [[0, '#ffffff'], [0.12, color], [0.4, `${color}55`], [1, `${color}00`]])))

// A beam from a lamp at the top left corner of the picture, pointing right.
const beamArt = (color) =>
  layer(600, 120, 1, (c) => {
    c.fillStyle = gradient(c, [0, 0, 600, 0], [[0, '#ffffff'], [0.06, color], [0.5, `${color}66`], [1, `${color}00`]])
    for (let i = 0; i < 8; i++) {
      c.globalAlpha = 0.17
      c.beginPath()
      c.moveTo(0, 58)
      c.lineTo(600, i * 7)
      c.lineTo(600, 120 - i * 7)
      c.lineTo(0, 62)
      c.fill()
    }
  })

// One of the crowd from behind, arms up. Drawn with a lit edge, since all the light is in front of them.
const drawFan = (kind, light, shade) => (c) => {
  const body = gradient(c, [0, -140, 0, 150], shade)
  const arm = (points, hand) => {
    for (const [width, color, dy] of [[25, light, -1], [23, body, 1]]) {
      c.strokeStyle = color
      c.lineWidth = width
      c.lineCap = c.lineJoin = 'round'
      c.beginPath()
      points.forEach(([x, y]) => c.lineTo(x, y + dy))
      c.stroke()
    }
    const [x, y] = points.at(-1)
    for (const [grow, color] of [[2, light], [0, body]]) {
      c.strokeStyle = color
      c.lineCap = 'round'
      if (hand === 'open') {
        for (let i = 0; i < 5; i++) {
          const angle = -Math.PI / 2 + (i - 2) * 0.36
          c.lineWidth = 6.5 + grow
          c.beginPath()
          c.moveTo(x, y - 4)
          c.lineTo(x + Math.cos(angle) * 25, y - 6 + Math.sin(angle) * (i === 0 || i === 4 ? 19 : 26))
          c.stroke()
        }
      } else if (hand === 'horns') {
        for (const side of [-9, 9]) {
          c.lineWidth = 7 + grow
          c.beginPath()
          c.moveTo(x + side * 0.8, y)
          c.lineTo(x + side, y - 31)
          c.stroke()
        }
      }
      disc(c, x, y - 5, 13 + grow / 2, color)
    }
  }
  const poses = [
    [[[-42, 0], [-62, -62], [-44, -128]], 'open', [[42, 0], [68, -58], [58, -122]], 'open'],
    [[[-42, 0], [-66, -52], [-58, -112]], 'fist', [[42, 0], [60, -66], [36, -138]], 'horns'],
    [[[-42, 0], [-58, -70], [-68, -136]], 'fist', [[42, 0], [58, -64], [40, -130]], 'open'],
    [[[-42, 0], [-66, -54], [-52, -116]], 'horns', [[42, 0], [70, -50], [66, -118]], 'fist'],
  ][kind]
  c.translate(100, 170)
  arm(poses[0], poses[1])
  arm(poses[2], poses[3])
  for (const [dy, color] of [[-3, light], [0, body]]) {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(-60, 260)
    c.bezierCurveTo(-62, 40, -66, -8, -34, -18)
    c.quadraticCurveTo(-15, -22, -14, -40)
    c.lineTo(14, -40)
    c.quadraticCurveTo(15, -22, 34, -18)
    c.bezierCurveTo(66, -8, 62, 40, 60, 260)
    c.translate(0, dy)
    c.fill()
    c.beginPath()
    c.ellipse(0, -58, 25, 30, 0, 0, 7)
    c.fill()
    if (kind === 1) for (const side of [-1, 1]) disc(c, side * 21, -78, 12, color)
    if (kind === 2) {
      c.beginPath()
      c.ellipse(0, -72, 28, 19, 0, Math.PI, 0)
      c.rect(-42, -74, 62, 6)
      c.fill()
    }
    if (kind === 3) {
      c.beginPath()
      c.ellipse(0, -44, 32, 42, 0, 0, 7)
      c.fill()
    }
    c.translate(0, -dy)
  }
}

export function run(container, { winner } = {}) {
  const name = (winner || 'YOU').toUpperCase()
  const [W, H] = [window.innerWidth, window.innerHeight]
  const tall = H > W
  const ratio = Math.min(tall ? 2 : 1.5, window.devicePixelRatio || 1)
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.width = W * ratio
  canvas.height = H * ratio
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:42'
  const ctx = canvas.getContext('2d')
  spawn(container, canvas, duration)

  const fish = new Image()
  fish.src = FISH

  // The desk holds the name, the fish lies on the desk, and the crowd fills whatever is below.
  const desk = tall ? { w: W * 0.98, h: H * 0.15, y: H * 0.575 } : { w: Math.min(W * 0.62, H * 1.15), h: H * 0.2, y: H * 0.6 }
  desk.x = (W - desk.w) / 2
  const fishW = tall ? W * 0.96 : Math.min(W * 0.66, H * 1.15)
  const floor = desk.y + desk.h
  const tower = tall ? { w: W * 0.27, top: H * 0.225 } : { w: Math.min(W * 0.17, H * 0.32), top: H * 0.13 }
  tower.h = floor - tower.top
  const cones = Array.from({ length: tall ? 4 : 3 }, (_, i, all = tall ? 4 : 3) => {
    const each = tower.h / all
    return { y: (i + 0.5) * each, each, r: Math.min(tower.w * 0.4, each * 0.4) }
  })
  const ceiling = H * (tall ? 0.03 : 0.045)

  const lamp = { [PINK]: glow(PINK), [BLUE]: glow(BLUE), [VIOLET]: glow(VIOLET), [GOLD]: glow(GOLD) }
  const beams = { [PINK]: beamArt(PINK), [BLUE]: beamArt(BLUE), [VIOLET]: beamArt(VIOLET) }

  const cabinet = layer(tower.w, tower.h, ratio, (c) => {
    cones.forEach(({ y, each, r }) => {
      fillBox(c, 1, y - each / 2 + 1, tower.w - 2, each - 2, tower.w * 0.05, gradient(c, [0, 0, tower.w, 0], [[0, '#3a2458'], [0.12, '#1d1030'], [0.88, '#160b26'], [1, '#2d1a48']]))
      fillBox(c, tower.w * 0.05, y - each / 2 + tower.w * 0.05, tower.w * 0.9, each - tower.w * 0.1, tower.w * 0.04, '#0c0618')
      for (const sx of [0.09, 0.91]) for (const sy of [-1, 1]) disc(c, tower.w * sx, y + sy * (each / 2 - tower.w * 0.09), tower.w * 0.018, '#8d7aa8')
      disc(c, tower.w / 2, y, r * 1.12, gradient(c, [0, y - r, 0, y + r], [[0, '#8f7bb0'], [0.5, '#3c2c55'], [1, '#6a5688']]))
      disc(c, tower.w / 2, y, r * 1.02, '#07030f')
    })
  })
  const cone = layer(200, 200, 1, (c) => {
    disc(c, 100, 100, 98, gradient(c, [100, 100, 60, 100, 100, 98], [[0, '#1a1226'], [0.6, '#4a3a60'], [0.8, '#2a1d3c'], [1, '#120a1e']]))
    disc(c, 100, 100, 78, gradient(c, [100, 100, 10, 100, 100, 78], [[0, '#0b0614'], [0.7, '#2b2040'], [1, '#584673']]))
    c.strokeStyle = '#00000055'
    for (let r = 40; r < 78; r += 9) {
      c.beginPath()
      c.arc(100, 100, r, 0, 7)
      c.stroke()
    }
    disc(c, 100, 100, 31, gradient(c, [90, 86, 2, 100, 100, 33], [[0, '#c9b8e6'], [0.4, '#5d4a7c'], [1, '#1a1029']]))
  })

  const deskArt = layer(desk.w, desk.h * 1.12, ratio, (c) => {
    const { w, h } = desk
    // Two decks and a mixer, seen edge on.
    fillBox(c, w * 0.02, 0, w * 0.96, h * 0.13, h * 0.03, gradient(c, [0, 0, 0, h * 0.13], [[0, '#7d6a9c'], [1, '#2a1b40']]))
    for (let i = 0; i < 14; i++) disc(c, w * (0.4 + i * 0.0155), h * 0.065, h * 0.02, [PINK, BLUE, GOLD][i % 3])
    fillBox(c, 0, h * 0.11, w, h * 0.95, h * 0.05, gradient(c, [0, 0, 0, h], [[0, '#2c1a47'], [1, '#0d0519']]))
    fillBox(c, w * 0.015, h * 0.17, w * 0.97, h * 0.83, h * 0.03, '#05010c')
  })
  const nameArt = layer(desk.w * 0.97, desk.h * 0.83, ratio, (c) => {
    const [w, h] = [desk.w * 0.97, desk.h * 0.83]
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const line = (words, y, most, color) => {
      c.font = `900 100px ${FONT}`
      const size = Math.min(most, (w * 92) / c.measureText(words).width)
      c.font = `900 ${size}px ${FONT}`
      c.shadowColor = color
      c.shadowBlur = size * 0.3 * ratio
      c.fillStyle = color
      c.fillText(words, w / 2, y)
      c.shadowBlur = 0
      c.fillStyle = '#ffffffcc'
      c.fillText(words, w / 2, y)
    }
    line('TONIGHT ON THE BASS', h * 0.17, h * 0.16, BLUE)
    // A long name gets two lines, cut at the space nearest the middle.
    const spaces = [...name.matchAll(/ /g)].map((m) => m.index)
    const cut = name.length > 15 && spaces.length ? spaces.reduce((a, b) => (Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a)) : 0
    if (cut) {
      line(`DJ ${name.slice(0, cut)}`, h * 0.45, h * 0.33, PINK)
      line(name.slice(cut + 1), h * 0.79, h * 0.33, PINK)
    } else line(`DJ ${name}`, h * 0.62, h * 0.56, PINK)
    // The dots of an LED screen.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#00000066'
    for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1)
  })

  // Three rows of people, the nearest the biggest and the darkest, each with the color of the stage on their edges.
  const shades = [
    [[0, '#a8479f'], [1, '#4b1f80']],
    [[0, '#5a2390'], [1, '#2b1057']],
    [[0, '#1b0838'], [1, '#080114']],
  ]
  const fanArt = shades.map((shade) => [0, 1, 2, 3].flatMap((kind) => [PINK, BLUE].map((light) => layer(200, 430, 1.2, drawFan(kind, light, shade)))))
  const crowd = [0, 1, 2].flatMap((row) => {
    const size = H * (tall ? 0.00092 : 0.00105) * [0.55, 0.76, 1.06][row]
    const gap = [104, 118, 138][row] * size
    const count = Math.ceil(W / gap) + 2
    return Array.from({ length: count }, (_, i) => ({
      x: (i - 0.5) * gap + noise(i + row * 50) * gap * 0.4,
      y: H * (tall ? [0.862, 0.93, 1.02] : [0.93, 0.99, 1.09])[row] + noise(i * 3 + row) * H * 0.012,
      size: size * (0.92 + noise(i + row * 9) * 0.18),
      art: fanArt[row][Math.floor(noise(i * 7 + row * 31) * 8)],
      late: noise(i + row * 77) * 70,
      row,
    }))
  })

  const kickAt = (t) => {
    if (t < DROP) return 0
    const since = t - DROP
    const hit = Math.max(0, ...HITS.map((h) => (since >= h ? Math.exp(-(since - h) / 260) * 1.5 : 0)))
    return Math.max(hit, Math.exp(-(since % BEAT) / 130))
  }

  const drawWall = (t, light, kick) => {
    ctx.fillStyle = gradient(ctx, [W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.max(W, H) * 0.72], [[0, '#5a1391'], [0.5, '#27085a'], [1, '#0a0218']])
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = `rgba(4,0,12,${0.94 - light * 0.94})`
    ctx.fillRect(0, 0, W, H)
    // A wall of lights behind the desk, its bars jumping with the music.
    const bars = tall ? 15 : 30
    const cell = W / bars
    const high = Math.floor((desk.y - H * 0.06) / (cell * 0.62))
    for (let i = 0; i < bars; i++) {
      const middle = 1 - Math.abs(i / (bars - 1) - 0.5) * 1.1
      const build = t < FREEZE ? 0.12 + 0.5 * (t / FREEZE) * (0.6 + 0.4 * Math.sin(t / 70 + i * 1.7)) : 0
      const level = t < DROP ? build * middle : middle * (0.35 + 0.65 * kick) * (0.65 + 0.35 * Math.sin(t / 90 + i * 2.1))
      for (let k = 0; k < high * level; k++) {
        ctx.globalAlpha = 0.5 * light + 0.12
        ctx.fillStyle = k / high > 0.62 ? PINK : k / high > 0.32 ? VIOLET : '#3a6bff'
        ctx.fillRect(i * cell + cell * 0.12, desk.y - k * cell * 0.62, cell * 0.76, cell * 0.46)
      }
    }
    ctx.globalAlpha = 1
  }

  const drawLights = (t, kick, front) => {
    ctx.globalCompositeOperation = 'lighter'
    const count = tall ? 6 : 10
    const on = t > DROP ? 0.55 + 0.45 * kick : t < FREEZE ? 0.25 + 0.4 * (t / FREEZE) : 0
    const long = Math.hypot(W, H)
    for (let i = 0; i < count; i++) {
      if ((i % 3 === 0) !== front) continue
      const x = ((i + 0.5) / count) * W
      const color = [PINK, BLUE, VIOLET][(i + Math.floor(Math.max(0, t - DROP) / (BEAT * 2))) % 3]
      const sway = t > DROP ? Math.sin((t - DROP) / 380 + i * 0.9) * 0.62 : (0.5 - i / (count - 1)) * 1.5 * (t / FREEZE)
      ctx.save()
      ctx.translate(x, ceiling)
      ctx.rotate(Math.PI / 2 + sway)
      ctx.globalAlpha = on * (front ? 0.55 : 0.95)
      const wide = W * (tall ? 0.42 : 0.2)
      ctx.drawImage(beams[color], 0, -wide / 2, long * 0.95, wide)
      ctx.restore()
      ctx.globalAlpha = on
      const r = (tall ? W * 0.13 : W * 0.05) * (0.7 + kick * 0.4)
      ctx.drawImage(lamp[color], x - r, ceiling - r, r * 2, r * 2)
    }
    // Thin lasers fan out from behind the desk.
    if (t > DROP && !front) {
      ctx.lineCap = 'round'
      const sweep = Math.sin((t - DROP) / 520) * 0.35
      for (let i = 0; i < 14; i++) {
        const angle = -Math.PI / 2 + (i - 6.5) * (0.2 + 0.03 * Math.sin((t - DROP) / 300)) + sweep
        const [x, y] = [W / 2 + (i - 6.5) * W * 0.012, desk.y]
        const color = i % 2 ? '#3dffb0' : BLUE
        for (const [width, alpha] of [[tall ? 7 : 9, 0.16], [2, 0.85]]) {
          ctx.globalAlpha = alpha * (0.5 + 0.5 * kick)
          ctx.strokeStyle = color
          ctx.lineWidth = width
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x + Math.cos(angle) * long, y + Math.sin(angle) * long)
          ctx.stroke()
        }
      }
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  const drawTruss = (light) => {
    const h = H * (tall ? 0.022 : 0.032)
    ctx.strokeStyle = light > 0.4 ? '#7b64a3' : '#2a1d3e'
    ctx.lineWidth = Math.max(2, h * 0.13)
    ctx.beginPath()
    for (const y of [ceiling - h, ceiling]) {
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
    }
    for (let x = 0; x < W; x += h * 2) {
      ctx.moveTo(x, ceiling)
      ctx.lineTo(x + h, ceiling - h)
      ctx.lineTo(x + h * 2, ceiling)
    }
    ctx.stroke()
  }

  const drawTowers = (t, light, kick) => {
    for (const side of [0, 1]) {
      const x = side ? W - tower.w * (tall ? 0.93 : 1.12) : tower.w * (tall ? -0.07 : 0.12)
      ctx.drawImage(cabinet, x, tower.top, tower.w, tower.h)
      cones.forEach(({ y, r }, i) => {
        // The paper comes toward you on each beat, and the big hits nearly throw it out.
        const push = t < DROP ? (t < FREEZE ? 0.03 * Math.sin(t / 25) * (t / FREEZE) : 0) : kick * 0.16 + Math.sin(t / 14 + i) * 0.015
        const size = r * (0.9 + push)
        const [cx, cy] = [x + tower.w / 2, tower.top + y]
        ctx.drawImage(cone, cx - size, cy - size, size * 2, size * 2)
        const dust = r * (0.32 + push * 1.1)
        disc(ctx, cx, cy, dust, gradient(ctx, [cx - dust * 0.3, cy - dust * 0.4, 0, cx, cy, dust], [[0, '#e3d6ff'], [0.5, '#6d5a90'], [1, '#1e1230']]))
        if (t > DROP) {
          ctx.globalCompositeOperation = 'lighter'
          ctx.strokeStyle = (i + side) % 2 ? PINK : BLUE
          ctx.lineWidth = Math.max(2, r * 0.07)
          for (const [grow, alpha] of [[1.07, 0.35 + 0.6 * kick], [1.07 + ((t - DROP) % BEAT) / BEAT * 0.6, 0.6 * (1 - ((t - DROP) % BEAT) / BEAT)]]) {
            ctx.globalAlpha = clamp(alpha)
            ctx.beginPath()
            ctx.arc(cx, cy, r * grow, 0, 7)
            ctx.stroke()
          }
          ctx.globalAlpha = 1
          ctx.globalCompositeOperation = 'source-over'
        }
      })
      ctx.fillStyle = `rgba(6,0,16,${0.85 * (1 - light)})`
      ctx.fillRect(x, tower.top, tower.w, tower.h)
    }
  }

  const drawDesk = (t, light, kick) => {
    const jolt = Math.max(0, 1 - (t - DROP) / 260) * (t > DROP) * H * 0.018
    ctx.drawImage(deskArt, desk.x, desk.y + jolt, desk.w, desk.h * 1.12)
    ctx.fillStyle = `rgba(6,0,16,${0.8 * (1 - light)})`
    ctx.fillRect(desk.x, desk.y + jolt, desk.w, desk.h * 1.12)
    // The sign waits for the drop: before it there is only a question.
    const [x, y, w, h] = [desk.x + desk.w * 0.015, desk.y + desk.h * 0.17 + jolt, desk.w * 0.97, desk.h * 0.83]
    if (t > DROP) {
      ctx.globalAlpha = 0.85 + 0.15 * kick
      ctx.drawImage(nameArt, x, y, w, h)
      ctx.globalAlpha = 1
      ctx.strokeStyle = GOLD
      ctx.lineWidth = Math.max(3, h * 0.035)
      ctx.setLineDash([h * 0.1, h * 0.1])
      ctx.lineDashOffset = -t * 0.06
      ctx.strokeRect(x, y, w, h)
      ctx.setLineDash([])
    } else if (t < FREEZE) {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = `900 ${h * 0.5}px ${FONT}`
      ctx.fillStyle = '#b79bff'
      ctx.fillText('DJ ???', W / 2, y + h * 0.54)
    }
  }

  // The fish is laid out on a sheet 1060 wide, headphones and all.
  const drawFish = (t, kick) => {
    const fall = span(t, DROP - 230, DROP)
    if (!fall || !fish.complete) return
    const since = t - DROP
    let [y, sx, sy, turn] = [-(1 - fall * fall) * H, 1, 1, 0]
    if (since > 0) {
      const squash = Math.exp(-since / 190) * Math.cos(since / 62)
      sx = 1 + squash * 0.16
      sy = 1 - squash * 0.4
      // Then it dances, nose and tail in turn, off the desk on the big hits.
      const beat = Math.sin((since / BEAT) * Math.PI)
      const settled = span(since, 300, 600)
      turn = beat * 0.06 * settled
      y = -Math.abs(Math.sin((since / BEAT) * Math.PI)) * H * 0.028 * settled
      sy *= 1 + (kick - 0.4) * 0.05 * settled
    }
    const scale = fishW / 1060
    ctx.save()
    ctx.translate(W / 2, desk.y + H * 0.012 + y)
    ctx.rotate(turn)
    ctx.scale(sx * scale, sy * scale)
    ctx.translate(-800, -700)
    ctx.drawImage(fish, 270, 300, 1060, 416)
    // Headphones: a padded band over the head, and a cup with a light in it.
    ctx.lineCap = 'round'
    for (const [width, color] of [[36, '#4a0a2c'], [28, PINK], [8, '#ffb3d6']]) {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.beginPath()
      ctx.moveTo(470, 425)
      ctx.bezierCurveTo(450, 300, 560, 255, 650, 335)
      ctx.stroke()
    }
    fillBox(ctx, 420, 384, 98, 132, 42, '#4a0a2c')
    fillBox(ctx, 426, 390, 86, 120, 38, gradient(ctx, [426, 390, 512, 510], [[0, '#ff7ab8'], [0.5, PINK], [1, '#a30f58']]))
    fillBox(ctx, 444, 412, 50, 76, 24, '#2a0a4a')
    disc(ctx, 469, 450, 15 + kick * 7, since > 0 ? BLUE : '#4a3a70')
    const glass = new Path2D('M306 446Q306 438 316 438H452Q462 438 460 450C456 500 432 526 392 526 344 526 312 500 306 446Z')
    ctx.fillStyle = gradient(ctx, [0, 438, 0, 526], [[0, '#0b0b16'], [0.55, '#3c1466'], [1, PINK]])
    ctx.fill(glass)
    ctx.strokeStyle = GOLD
    ctx.lineWidth = 9
    ctx.stroke(glass)
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(306, 444)
    ctx.quadraticCurveTo(290, 436, 282, 450)
    ctx.stroke()
    ctx.save()
    ctx.clip(glass)
    const slide = 280 + ((Math.max(0, since) * 0.3) % 420)
    ctx.fillStyle = '#ffffff99'
    ctx.beginPath()
    for (const [x, gy] of [[slide, 430], [slide + 32, 430], [slide - 8, 530], [slide - 40, 530]]) ctx.lineTo(x, gy)
    ctx.fill()
    ctx.restore()
    ctx.restore()
  }

  const drawSlam = (t) => {
    const since = t - DROP
    if (since < 0) return
    const y = desk.y
    // Rings go out on the slam, and again whenever the bass comes back.
    HITS.forEach((at, n) => {
      const age = (since - at) / (n ? 620 : 900)
      if (age <= 0 || age >= 1) return
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < (n ? 1 : 3); i++) {
        const p = clamp(age * 1.2 - i * 0.12)
        if (!p) continue
        ctx.globalAlpha = (1 - p) * (n ? 0.5 : 0.9)
        ctx.strokeStyle = [BLUE, PINK, '#ffffff'][(i + n) % 3]
        ctx.lineWidth = Math.max(1, (1 - p) * Math.min(W, H) * 0.075)
        ctx.beginPath()
        ctx.ellipse(W / 2, y, Math.max(W, H) * p ** 0.65, Math.max(W, H) * p ** 0.65 * 0.62, 0, 0, 7)
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
    })
    // Dust from under the fish, and a burst of sparks off the desk.
    const p = since / 900
    if (p < 1) {
      for (let i = 0; i < 26; i++) {
        const side = i % 2 ? 1 : -1
        const r = H * (0.02 + noise(i) * 0.035) * (0.6 + p)
        ctx.globalAlpha = (1 - p) * 0.4
        disc(ctx, W / 2 + side * fishW * (0.15 + 0.6 * noise(i + 9) * (1 - (1 - p) ** 3) + 0.2 * p), y - noise(i + 20) * H * 0.07 * p, r, i % 3 ? '#cbb0f0' : '#ffb3d9')
      }
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineCap = 'round'
      for (let i = 0; i < 60; i++) {
        const angle = -Math.PI * (0.04 + 0.92 * noise(i + 70))
        const reach = Math.max(W, H) * (0.25 + 0.5 * noise(i + 140))
        const at = (q) => [W / 2 + Math.cos(angle) * reach * (1 - (1 - q) ** 2), y + Math.sin(angle) * reach * (1 - (1 - q) ** 2) + H * 0.35 * q * q]
        ctx.globalAlpha = 1 - p
        ctx.strokeStyle = [GOLD, '#ffffff', PINK][i % 3]
        ctx.lineWidth = 2 + 3 * noise(i)
        ctx.beginPath()
        ctx.moveTo(...at(Math.max(0, p - 0.06)))
        ctx.lineTo(...at(p))
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
    }
    ctx.globalAlpha = 1
  }

  const drawCrowd = (t, light, kick) => {
    // The front of the stage, with a strip of light that beats too.
    ctx.fillStyle = gradient(ctx, [0, floor, 0, H], [[0, '#3a1270'], [0.5, '#1c0840'], [1, '#0a0218']])
    ctx.fillRect(-W, floor, W * 3, H)
    ctx.globalAlpha = light * (0.5 + 0.5 * kick)
    ctx.fillStyle = PINK
    ctx.fillRect(-W, floor, W * 3, H * 0.006)
    ctx.globalAlpha = 1
    crowd.forEach((fan) => {
      const since = t - DROP - fan.late - (2 - fan.row) * 40
      let lift = 0
      if (since > 0) lift = Math.abs(Math.sin((since / BEAT) * Math.PI)) * H * 0.045 + Math.exp(-since / 260) * H * 0.03
      else if (t < FREEZE) lift = Math.abs(Math.sin((t + fan.late * 4) / 190)) * H * 0.008
      // Arms go up properly at the drop; before that people are lower and waiting.
      const wait = (1 - span(since, -40, 120)) * H * 0.035
      const [w, h] = [200 * fan.size, 430 * fan.size]
      ctx.drawImage(fan.art, fan.x - w / 2, fan.y - h * 0.4 - lift + wait, w, h)
    })
    ctx.fillStyle = gradient(ctx, [0, floor, 0, H], [[0, `rgba(8,1,20,${0.75 * (1 - light)})`], [1, `rgba(8,1,20,${0.9 * (1 - light)})`]])
    ctx.fillRect(-W, floor, W * 3, H)
  }

  const shout = (words, y, size, color, grow = 1, alpha = 1) => {
    ctx.font = `900 100px ${FONT}`
    const fit = Math.min(size, (W * 87) / ctx.measureText(words).width) * grow
    ctx.font = `900 ${fit}px ${FONT}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'
    ctx.globalAlpha = alpha
    ctx.lineWidth = fit * 0.2
    ctx.strokeStyle = '#1a0436'
    ctx.strokeText(words, W / 2, y)
    ctx.fillStyle = gradient(ctx, [0, y - fit * 0.4, 0, y + fit * 0.4], [[0, '#ffffff'], [0.9, color]])
    ctx.fillText(words, W / 2, y)
    ctx.globalAlpha = 1
  }
  const drawWords = (t, kick) => {
    if (t < DROP) {
      // In the silence only the last word is left on, and then not even that.
      const words = tall ? ['WAIT', 'FOR IT…'] : ['WAIT FOR IT…']
      const pulse = 1 + 0.06 * (t / FREEZE) * Math.sin(t / 45)
      if (t < FREEZE) words.forEach((row, i) => shout(row, H * (tall ? 0.3 + i * 0.12 : 0.36), H * (tall ? 0.11 : 0.18), '#c39bff', pulse, clamp(t / 150)))
      return
    }
    const pop = (at) => 1 + 1.2 * (1 - span(t, DROP + at, DROP + at + 170)) + 0.04 * kick
    if (tall) {
      shout('THE BASS', H * 0.115, H * 0.09, BLUE, pop(40), span(t, DROP + 40, DROP + 120))
      shout('HAS DROPPED', H * 0.195, H * 0.075, PINK, pop(200), span(t, DROP + 200, DROP + 280))
    } else shout('THE BASS HAS DROPPED', H * 0.16, H * 0.125, BLUE, pop(40), span(t, DROP + 40, DROP + 120))
  }

  const reduced = prefersReducedMotion()
  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    let t = now - began
    canvas.style.opacity = clamp((duration - t) / 220)
    // Reduced motion gets two still pictures: waiting, and dropped.
    if (reduced) t = t < DROP ? 1000 : DROP + BEAT * 4
    const frozen = t >= FREEZE && t < DROP
    const kick = kickAt(t)
    const light = frozen ? 0 : t < DROP ? 0.3 + 0.4 * (t / FREEZE) : 1
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    // The whole room is punched toward you on the hits.
    const punch = reduced ? 1 : t < FREEZE ? 1 + 0.05 * (t / FREEZE) ** 2 : 1 + (t > DROP ? 0.035 * kick : 0.05)
    ctx.translate(W / 2, desk.y)
    ctx.scale(punch, punch)
    ctx.translate(-W / 2, -desk.y)
    drawWall(t, light, kick)
    drawLights(t, kick, false)
    drawTruss(light)
    drawTowers(t, light, kick)
    if (frozen) {
      // One white spot on an empty desk.
      ctx.globalCompositeOperation = 'lighter'
      const spread = tall ? W * 0.46 : W * 0.2
      ctx.fillStyle = gradient(ctx, [0, 0, 0, desk.y], [[0, '#ffffff22'], [1, '#d9c8ff0c']])
      for (let i = 0; i < 6; i++) {
        const wide = spread * (1 - i * 0.07)
        ctx.beginPath()
        ctx.moveTo(W / 2 - 14, -20)
        ctx.lineTo(W / 2 + 14, -20)
        ctx.lineTo(W / 2 + wide, desk.y + desk.h * 0.1)
        ctx.lineTo(W / 2 - wide, desk.y + desk.h * 0.1)
        ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
    }
    drawDesk(t, frozen ? 0.35 : light, kick)
    drawFish(t, kick)
    drawSlam(t)
    drawLights(t, kick, true)
    drawCrowd(t, light, kick)
    // The words stay out of the punch, or they would leave the screen.
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    drawWords(t, kick)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  playRiser(FREEZE / 1000)
  later(() => playSample(MUSIC, { maxDuration: duration - DROP + CLIP_LEAD }), DROP - CLIP_LEAD)
  later(() => {
    flash(container, { color: '#ffffff', duration: 220 })
    screenShake(container, { duration: 700 })
    confettiBurst({ colors: [PINK, VIOLET, BLUE], particleCount: 200 })
  }, DROP)
}
