// The update is over, so the microphone goes. It falls in slow motion, cracks the stage, and the
// house lights come up. One canvas, drawn from the clock, so a dropped frame never puts the
// story out of step.
import { flash } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playSample, playThump, playWhoosh } from '../sound'

export const duration = 4800
export const assets = ['/sounds/drop-mic.mp3']
export const stage = '#040308'

// The recording is 3.05s of a crowd going wild, loudest right at the start. It has no thud, so
// ours lands on its first moment.
const [THUD, BOUNCE, REST] = [1600, 2020, 2220]
const LIGHTS = 2120
const NAME = 2650

const clamp = (n) => Math.max(0, Math.min(1, n))
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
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

function fitFont(c, text, size, room) {
  c.font = `900 ${size}px ${FONT}`
  const wide = c.measureText(text).width
  if (wide > room) c.font = `900 ${(size * room) / wide}px ${FONT}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
}

function gradient(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1)
  stops.forEach(([stop, color]) => g.addColorStop(stop, color))
  return g
}

function drawRoom(c, W, H, U, edge) {
  c.fillStyle = '#2a1512'
  c.fillRect(0, 0, W, edge)
  const [bw, bh] = [U * 0.105, U * 0.042]
  for (let row = 0; row * bh < edge; row++)
    for (let i = -1; i * bw < W + bw; i++) {
      const x = i * bw + (row % 2) * bw * 0.5
      const y = edge - (row + 1) * bh
      const tone = noise(i, row)
      c.fillStyle = `hsl(${8 + tone * 10} ${42 + noise(i, row + 50) * 16}% ${25 + tone * 13}%)`
      c.fillRect(x, y, bw - U * 0.005, bh - U * 0.005)
      c.fillStyle = '#ffd0a81c'
      c.fillRect(x, y, bw - U * 0.005, U * 0.003)
      c.fillStyle = '#00000038'
      c.fillRect(x, y + bh - U * 0.011, bw - U * 0.005, U * 0.006)
      if (tone > 0.6) c.fillRect(x + noise(i, row + 3) * bw * 0.7, y + noise(i, row + 4) * bh * 0.6, bw * 0.16, bh * 0.14)
    }
  // Boards that run away from us, towards one point behind the wall.
  const [vx, vy] = [W / 2, edge - U * 0.5]
  const spread = (x, y) => vx + ((x - vx) * (y - vy)) / (H - vy)
  const plank = U * 0.17
  const count = Math.ceil((W * 1.6) / plank)
  for (let i = -count; i <= count; i++) {
    const x = vx + i * plank
    const tone = noise(i, 7)
    c.fillStyle = `hsl(${24 + tone * 6} 42% ${19 + tone * 8}%)`
    c.beginPath()
    for (const [px, py] of [[x, H], [x + plank, H], [x + plank, edge], [x, edge]]) c.lineTo(spread(px, py), py)
    c.fill()
    c.strokeStyle = '#120804'
    c.lineWidth = U * 0.004
    c.stroke()
    c.strokeStyle = '#0000002e'
    c.lineWidth = U * 0.0016
    for (let k = 1; k < 6; k++) {
      const gx = x + plank * (k / 6 + (noise(i, k) - 0.5) * 0.1)
      c.beginPath()
      c.moveTo(spread(gx, H), H)
      c.lineTo(spread(gx, edge), edge)
      c.stroke()
    }
  }
  c.fillStyle = gradient(c, 0, edge, 0, edge + U * 0.09, [[0, '#000c'], [1, '#0000']])
  c.fillRect(0, edge, W, U * 0.09)
  c.fillStyle = '#0d0708'
  c.fillRect(0, edge - U * 0.035, W, U * 0.035)
}

// A stage microphone on its side, in a box 1000 by 300 with its axis at y = 150.
const CHROME = [[0, '#2b2f3a'], [0.08, '#8d95a8'], [0.2, '#f7faff'], [0.3, '#ffffff'], [0.42, '#aeb6c6'], [0.5, '#3a3f4d'], [0.56, '#15171f'], [0.68, '#596072'], [0.82, '#c9d0de'], [0.92, '#7a8296'], [1, '#1b1d26']]
function drawMic(c) {
  c.translate(0, 150)
  const turned = (x0, r0, x1, r1, stops = CHROME) => {
    const r = Math.max(r0, r1)
    c.fillStyle = gradient(c, 0, -r, 0, r, stops)
    c.beginPath()
    c.moveTo(x0, -r0)
    c.lineTo(x1, -r1)
    c.quadraticCurveTo(x1 + r1 * 0.12, 0, x1, r1)
    c.lineTo(x0, r0)
    c.quadraticCurveTo(x0 + r0 * 0.12, 0, x0, -r0)
    c.fill()
  }
  const RUBBER = [[0, '#050507'], [0.25, '#5d6373'], [0.4, '#22242c'], [0.75, '#08080b'], [0.9, '#343843'], [1, '#050507']]
  turned(925, 40, 968, 38, RUBBER)
  turned(275, 86, 930, 50)
  // The room, bent round the tube: a warm streak and a cool one.
  c.globalAlpha = 0.5
  c.fillStyle = gradient(c, 300, 0, 930, 0, [[0, '#ff9d5c00'], [0.4, '#ff9d5ccc'], [1, '#ff9d5c00']])
  c.beginPath()
  c.moveTo(310, 34)
  c.lineTo(925, 20)
  c.lineTo(925, 26)
  c.lineTo(310, 46)
  c.fill()
  c.globalAlpha = 1
  for (const [x, r] of [[880, 53.5], [896, 52.6]]) turned(x, r, x + 7, r, RUBBER)
  turned(205, 97, 236, 98, RUBBER)
  turned(236, 100, 280, 91)

  const [bx, R] = [142, 118]
  const ball = c.createRadialGradient(bx - 30, -48, 6, bx, 0, R)
  ;[[0, '#5b6274'], [0.5, '#232631'], [1, '#06070a']].forEach(([stop, color]) => ball.addColorStop(stop, color))
  c.fillStyle = ball
  c.beginPath()
  c.arc(bx, 0, R, 0, 7)
  c.fill()
  // Woven wire, really wrapped round a ball: each strand is lit by which way it faces.
  c.lineCap = 'round'
  const wires = 21
  for (const [pass, wide] of [[0, 6.4], [1, 3.6]])
    for (const family of [-1, 1])
      for (let i = -wires; i <= wires; i++) {
        const lean = (i / wires) * 1.5
        let last = null
        for (let k = -26; k <= 26; k++) {
          const along = (k / 26) * 1.55
          const u = Math.sin(lean)
          const v = Math.sin(along) * Math.cos(lean)
          const [x, y] = [(u + family * v) * Math.SQRT1_2, (v - family * u) * Math.SQRT1_2]
          const z = Math.cos(along) * Math.cos(lean)
          const point = [bx + x * R, y * R]
          if (last) {
            const lit = Math.max(0, -0.42 * x - 0.62 * y + 0.66 * z)
            const under = Math.max(0, 0.3 * x + 0.85 * y - 0.2 * z)
            const l = pass ? 20 + 62 * lit ** 1.6 + 26 * lit ** 14 + 26 * under ** 3 + (k % 2 ? 5 : -5) : 5
            c.strokeStyle = `hsl(222 14% ${Math.min(100, l)}%)`
            c.lineWidth = wide * (0.45 + 0.55 * z)
            c.beginPath()
            c.moveTo(...last)
            c.lineTo(...point)
            c.stroke()
          }
          last = point
        }
      }
  turned(bx - 2, 120, bx + 22, 119)
  c.save()
  c.filter = 'blur(10px)'
  c.fillStyle = '#ffffff8c'
  c.beginPath()
  c.ellipse(bx - 42, -56, 32, 17, -0.6, 0, 7)
  c.fill()
  c.restore()
}

function drawCrack(c, L) {
  for (let i = 0; i < 11; i++) {
    let [x, y] = [0, 0]
    let turn = (i / 11) * Math.PI * 2 + noise(i, 2) * 0.4
    const steps = 4 + Math.floor(noise(i, 3) * 4)
    for (let k = 0; k < steps; k++) {
      const next = [x + Math.cos(turn) * L * 0.055, y + Math.sin(turn) * L * 0.055 * 0.36]
      for (const [dy, color, wide] of [[L * 0.004, '#c98d5a88', 0.004], [0, '#080302', 0.014 * (1 - k / steps) + 0.002]]) {
        c.strokeStyle = color
        c.lineWidth = L * wide
        c.lineCap = 'round'
        c.beginPath()
        c.moveTo(x, y + dy)
        c.lineTo(next[0], next[1] + dy)
        c.stroke()
      }
      ;[x, y] = next
      turn += (noise(i, k + 9) - 0.5) * 1.5
    }
  }
}

function drawNeon(c, text, w, h) {
  fitFont(c, text, h * 0.62, w * 0.88)
  c.lineJoin = 'round'
  c.strokeStyle = '#ff2f7e'
  c.shadowColor = '#ff2f7e'
  c.lineWidth = h * 0.05
  for (const blur of [0.5, 0.25, 0.12]) {
    c.shadowBlur = h * blur
    c.strokeText(text, w / 2, h / 2)
  }
  c.shadowBlur = 0
  c.lineWidth = h * 0.018
  c.strokeStyle = '#fff0f5'
  c.strokeText(text, w / 2, h / 2)
}

export function run(container, { winner } = {}) {
  const name = winner || 'You'
  const calm = prefersReducedMotion()
  const W = window.innerWidth
  const H = window.innerHeight
  const U = Math.min(H, W * 1.35)
  const L = Math.min(U * 0.92, W * 0.9)
  const edge = H * 0.7
  const ground = H * 0.88
  const ratio = Math.min(window.devicePixelRatio || 1, 2, 2000 / Math.max(W, H))

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(W * ratio)
  canvas.height = Math.round(H * ratio)
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:39'
  const ctx = canvas.getContext('2d')
  canvas.animate([{ opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, canvas, duration)

  const room = layer(W, H, ratio, (c) => drawRoom(c, W, H, U, edge))
  const mic = layer(1000, 300, Math.min(2, (L * ratio * 1.3) / 1000), drawMic)
  const crack = layer(L * 1.2, L * 0.5, ratio, (c) => {
    c.translate(L * 0.6, L * 0.25)
    drawCrack(c, L * 1.25)
  })
  const signH = U * 0.34
  const signW = Math.min(W, U * 1.75)
  const sign = layer(signW, signH, ratio, (c) => drawNeon(c, 'MIC DROP', signW, signH))
  const puff = layer(64, 64, 1, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    ;[[0, '#fff'], [0.5, '#fff6'], [1, '#fff0']].forEach(([stop, color]) => g.addColorStop(stop, color))
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const pool = { rx: Math.min(W * 0.46, L * 0.68), ry: L * 0.13 }
  const cone = (c) => {
    c.beginPath()
    c.moveTo(W / 2 - U * 0.05, -5)
    c.lineTo(W / 2 + U * 0.05, -5)
    c.lineTo(W / 2 + pool.rx, ground)
    c.ellipse(W / 2, ground, pool.rx, pool.ry, 0, 0, Math.PI)
    c.closePath()
  }
  // Everything the spotlight misses.
  const dark = layer(W, H, 1, (c) => {
    c.fillStyle = 'rgba(4,3,10,.93)'
    c.fillRect(0, 0, W, H)
    c.globalCompositeOperation = 'destination-out'
    c.filter = `blur(${U / 240}px)`
    c.fillStyle = 'rgba(0,0,0,.5)'
    cone(c)
    c.fill()
    c.fillStyle = '#000'
    c.beginPath()
    c.ellipse(W / 2, ground, pool.rx, pool.ry, 0, 0, 7)
    c.fill()
  })

  // Where the microphone is. Its lowest point is worked out from the angle, so whichever end is
  // down is the one that touches the floor.
  const TILT = -1.12
  const FLAT = 0.09
  const pose = (t) => {
    let turn = FLAT
    let high = 0
    if (calm) high = t < THUD ? U * 0.35 : 0
    else if (t < THUD) {
      const fall = t / THUD
      turn = TILT - (1 - fall) * 2.3
      high = H * 1.15 * (1 - fall ** 1.9)
    } else if (t < BOUNCE) {
      const k = (t - THUD) / (BOUNCE - THUD)
      turn = TILT + (FLAT - TILT + 0.1) * smooth(k)
      high = U * 0.15 * 4 * k * (1 - k)
    } else if (t < REST) {
      const k = (t - BOUNCE) / (REST - BOUNCE)
      turn = FLAT + 0.1 * (1 - k)
      high = U * 0.018 * 4 * k * (1 - k)
    }
    const low = Math.max(0.118 - 0.358 * Math.sin(turn), 0.05 + 0.44 * Math.sin(turn)) * L
    return { turn, high, y: ground - low - high }
  }
  const hitX = W / 2 - 0.358 * Math.cos(calm ? FLAT : TILT) * L

  const drawMicrophone = (t) => {
    const { turn, high, y } = pose(t)
    const near = 1 - clamp(high / (H * 0.9))
    ctx.fillStyle = `rgba(0,0,0,${0.62 * near})`
    ctx.beginPath()
    const wide = L * (0.16 + 0.34 * Math.abs(Math.cos(turn)))
    ctx.ellipse(W / 2 + (hitX - W / 2) * Math.abs(Math.sin(turn)), ground, wide * (1.5 - 0.5 * near), L * 0.035 * (1.6 - 0.6 * near), 0, 0, 7)
    ctx.fill()
    ctx.save()
    ctx.translate(W / 2, y)
    ctx.rotate(turn)
    ctx.drawImage(mic, -L / 2, -L * 0.15, L, L * 0.3)
    // Upside down, the light has to come from the other side of it: the same picture mirrored.
    const flipped = (1 - Math.cos(turn)) / 2
    if (flipped > 0.01) {
      ctx.globalAlpha = flipped
      ctx.scale(1, -1)
      ctx.drawImage(mic, -L / 2, -L * 0.15, L, L * 0.3)
    }
    ctx.restore()
  }

  const drawSmoke = (t) => {
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 12; i++) {
      const size = U * (0.5 + noise(i, 1) * 0.5)
      const x = ((noise(i, 2) + (calm ? 0 : t * 0.00004 * (i % 2 ? 1 : -1)) + 1) % 1) * (W + size) - size / 2
      ctx.globalAlpha = 0.07 + noise(i, 4) * 0.1
      ctx.drawImage(puff, x - size, H * (0.5 + noise(i, 3) * 0.45) - size * 0.4, size * 2, size * 0.8)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  const drawImpact = (t) => {
    const age = t - THUD
    if (age < 0) return
    for (let i = 0; i < 34; i++) {
      const life = age / (700 + noise(i, 1) * 900)
      if (life > 1) continue
      const side = i % 2 ? 1 : -1
      const out = 1 - (1 - life) ** 3
      const size = L * (0.05 + out * (0.12 + noise(i, 2) * 0.12))
      ctx.globalAlpha = (1 - life) ** 1.5 * 0.42
      ctx.drawImage(puff, hitX + side * out * L * noise(i, 3) * 0.75 - size, ground - out * L * noise(i, 4) * 0.2 - size * 0.7, size * 2, size * 1.4)
    }
    ctx.globalAlpha = 1
    if (calm) return
    // Splinters.
    for (let i = 0; i < 26; i++) {
      const s = age / 1000
      const y = ground - (0.7 + noise(i, 5) * 1.1) * H * s + 2.4 * H * s * s
      if (y > ground + L * 0.06) continue
      ctx.save()
      ctx.translate(hitX + (noise(i, 6) - 0.5) * 2.4 * L * s, y)
      ctx.rotate(i + s * 14)
      ctx.fillStyle = i % 3 ? '#b9794a' : '#5d3217'
      ctx.fillRect(-L * 0.018, -L * 0.004, L * (0.02 + noise(i, 7) * 0.025), L * 0.008)
      ctx.restore()
    }
    // Feedback, the kind you can see.
    for (let i = 0; i < 4; i++) {
      const life = (age - i * 130) / 750
      if (life < 0 || life > 1) continue
      ctx.strokeStyle = `rgba(255,236,190,${(1 - life) ** 2 * 0.75})`
      ctx.lineWidth = U * 0.014 * (1 - life) + 1
      ctx.beginPath()
      ctx.arc(hitX, ground - L * 0.1, Math.max(W, H) * 0.75 * (1 - (1 - life) ** 2) + L * 0.2, 0, 7)
      ctx.stroke()
    }
  }

  const drawLights = (t) => {
    const on = clamp((t - LIGHTS) / 90)
    if (!on) return
    ctx.globalCompositeOperation = 'lighter'
    const lamps = W > H ? 6 : 4
    for (let i = 0; i < lamps; i++) {
      const x = (W * (i + 0.5)) / lamps
      const hue = i % 2 ? '90,120,255' : '255,120,60'
      const aim = x + (W / 2 - x) * 0.35 + (calm ? 0 : Math.sin(t / 500 + i * 2) * U * 0.08)
      ctx.fillStyle = gradient(ctx, 0, 0, 0, ground, [[0, `rgba(${hue},${0.42 * on})`], [1, `rgba(${hue},0)`]])
      ctx.beginPath()
      ctx.moveTo(x - U * 0.02, 0)
      ctx.lineTo(x + U * 0.02, 0)
      ctx.lineTo(aim + U * 0.2, ground)
      ctx.lineTo(aim - U * 0.2, ground)
      ctx.fill()
      ctx.globalAlpha = on
      ctx.drawImage(puff, x - U * 0.09, -U * 0.09, U * 0.18, U * 0.18)
      ctx.globalAlpha = 1
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  const words = (text, y, size, color, alpha) => {
    ctx.globalAlpha = alpha
    fitFont(ctx, text, size, W * 0.92)
    ctx.lineJoin = 'round'
    ctx.lineWidth = size * 0.16
    ctx.strokeStyle = '#0a0410'
    ctx.strokeText(text, W / 2, y)
    ctx.fillStyle = color
    ctx.fillText(text, W / 2, y)
    ctx.globalAlpha = 1
  }

  // On a phone a long name gets two lines, split at the space nearest the middle.
  const spaces = [...name.matchAll(/ /g)].map((m) => m.index).sort((a, b) => Math.abs(a - name.length / 2) - Math.abs(b - name.length / 2))
  const lines = H > W && name.length > 15 && spaces.length ? [name.slice(0, spaces[0]), name.slice(spaces[0] + 1)] : [name]

  const draw = (t) => {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.fillStyle = stage
    ctx.fillRect(0, 0, W, H)
    const age = t - THUD
    if (!calm && age > 0 && age < 450) {
      // A touch larger while it shakes, so the edge of the picture never shows.
      const jolt = Math.exp(-age / 110) * U * 0.022
      const grow = 1 + (jolt * 2.2) / H
      ctx.translate((W / 2) * (1 - grow), (H / 2) * (1 - grow) + jolt * Math.cos(age / 17))
      ctx.scale(grow, grow)
    }
    const lit = clamp((t - LIGHTS) / 90)

    ctx.drawImage(room, 0, 0, W, H)
    if (age >= 0) {
      const open = calm ? 1 : clamp(age / 110)
      ctx.drawImage(crack, hitX - L * 0.6 * open, ground - L * 0.25 * open, L * 1.2 * open, L * 0.5 * open)
    }
    ctx.globalAlpha = 1 - lit * 0.62
    ctx.drawImage(dark, 0, 0, W, H)
    ctx.globalAlpha = 1
    drawLights(t)

    if (lit) {
      // A neon tube never comes on cleanly.
      const flicker = calm || t > LIGHTS + 330 ? 1 : noise(Math.floor((t - LIGHTS) / 110), 3) > 0.45 ? 1 : 0.35
      ctx.globalAlpha = flicker
      ctx.drawImage(sign, W / 2 - signW / 2, H * 0.21 - signH / 2, signW, signH)
      ctx.globalAlpha = 1
    }

    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = gradient(ctx, 0, 0, 0, ground, [[0, 'rgba(255,244,214,.34)'], [1, 'rgba(255,244,214,.05)']])
    cone(ctx)
    ctx.fill()
    ctx.globalCompositeOperation = 'source-over'

    drawSmoke(t)
    drawMicrophone(t)
    drawImpact(t)

    const said = clamp((t - 120) / 200) * clamp((1080 - t) / 180)
    if (said) words('“…and no blockers.”', H * 0.2, U * 0.075, '#ffffff', said)
    if (t > NAME) {
      const rise = calm ? 0 : (1 - clamp((t - NAME) / 220)) ** 2 * U * 0.05
      const seen = clamp((t - NAME) / 180)
      lines.forEach((line, i) => words(line, H * 0.41 + (i + 1 - lines.length) * U * 0.115 + rise, U * 0.105, '#ffd84d', seen))
      words('has no further updates.', H * 0.41 + U * 0.095 + rise, U * 0.058, '#ffffff', seen)
    }
  }

  later(() => playWhoosh(0.5), THUD - 520)
  later(() => {
    playThump()
    playSample(assets[0], { maxDuration: duration - THUD })
    flash(container, { color: '#fff1d6', duration: 160 })
  }, THUD)
  later(playThump, BOUNCE)
  later(() => flash(container, { color: '#ffb0cc', duration: 200 }), LIGHTS)

  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    draw(Math.max(0, now - began))
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
