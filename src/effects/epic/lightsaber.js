// Two sabers ignite in the dark, clash, and burst open onto the real duel. The last clash cuts
// to an opening crawl about the winner.
import { flash, screenShake } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { fitSize } from '../scenes'
import { playSample } from '../sound'

const CLIP = '/images/lightsaber-duel.webp'
const DUEL = '/sounds/lightsaber-duel.mp3'
const FANFARE = '/sounds/olympic-fanfare.mp3'

export const duration = 7000
export const assets = [CLIP, DUEL, FANFARE]
export const stage = '#000'

// The sound was cut to these times, so moving one means cutting the sound again.
const IGNITE = [150, 500]
const CLASH = 1200
const OPEN = 1650
const HITS = [2320, 2770, 3000, 3340] // the frames of the clip where the blades meet
const LAST = 4000

// 21 frames of the clip in a grid, so each one can be drawn at an exact time.
const FRAME = { w: 384, h: 300, cols: 7, count: 21, ms: 112 }

const GREEN = { glow: '60,255,70', core: '#d6ffd2', metal: ['#3d4046', '#f4f5f7', '#8c9097', '#26282c'] }
const RED = { glow: '255,30,30', core: '#ffdcd6', metal: ['#17181b', '#9a9ea6', '#4b4e55', '#0b0b0d'] }

const clamp = (n) => Math.max(0, Math.min(1, n))
const mix = (a, b, t) => a + (b - a) * t
const smooth = (t) => t * t * (3 - 2 * t)
const progress = (t, from, to) => clamp((t - from) / (to - from))

function layout(W, H) {
  const wide = W / H > 1.15
  // On a phone the clip is cropped at the sides, or it would be a thin strip.
  const clipH = wide ? H : H * 0.58
  const clipW = clipH * (FRAME.w / FRAME.h)
  const top = wide ? 0 : H * 0.2
  // He stands left of the middle of his picture, so a cropped clip slides over to keep him in.
  const clipX = (W - clipW) / 2 + (wide ? 0 : clipW * 0.1)
  return { W, H, wide, clipH, clipW, clipX, top, cx: W / 2, cy: H * 0.4, unit: wide ? H : H * 0.72 }
}

// Where the green saber is: emitter x and y, angle in degrees (90 is up), blade length. The red
// one is its mirror image, except on a phone, where they lie along the top and bottom of the clip.
function poses(l, red) {
  const { W, H, wide } = l
  const x = wide ? W * 0.17 : W * 0.13
  const y = H * 0.8
  const meet = (Math.atan2(y - l.cy, W / 2 - x) * 180) / Math.PI
  const long = Math.hypot(W / 2 - x, y - l.cy) * 1.45
  const edge = Math.max(W * 0.035, (W - l.clipW) / 2)
  const frame = wide
    ? [edge, H * 0.83, 91, H * 0.75]
    : [W * 0.1, red ? l.top + l.clipH : l.top, 0, W * 1.1]
  return [
    [0, [x, y, 97, long]],
    [820, [x, y, 99, long]],
    [1060, [x, y, 116, long]],
    [CLASH, [x, y, meet, long]],
    [OPEN, [x + W * 0.012, y - H * 0.01, meet + 3, long]],
    [OPEN + 330, frame],
    [3700, frame],
    [3860, [x, y, 118, long]],
    [LAST, [x, y, meet, long]],
  ]
}

function saberAt(l, red, t) {
  const keys = poses(l, red)
  let i = keys.findIndex(([at]) => at > t)
  if (i < 0) i = keys.length - 1
  i = Math.max(1, i)
  const [from, a] = keys[i - 1]
  const [to, b] = keys[i]
  const p = progress(t, from, to)
  // A swing speeds up until it hits; everything else eases in and out.
  const e = to === CLASH || to === LAST ? p * p : smooth(p)
  let [x, y, angle, length] = a.map((v, k) => mix(v, b[k], e))
  if (t > CLASH && t < OPEN) angle += Math.sin(t / 13 + (red ? 2 : 0)) * 0.7
  // A jab toward the clip on every hit in it.
  const jab = red && !l.wide ? -9 : 9
  for (const hit of HITS) if (t > hit - 90 && t < hit + 260) angle -= jab * (t < hit ? progress(t, hit - 90, hit) : 1 - smooth(progress(t, hit, hit + 260)))
  if (red) {
    x = l.W - x
    angle = 180 - angle
  }
  const lit = 1 - (1 - progress(t, IGNITE[+red], IGNITE[+red] + 260)) ** 3
  return { x, y, angle, length: length * lit, lit, width: l.unit * 0.0125 }
}

const tipOf = ({ x, y, angle, length }) => {
  const r = (angle * Math.PI) / 180
  return [x + Math.cos(r) * length, y - Math.sin(r) * length]
}

function glowStops(gradient, rgb, strength, from = 0) {
  for (const [at, alpha] of [[0, 0.95], [0.07, 0.72], [0.16, 0.42], [0.32, 0.19], [0.58, 0.06], [1, 0]])
    gradient.addColorStop(from + (1 - from) * at, `rgba(${rgb},${alpha * strength})`)
  return gradient
}

function drawSaber(ctx, saber, { glow, core, metal }, t) {
  const { width: w, length, lit } = saber
  ctx.save()
  ctx.translate(saber.x, saber.y)
  ctx.rotate((-saber.angle * Math.PI) / 180)

  // The hilt, from the emitter at 0 back to the pommel.
  const steel = ctx.createLinearGradient(0, -w * 1.7, 0, w * 1.7)
  metal.forEach((color, i) => steel.addColorStop([0, 0.3, 0.62, 1][i], color))
  const part = (from, to, half, fill) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.roundRect(-to * w, -half * w, (to - from) * w, half * 2 * w, w * 0.25)
    ctx.fill()
  }
  part(0, 1.2, 1.75, steel)
  part(1, 3.4, 1.15, steel)
  part(3.2, 7.2, 1.55, steel)
  part(7, 15, 1.35, steel)
  part(14.8, 17, 1.7, steel)
  for (let i = 0; i < 6; i++) part(7.7 + i * 1.15, 8.35 + i * 1.15, 1.5, '#0b0c0e')
  part(1.5, 1.8, 1.2, '#0b0c0e')
  part(2.3, 2.6, 1.2, '#0b0c0e')
  part(4.1, 5.1, 0.5, `rgb(${glow})`)
  part(5.5, 6.1, 0.35, '#e0b040')
  // Its own blade lights the top of it.
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = glowStops(ctx.createRadialGradient(0, 0, 0, 0, 0, w * 9), glow, lit * 0.55)
  ctx.fillRect(-w * 9, -w * 1.7, w * 9, w * 3.4)

  if (length > 1) {
    const reach = w * (11 + Math.sin(t / 21) * 0.5)
    const body = ctx.createLinearGradient(0, -reach, 0, reach)
    for (const [at, alpha] of [[0, 0], [0.21, 0.06], [0.34, 0.19], [0.42, 0.42], [0.465, 0.72], [0.5, 0.95], [0.535, 0.72], [0.58, 0.42], [0.66, 0.19], [0.79, 0.06], [1, 0]])
      body.addColorStop(at, `rgba(${glow},${alpha})`)
    ctx.fillStyle = body
    ctx.fillRect(0, -reach, length, reach * 2)
    for (const [x, start] of [[length, -Math.PI / 2], [0, Math.PI / 2]]) {
      ctx.fillStyle = glowStops(ctx.createRadialGradient(x, 0, 0, x, 0, reach), glow, 1)
      ctx.beginPath()
      ctx.arc(x, 0, reach, start, start + Math.PI)
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.lineCap = 'round'
    for (const [color, size] of [[core, 1.9], ['#fff', 1.25]]) {
      ctx.strokeStyle = color
      ctx.lineWidth = w * size
      ctx.beginPath()
      ctx.moveTo(w * 0.4, 0)
      ctx.lineTo(Math.max(w * 0.5, length - w), 0)
      ctx.stroke()
    }
  }
  ctx.restore()
}

// The smear a fast blade leaves behind it.
function drawTrail(ctx, l, red, t, { glow }) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 9; i++) {
    const a = saberAt(l, red, t - i * 8)
    const b = saberAt(l, red, t - (i + 1) * 8)
    if (Math.abs(a.angle - b.angle) < 0.6) continue
    ctx.fillStyle = `rgba(${glow},${0.4 * (1 - i / 9)})`
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(...tipOf(a))
    ctx.lineTo(...tipOf(b))
    ctx.fill()
  }
  ctx.restore()
}

const SPARKS = Array.from({ length: 150 }, () => ({
  angle: Math.random() * Math.PI * 2,
  speed: 0.15 + Math.random() ** 2 * 0.85,
  life: 260 + Math.random() * 520,
  color: ['#fff', '#ffe9a8', '#ffc45a', '#ff9a3c'][Math.floor(Math.random() * 4)],
}))

function drawSparks(ctx, l, x, y, age, count) {
  if (age < 0 || age > 800) return
  const reach = l.unit * 0.75
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  for (const s of SPARKS.slice(0, count)) {
    const p = age / s.life
    if (p >= 1) continue
    const at = (q) => {
      const d = reach * s.speed * (1 - (1 - q) ** 3)
      return [x + Math.cos(s.angle) * d, y + Math.sin(s.angle) * d + l.unit * 0.3 * q * q]
    }
    ctx.globalAlpha = 1 - p * p
    ctx.strokeStyle = s.color
    ctx.lineWidth = l.unit * 0.0045 * (1 - p * 0.6)
    ctx.beginPath()
    ctx.moveTo(...at(Math.max(0, p - 0.09)))
    ctx.lineTo(...at(p))
    ctx.stroke()
  }
  ctx.restore()
}

// White heat where the blades touch, with the wide streak a film lens gives it.
function drawFlare(ctx, l, x, y, size) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.translate(x, y)
  const r = l.unit * 0.32 * size
  for (const [sx, sy, alpha] of [[1, 1, 1], [3.4, 0.05, 0.9], [0.05, 1.5, 0.6]]) {
    ctx.save()
    ctx.scale(sx, sy)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
    g.addColorStop(0, `rgba(255,255,255,${alpha})`)
    g.addColorStop(0.16, `rgba(255,248,215,${alpha * 0.8})`)
    g.addColorStop(0.45, `rgba(255,190,90,${alpha * 0.22})`)
    g.addColorStop(1, 'rgba(255,140,40,0)')
    ctx.fillStyle = g
    ctx.fillRect(-r, -r, r * 2, r * 2)
    ctx.restore()
  }
  ctx.restore()
}

// A long corridor in plain gray. The sabers are the only light in it.
function paintCorridor(l) {
  const canvas = document.createElement('canvas')
  canvas.width = l.W
  canvas.height = l.H
  const ctx = canvas.getContext('2d')
  const arch = (k) => {
    const w = l.W * 0.62 * k
    const h = l.H * 0.66 * k
    const c = Math.min(w, h) * 0.38
    const y = l.H * 0.44
    ctx.beginPath()
    for (const [px, py] of [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]]) ctx.lineTo(l.cx + px, y + py)
    ctx.closePath()
  }
  ctx.fillStyle = '#999'
  ctx.fillRect(0, 0, l.W, l.H)
  for (let i = 0; i < 9; i++) {
    const k = 1.25 * 0.76 ** i
    arch(k)
    ctx.fillStyle = `hsl(220 6% ${96 - i * 7}%)`
    ctx.fill()
    ctx.lineWidth = l.unit * 0.012 * k
    ctx.strokeStyle = '#fff'
    ctx.stroke()
    arch(k * 0.93)
    ctx.fillStyle = `hsl(220 8% ${62 - i * 6}%)`
    ctx.fill()
  }
  return canvas
}

function drawCorridor(ctx, l, wall, sabers, clash) {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const light = (x, y, r, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(${rgb},${a})`)
    g.addColorStop(0.4, `rgba(${rgb},${a * 0.35})`)
    g.addColorStop(1, `rgba(${rgb},0)`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, l.W, l.H)
  }
  for (const [saber, { glow }] of sabers) {
    const [tx, ty] = tipOf(saber)
    light((saber.x + tx) / 2, (saber.y + ty) / 2, l.unit * 0.95, glow, 0.8 * saber.lit)
  }
  if (clash > 0) light(l.cx, l.cy, l.unit * 1.2, '255,240,210', clash)
  ctx.globalCompositeOperation = 'multiply'
  ctx.drawImage(wall, 0, 0, l.W, l.H)
  ctx.restore()
}

function drawClip(ctx, l, sheet, t, tiny, soft) {
  const i = Math.max(0, Math.min(FRAME.count - 1, Math.floor((t - OPEN) / FRAME.ms)))
  const from = [(i % FRAME.cols) * FRAME.w, Math.floor(i / FRAME.cols) * FRAME.h, FRAME.w, FRAME.h]
  // Shrinking the frame to a few pixels and back is a blur that costs nothing.
  tiny.drawImage(sheet, ...from, 0, 0, 24, 18)
  const cover = Math.max(l.W / FRAME.w, l.H / FRAME.h) * 1.15
  ctx.drawImage(tiny.canvas, l.cx - (FRAME.w * cover) / 2, l.H / 2 - (FRAME.h * cover) / 2, FRAME.w * cover, FRAME.h * cover)
  ctx.fillStyle = 'rgba(0,0,0,.55)'
  ctx.fillRect(0, 0, l.W, l.H)
  if (!l.wide) return ctx.drawImage(sheet, ...from, l.clipX, l.top, l.clipW, l.clipH)
  // A wide screen has room at the sides, so the picture melts into the blur instead of ending.
  soft.globalCompositeOperation = 'copy'
  soft.drawImage(sheet, ...from, 0, 0, FRAME.w, FRAME.h)
  soft.globalCompositeOperation = 'destination-in'
  const edge = soft.createLinearGradient(0, 0, FRAME.w, 0)
  for (const [at, alpha] of [[0, 0], [0.13, 1], [0.87, 1], [1, 0]]) edge.addColorStop(at, `rgba(0,0,0,${alpha})`)
  soft.fillStyle = edge
  soft.fillRect(0, 0, FRAME.w, FRAME.h)
  ctx.drawImage(soft.canvas, l.clipX, l.top, l.clipW, l.clipH)
}

const STARS = Array.from({ length: 260 }, () => [Math.random(), Math.random(), 0.4 + Math.random() ** 3 * 1.6, 0.3 + Math.random() * 0.7])

function drawStars(ctx, l) {
  ctx.fillStyle = '#fff'
  for (const [x, y, r, alpha] of STARS) {
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(x * l.W, y * l.H, r * Math.max(1, l.unit / 800), 0, 7)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

// The two sabers, crossed and small, at the point the crawl travels to.
function drawCrest(ctx, l, t) {
  const size = l.wide ? l.H * 0.25 : l.W * 0.56
  const y = l.H * (l.wide ? 0.235 : 0.32)
  for (const [side, look] of [[-1, GREEN], [1, RED]]) {
    const angle = side < 0 ? 38 : 142
    drawSaber(ctx, { x: l.cx + side * size * 0.52, y, angle, length: size * 1.18, lit: 1, width: size * 0.021 }, look, t)
  }
  drawFlare(ctx, l, l.cx, y - size * 0.52 * Math.tan((38 * Math.PI) / 180), 0.22 + Math.sin(t / 40) * 0.02)
}

function crawl(container, name, reduced) {
  const wide = window.innerWidth / window.innerHeight > 1.15
  const width = wide ? Math.min(window.innerWidth * 0.8, window.innerHeight * 1.36) : window.innerWidth * 0.84
  const size = width / (wide ? 15.5 : 11)
  const root = document.createElement('div')
  root.setAttribute('aria-hidden', 'true')
  root.style.cssText = `position:fixed;inset:0;z-index:41;overflow:hidden;pointer-events:none;perspective:${window.innerHeight * 0.8}px;perspective-origin:50% 30%`
  const text = document.createElement('div')
  text.style.cssText = `position:absolute;left:50%;bottom:${wide ? 7 : 17}%;width:${width}px;margin-left:${-width / 2}px;transform-origin:50% 100%;color:#ffd21f;text-align:center;font:700 ${size}px/1.22 'News Gothic MT','Franklin Gothic Medium','Helvetica Neue',Arial,sans-serif`
  const line = (words, css) => {
    const el = document.createElement('div')
    el.textContent = words
    el.style.cssText = css
    text.appendChild(el)
  }
  line('EPISODE IX', 'letter-spacing:.12em')
  line('THE DAILY STAND-UP', `font-size:${width / 11.2}px;font-weight:900;white-space:nowrap;margin-bottom:.3em`)
  line('It is a period of unfinished tickets.', 'text-wrap:balance')
  // A phone is too narrow for a long name on one line, so there only each word has to fit.
  const longest = wide ? name : name.split(' ').reduce((a, b) => (b.length > a.length ? b : a))
  line(name, `font-size:${fitSize(longest, size * (wide ? 2.1 : 1.7), width * 1.15)}px;font-weight:900;line-height:1.15;margin:.08em 0;color:#fff3b0;${wide ? 'white-space:nowrap' : 'text-wrap:balance'}`)
  line('is our only hope.', '')
  root.appendChild(text)
  spawn(container, root, duration - LAST)

  const tilt = (y) => `rotateX(24deg) translateY(${y}%)`
  text.animate([{ transform: tilt(reduced ? 0 : 7) }, { transform: tilt(reduced ? 0 : -6) }], { duration: duration - LAST, fill: 'both' })
  root.animate([{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: duration - LAST, fill: 'both' })
}

export function run(container, { winner } = {}) {
  const reduced = prefersReducedMotion()
  const l = layout(window.innerWidth, window.innerHeight)
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  // Under flash(), which sits at 40. A little oversize, so shaking never shows an edge.
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;scale:1.03;pointer-events:none;z-index:39'
  const sharp = Math.min(1.5, window.devicePixelRatio || 1)
  canvas.width = l.W * sharp
  canvas.height = l.H * sharp
  const ctx = canvas.getContext('2d')
  ctx.scale(sharp, sharp)
  ctx.imageSmoothingQuality = 'high'
  const tiny = Object.assign(document.createElement('canvas'), { width: 24, height: 18 }).getContext('2d')
  const soft = Object.assign(document.createElement('canvas'), { width: FRAME.w, height: FRAME.h }).getContext('2d')
  const wall = paintCorridor(l)
  const sheet = new Image()
  sheet.src = CLIP
  spawn(container, canvas, duration)
  canvas.animate([{ opacity: 1 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration, fill: 'both' })

  const draw = (t) => {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, l.W, l.H)
    if (t >= LAST) {
      drawStars(ctx, l)
      drawCrest(ctx, l, t)
      if (!reduced) drawFlare(ctx, l, l.cx, l.cy, 3 * (1 - progress(t, LAST, LAST + 350)))
      return
    }
    const sabers = [[saberAt(l, false, t), GREEN], [saberAt(l, true, t), RED]]
    const locked = t >= CLASH && t < OPEN + 150
    if (t < OPEN + 350) drawCorridor(ctx, l, wall, sabers, locked ? 0.35 + 0.5 * (1 - progress(t, CLASH, CLASH + 200)) : 0)
    if (t >= OPEN && sheet.complete) {
      // The clash burns a hole through the picture, and the clip is on the other side.
      const hole = reduced ? 1 : progress(t, OPEN, OPEN + 350) ** 1.6
      const radius = hole * Math.hypot(l.W, l.H) * 0.62
      ctx.save()
      ctx.beginPath()
      ctx.arc(l.cx, l.cy, radius, 0, 7)
      ctx.clip()
      drawClip(ctx, l, sheet, t, tiny, soft)
      ctx.restore()
      if (hole < 1) {
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        const band = l.unit * 0.12
        const fire = ctx.createRadialGradient(l.cx, l.cy, Math.max(0, radius - band), l.cx, l.cy, radius + band)
        for (const [at, color] of [[0, '255,90,20,0'], [0.32, '255,140,40,.4'], [0.45, '255,225,160,.9'], [0.5, '255,255,255,1'], [0.55, '255,225,160,.9'], [0.68, '255,140,40,.4'], [1, '255,90,20,0']])
          fire.addColorStop(at, `rgba(${color})`)
        ctx.fillStyle = fire
        ctx.fillRect(0, 0, l.W, l.H)
        ctx.restore()
      }
    }
    sabers.forEach(([saber, look], i) => {
      if (!reduced) drawTrail(ctx, l, i === 1, t, look)
      drawSaber(ctx, saber, look, t)
      if (reduced) return
      for (const hit of HITS) {
        const struck = saberAt(l, i === 1, hit)
        const [tx, ty] = tipOf(struck)
        const [x, y] = [mix(struck.x, tx, 0.62), mix(struck.y, ty, 0.62)]
        drawSparks(ctx, l, x, y, t - hit, 45)
        if (t >= hit && t < hit + 200) drawFlare(ctx, l, x, y, 0.6 * (1 - (t - hit) / 200))
      }
    })
    if (locked) drawFlare(ctx, l, l.cx, l.cy, 0.75 + 0.9 * (1 - progress(t, CLASH, CLASH + 220)) + Math.sin(t / 17) * 0.07)
    if (!reduced) for (const at of [CLASH, CLASH + 170, CLASH + 320, OPEN]) drawSparks(ctx, l, l.cx, l.cy, t - at, at === CLASH || at === OPEN ? 150 : 60)
  }

  // Reduced motion gets four still pictures: lit, crossed, the duel, the crawl.
  const still = (t) => [900, 1500, 3080, LAST][[1100, OPEN, LAST, Infinity].findIndex((end) => t < end)]
  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    const t = Math.max(0, now - began)
    draw(reduced ? still(t) : t)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  playSample(DUEL)
  for (const at of [CLASH, LAST])
    later(() => {
      flash(container, { duration: 260 })
      screenShake(container, { duration: 320 })
    }, at)
  later(() => {
    crawl(container, winner || 'YOU', reduced)
    // Starts on the last phrase of the fanfare, which is as long as the crawl.
    playSample(FANFARE, { start: 3.35, maxDuration: duration - LAST - 50, volume: 0.8 })
  }, LAST)
}
