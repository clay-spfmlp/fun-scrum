// A wizard holds a narrow bridge against a fire demon made of extra work. One canvas, drawn from
// the clock, so a dropped frame never puts the picture out of step with the clip.
import { flash, screenShake } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playSample } from '../sound'

export const duration = 7400
export const assets = ['/sounds/you-shall-not-pass.mp3', '/sounds/wizard-bridge.mp3']
export const stage = '#070509'

// Measured in the clip: "You" 1.0 s, "shall" 2.55, "not" 2.95, "PASS" 4.05. The bridge sound
// starts at 1.05, which puts its slam on the same beat and its falling stones at 4.6.
const WORDS = [['YOU', 1000], ['SHALL', 2550], ['NOT', 2950], ['PASS!', 4050]]
const [RAISE, STRIKE, FALL, LIGHT, NAME] = [3350, 4050, 4600, 5450, 5650]
const DEMONS = [['SCOPE', 'CREEP'], ['ONE MORE', 'THING'], ['RE-ORG']]
// The picture is a little larger than the screen, so a shake never shows its edge.
const BLEED = 30
const FONT = '"Palatino Linotype", Palatino, Georgia, "Noto Serif", serif'

const clamp = (n) => Math.max(0, Math.min(1, n))
const span = (t, from, to) => clamp((t - from) / (to - from))
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
const mix = (a, b, p) => a + (b - a) * p
const blend = (a, b, p, alpha = 1) => `rgba(${a.map((v, i) => Math.round(mix(v, b[i], p))).join()},${alpha})`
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

function fade(ctx, [x0, y0, r0, x1, y1, r1], stops) {
  const g = r0 === undefined || r1 === undefined ? ctx.createLinearGradient(x0, y0, r0, x1) : ctx.createRadialGradient(x0, y0, r0, x1, y1, r1)
  stops.forEach(([at, color]) => g.addColorStop(at, color))
  return g
}
const across = (ctx, x0, y0, x1, y1, stops) => fade(ctx, [x0, y0, x1, y1], stops)
const round = (ctx, x, y, r, stops) => fade(ctx, [x, y, 0, x, y, r], stops)

function poly(ctx, points, fill) {
  ctx.beginPath()
  points.forEach(([x, y]) => ctx.lineTo(x, y))
  ctx.closePath()
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
}

// A closed curve that passes smoothly near every point.
function blob(ctx, points) {
  const half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  ctx.beginPath()
  ctx.moveTo(...half(points.at(-1), points[0]))
  points.forEach((p, i) => ctx.quadraticCurveTo(...p, ...half(p, points[(i + 1) % points.length])))
  ctx.closePath()
}

// Cloudy noise that repeats at its edges, the raw material for smoke, rock and lava.
function cloudMap(size, seed) {
  const map = new Float32Array(size * size)
  for (let cells = 4, amount = 0.5; cells <= 64; cells *= 2, amount /= 2) {
    const grid = Array.from({ length: cells * cells }, (_, i) => noise(i, seed + cells))
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * cells
      const y0 = Math.floor(gy)
      const fy = smooth(gy - y0)
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * cells
        const x0 = Math.floor(gx)
        const fx = smooth(gx - x0)
        const at = (dx, dy) => grid[((y0 + dy) % cells) * cells + ((x0 + dx) % cells)]
        map[y * size + x] += amount * mix(mix(at(0, 0), at(1, 0), fx), mix(at(0, 1), at(1, 1), fx), fy)
      }
    }
  }
  return map
}

function paintMap(map, size, [r, g, b], alpha) {
  return layer(size, size, 1, (ctx) => {
    const image = ctx.createImageData(size, size)
    for (let i = 0; i < map.length; i++) image.data.set([r, g, b, 255 * clamp(alpha(map[i], Math.floor(i / size) / size))], i * 4)
    ctx.putImageData(image, 0, 0)
  })
}

const glow = (...stops) =>
  layer(128, 128, 1, (ctx) => {
    ctx.fillStyle = round(ctx, 64, 64, 64, stops)
    ctx.fillRect(0, 0, 128, 128)
  })

// Molten light showing through a split in the rock, wandering from a point with a few branches.
function crack(ctx, x, y, angle, length, seed, width = 1) {
  const lines = []
  const walk = (px, py, a, steps, k) => {
    const line = [[px, py]]
    for (let i = 0; i < steps; i++) {
      // Jagged round one direction: a line that curls looks like a worm.
      const turn = a + (noise(i, k) - 0.5) * 2
      px += Math.cos(turn) * 15
      py += Math.sin(turn) * 15
      line.push([px, py])
      if (i % 4 === 2 && steps > 4) walk(px, py, a + (noise(i, k + 9) > 0.5 ? 0.9 : -0.9), Math.floor(steps * 0.45), k + i + 3)
    }
    lines.push(line)
  }
  walk(x, y, angle, Math.round(length / 15), seed)
  for (const [wide, color] of [[22, 'rgba(255,60,0,.10)'], [11, 'rgba(255,80,0,.28)'], [5, '#ff6a12'], [2, '#ffe39a']]) {
    ctx.strokeStyle = color
    ctx.lineWidth = wide * width
    for (const line of lines) {
      ctx.beginPath()
      line.forEach((p) => ctx.lineTo(...p))
      ctx.stroke()
    }
  }
}

// Fills a shape as rock lit by fire: a soft burning edge on the inside, and grain.
function rock(ctx, path, base, rim, grain, strength = 1) {
  ctx.save()
  path()
  ctx.fillStyle = base
  ctx.fill()
  ctx.clip()
  ctx.globalAlpha = 0.5
  ctx.drawImage(grain, -700, -500, 1400, 1800)
  ctx.globalAlpha = 1
  path()
  for (const [wide, alpha] of [[64, 0.07], [40, 0.1], [22, 0.16], [10, 0.3], [4, 0.75]]) {
    ctx.strokeStyle = rim
    ctx.globalAlpha = alpha * strength
    ctx.lineWidth = wide
    ctx.stroke()
  }
  ctx.restore()
}

const mirrored = (ctx, draw) => {
  for (const side of [1, -1]) {
    ctx.save()
    ctx.scale(side, 1)
    draw(side)
    ctx.restore()
  }
}

// The demon is drawn around x = 0, about 1000 across the arms and 1200 high, in three pieces:
// one wing, the body with its arms, and the head.
function drawWing(ctx, grain) {
  const joint = [150, 420]
  const wrist = [560, -210]
  const tips = [[1240, -330], [1460, 90], [1330, 480], [1010, 690], [640, 760]]
  const outline = () => {
    ctx.beginPath()
    ctx.moveTo(...joint)
    ctx.quadraticCurveTo(300, -60, ...wrist)
    ctx.quadraticCurveTo(900, -380, ...tips[0])
    // The skin hangs in torn curves between the finger bones.
    tips.slice(1).forEach(([x, y], i) => {
      const [a, b] = tips[i]
      const mid = [(a + x) / 2 - 130, (b + y) / 2 - 60]
      ctx.quadraticCurveTo(mid[0] + 60, mid[1] - 40, mid[0], mid[1])
      ctx.lineTo(mid[0] + 45, mid[1] + 46)
      ctx.quadraticCurveTo(mid[0] - 10, mid[1] + 70, x, y)
    })
    ctx.quadraticCurveTo(400, 560, 130, 760)
    ctx.closePath()
  }
  ctx.save()
  outline()
  ctx.fillStyle = fade(ctx, [200, 480, 40, 500, 200, 1150], [[0, '#c23a08'], [0.3, '#6a1707'], [0.7, '#2c0806'], [1, '#120406']])
  ctx.fill()
  ctx.clip()
  ctx.globalAlpha = 0.8
  ctx.drawImage(grain, 0, -450, 1600, 1300)
  ctx.globalAlpha = 1
  ctx.globalAlpha = 0.45
  tips.forEach(([x, y], i) => {
    for (const p of [0.25, 0.5, 0.72]) crack(ctx, mix(wrist[0], x, p), mix(wrist[1], y, p), Math.atan2(y - wrist[1], x - wrist[0]) + 0.7, 130, i * 3 + p * 20, 0.35)
  })
  ctx.globalAlpha = 1
  outline()
  for (const [wide, alpha] of [[60, 0.06], [30, 0.12], [12, 0.25], [4, 0.8]]) {
    ctx.strokeStyle = `rgba(255,112,30,${alpha})`
    ctx.lineWidth = wide
    ctx.stroke()
  }
  ctx.restore()
  // Bones: the arm of the wing, then the fingers, thick at the wrist and thin at the tip.
  const bone = (from, bend, to, thick) => {
    const nx = to[1] - from[1]
    const ny = from[0] - to[0]
    const n = Math.hypot(nx, ny)
    const off = (k) => [bend[0] + (nx / n) * k, bend[1] + (ny / n) * k]
    ctx.beginPath()
    ctx.moveTo(from[0] + (nx / n) * thick, from[1] + (ny / n) * thick)
    ctx.quadraticCurveTo(...off(thick * 0.7), ...to)
    ctx.quadraticCurveTo(...off(-thick * 0.7), from[0] - (nx / n) * thick, from[1] - (ny / n) * thick)
    ctx.fillStyle = '#140607'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,120,40,.65)'
    ctx.lineWidth = 3
    ctx.stroke()
  }
  tips.forEach((tip) => bone(wrist, [(wrist[0] + tip[0]) / 2 + 50, (wrist[1] + tip[1]) / 2 - 70], tip, 17))
  bone(joint, [270, -40], [580, -250], 46)
  poly(ctx, [[540, -190], [520, -330], [590, -215]], '#2a0c08')
}

function drawBody(ctx, grain, label) {
  ctx.lineJoin = ctx.lineCap = 'round'
  const torso = [[0, 330], [150, 290], [300, 330], [360, 470], [330, 660], [240, 860], [200, 1060], [170, 1300]]
  rock(ctx, () => blob(ctx, [...torso, ...torso.slice(1).reverse().map(([x, y]) => [-x, y])]), across(ctx, 0, 300, 0, 1200, [[0, '#3c120a'], [0.35, '#1a0807'], [1, '#0a0405']]), '#ff6a1a', grain)
  mirrored(ctx, (side) => {
    // Muscle, as light that falls on it from the burning mane above.
    for (const [x, y, r, alpha] of [[150, 470, 170, 0.5], [230, 700, 120, 0.22], [90, 760, 90, 0.2], [80, 900, 80, 0.16]]) {
      ctx.fillStyle = round(ctx, x, y - r * 0.4, r, [[0, `rgba(190,62,20,${alpha})`], [1, 'rgba(120,30,10,0)']])
      ctx.fillRect(x - r, y - r * 1.4, r * 2, r * 2)
    }
    ctx.strokeStyle = 'rgba(0,0,0,.55)'
    ctx.lineWidth = 16
    ctx.beginPath()
    ctx.moveTo(10, 590)
    ctx.quadraticCurveTo(190, 640, 310, 500)
    ctx.stroke()
    crack(ctx, 60, 770, 1.2, 230, 21 + side, 0.9)
    crack(ctx, 230, 640, 1.9, 200, 31 + side, 0.8)
    crack(ctx, 190, 400, 0.4, 130, 41 + side, 0.8)

    // The arm: out at the elbow, then in to a hand that holds the bridge.
    const skin = across(ctx, 480, 300, 200, 1000, [[0, '#4a160b'], [0.4, '#1d0908'], [1, '#2b0d08']])
    const arm = () => blob(ctx, [[215, 350], [300, 268], [420, 262], [520, 330], [560, 450], [548, 560], [600, 640], [622, 740], [560, 850], [430, 930], [300, 1010], [215, 1020], [200, 940], [290, 850], [390, 770], [400, 690], [345, 600], [300, 480]])
    rock(ctx, arm, skin, '#ff7a24', grain, 0.8)
    ctx.save()
    arm()
    ctx.clip()
    // Shoulder, upper arm and forearm as bulges of light, with dark creases where they meet.
    for (const [x, y, r, alpha] of [[405, 345, 130, 0.6], [470, 540, 92, 0.34], [535, 700, 105, 0.42], [400, 860, 80, 0.26]]) {
      ctx.fillStyle = round(ctx, x, y, r, [[0, `rgba(222,84,30,${alpha})`], [0.6, `rgba(150,44,16,${alpha * 0.5})`], [1, 'rgba(90,20,8,0)']])
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (const [wide, alpha] of [[40, 0.16], [22, 0.25], [8, 0.5]]) {
      ctx.strokeStyle = `rgba(5,1,2,${alpha})`
      ctx.lineWidth = wide
      ctx.beginPath()
      ctx.moveTo(300, 470)
      ctx.quadraticCurveTo(400, 520, 560, 420)
      ctx.moveTo(380, 690)
      ctx.quadraticCurveTo(470, 650, 600, 620)
      ctx.moveTo(470, 640)
      ctx.quadraticCurveTo(430, 570, 440, 480)
      ctx.moveTo(600, 700)
      ctx.quadraticCurveTo(480, 780, 330, 960)
      ctx.stroke()
    }
    ctx.restore()
    crack(ctx, 420, 350, 1.2, 230, 51 + side, 0.8)
    crack(ctx, 560, 700, 2.4, 260, 61 + side, 0.8)
    // Spikes on the shoulder and at the elbow.
    for (const [x, y, dx, dy, w] of [[320, 290, 10, -150, 34], [405, 285, 60, -165, 36], [485, 330, 120, -130, 32], [540, 420, 120, -60, 26], [600, 690, 120, 20, 32]]) {
      const s = w / Math.hypot(dx, dy)
      poly(ctx, [[x - dy * s, y + dx * s], [x + dx, y + dy], [x + dy * s, y - dx * s]], across(ctx, x, y, x + dx, y + dy, [[0, '#1a0807'], [0.6, '#5b1c0c'], [1, '#ff9a3c']]))
    }
    for (let i = 0; i < 4; i++) {
      const x = 105 + i * 42
      const y = 985 - Math.abs(i - 1.5) * 12
      rock(ctx, () => blob(ctx, [[x + 30, y - 45], [x + 55, y], [x + 30, y + 62], [x + 2, y + 70], [x - 8, y + 10]]), '#210a07', '#ff7a24', grain)
      poly(ctx, [[x - 2, y + 48], [x + 32, y + 48], [x + 2, y + 118]], across(ctx, 0, y + 48, 0, y + 118, [[0, '#2a0f0a'], [1, '#ffb45c']]))
    }
  })
  // Its name, burning through the chest.
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  label.forEach((word, i) => {
    let size = label.length > 1 ? 118 : 160
    ctx.font = `900 ${size}px ${FONT}`
    size *= Math.min(1, 530 / ctx.measureText(word).width)
    ctx.font = `900 ${size}px ${FONT}`
    const y = 655 + (i - (label.length - 1) / 2) * 108
    ctx.lineWidth = 24
    ctx.strokeStyle = 'rgba(10,2,2,.8)'
    ctx.strokeText(word, 0, y)
    ctx.shadowColor = '#ff4a00'
    ctx.shadowBlur = 40
    ctx.fillStyle = across(ctx, 0, y - 60, 0, y + 60, [[0, '#fff3c4'], [0.45, '#ffc14a'], [1, '#ff5a0c']])
    ctx.fillText(word, 0, y)
    ctx.fillText(word, 0, y)
    ctx.shadowBlur = 0
  })
  // It has no legs to speak of: it ends in smoke, down in the chasm.
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = across(ctx, 0, 960, 0, 1230, [[0, 'rgba(0,0,0,0)'], [1, '#000']])
  ctx.fillRect(-190, 900, 380, 500)
  ctx.globalCompositeOperation = 'source-over'
}

function drawHead(ctx, grain) {
  ctx.lineJoin = ctx.lineCap = 'round'
  mirrored(ctx, () => {
    const horn = (from, a, tip, b, base) => {
      const path = () => {
        ctx.beginPath()
        ctx.moveTo(...from)
        ctx.bezierCurveTo(...a[0], ...a[1], ...tip)
        ctx.bezierCurveTo(...b[0], ...b[1], ...base)
        ctx.closePath()
      }
      rock(ctx, path, across(ctx, ...from, ...tip, [[0, '#1b0b0a'], [0.6, '#4a1b10'], [1, '#ffb04a']]), '#ff8a38', grain, 0.8)
      ctx.save()
      path()
      ctx.clip()
      ctx.strokeStyle = 'rgba(0,0,0,.45)'
      ctx.lineWidth = 7
      for (let r = 60; r < 460; r += 26) {
        ctx.beginPath()
        ctx.arc(60, 215, r, -1.7, 0.9)
        ctx.stroke()
      }
      ctx.restore()
    }
    horn([62, 172], [[190, 90], [330, 120], ], [372, -150], [[430, 130], [270, 260]], [128, 262])
    horn([118, 250], [[215, 235], [262, 330]], [196, 452], [[215, 345], [170, 320]], [116, 330])
  })
  // A crown of broken spikes, so the skull is not a bald dome.
  mirrored(ctx, () => {
    for (const [x, dx, h] of [[84, 46, 120], [54, 26, 165], [18, 6, 215]]) {
      const path = () => poly(ctx, [[x - 26, 190], [x + dx, 160 - h], [x + 26, 200]])
      rock(ctx, path, across(ctx, 0, 180, 0, 160 - h, [[0, '#3a120a'], [0.6, '#6b2410'], [1, '#ffc060']]), '#ff8a38', grain, 0.7)
    }
  })
  const half = [[0, 118], [62, 138], [122, 200], [142, 282], [122, 352], [112, 430], [70, 512], [0, 548]]
  rock(ctx, () => blob(ctx, [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])]), across(ctx, 0, 130, 0, 540, [[0, '#4a180c'], [0.35, '#210a08'], [1, '#160707']]), '#ff7a24', grain, 0.8)
  // The mouth is a furnace with teeth.
  const mouth = () => blob(ctx, [[0, 398], [52, 388], [96, 372], [88, 446], [52, 500], [0, 516], [-52, 500], [-88, 446], [-96, 372], [-52, 388]])
  ctx.shadowColor = '#ff5a00'
  ctx.shadowBlur = 40
  mouth()
  ctx.fillStyle = round(ctx, 0, 462, 105, [[0, '#fff6cf'], [0.35, '#ffc247'], [0.7, '#ff5a0c'], [1, '#7a1604']])
  ctx.fill()
  ctx.shadowBlur = 0
  mirrored(ctx, () => {
    for (const [x, y, w, h] of [[10, 392, 22, 34], [36, 388, 24, 46], [64, 378, 27, 82], [14, 514, 22, -34], [42, 500, 26, -56], [68, 474, 20, -34]]) {
      poly(ctx, [[x - w / 2, y], [x + w / 2, y], [x + 2, y + h]], across(ctx, 0, y, 0, y + h, [[0, '#1c0a08'], [1, '#8a4a2a']]))
    }
    // A heavy brow over the eyes, and cheekbones catching the light.
    poly(ctx, [[0, 262], [30, 292], [128, 226], [136, 262], [92, 318], [30, 326], [0, 306]], 'rgba(6,1,2,.9)')
    ctx.shadowColor = '#ff7a00'
    ctx.shadowBlur = 34
    for (let i = 0; i < 2; i++) poly(ctx, [[34, 310], [108, 262], [98, 296], [58, 316]], across(ctx, 34, 0, 108, 0, [[0, '#ffffff'], [0.5, '#ffe37a'], [1, '#ff8a1c']]))
    ctx.shadowBlur = 0
    poly(ctx, [[0, 150], [34, 172], [118, 212], [30, 284], [0, 258]], across(ctx, 0, 150, 40, 285, [[0, '#7a2c14'], [1, '#2a0d09']]))
    ctx.strokeStyle = 'rgba(255,150,70,.65)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(30, 286)
    ctx.lineTo(126, 222)
    ctx.moveTo(130, 330)
    ctx.quadraticCurveTo(104, 344, 60, 340)
    ctx.stroke()
    poly(ctx, [[6, 340], [24, 352], [20, 372], [8, 366]], '#080202')
    crack(ctx, 24, 170, 1.2, 75, 81, 0.6)
    crack(ctx, 112, 350, 1.8, 90, 91, 0.6)
  })
}

// The hall, seen down its middle: arches and pillars, each frame nearer, darker and larger.
function drawHall(ctx, W, H, view, lava) {
  const { cx, horizon, aisle, tallness } = view
  ctx.fillStyle = across(ctx, 0, 0, 0, H, [[0, '#0b1220'], [horizon / H * 0.55, '#3a2a30'], [horizon / H, '#c8622a'], [horizon / H + 0.08, '#a03a10'], [0.8, '#571406'], [1, '#2a0804']])
  ctx.fillRect(0, 0, W, H)
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = round(ctx, cx, horizon, Math.max(W, H) * 0.45, [[0, 'rgba(255,170,80,.75)'], [0.4, 'rgba(200,70,20,.3)'], [1, 'rgba(90,20,5,0)']])
  ctx.fillRect(0, 0, W, H)
  // The river of fire, squeezed towards the horizon in strips.
  for (let i = 0; i < 26; i++) {
    const [a, b] = [i / 26, (i + 1) / 26].map((p) => horizon + 8 + (H - horizon) * p ** 1.8)
    const wide = W * mix(0.5, 2.6, i / 26)
    ctx.globalAlpha = mix(0.9, 0.4, i / 26)
    ctx.drawImage(lava, 0, (i / 26) * 250, 256, 256 / 26, cx - wide / 2, a, wide, b - a + 1)
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  const depths = [0.15, 0.21, 0.3, 0.43, 0.62, 0.9, 1.3]
  depths.forEach((s, n) => {
    const near = n / (depths.length - 1)
    const high = blend([92, 62, 58], [7, 8, 14], near ** 0.6)
    const low = blend([214, 96, 40], [74, 24, 12], near ** 0.7)
    const top = horizon - tallness * s
    const wide = view.pillar * s
    // Everything above the arch is wall.
    ctx.beginPath()
    ctx.rect(-20, -20, W + 40, top + 21)
    ctx.moveTo(cx - aisle * s, top + 2)
    ctx.quadraticCurveTo(cx - aisle * s * 0.82, top - aisle * s * 0.75, cx, top - aisle * s * 1.12)
    ctx.quadraticCurveTo(cx + aisle * s * 0.82, top - aisle * s * 0.75, cx + aisle * s, top + 2)
    ctx.fillStyle = high
    ctx.fill('evenodd')
    ctx.strokeStyle = blend([255, 170, 110], [92, 66, 70], near ** 0.5, 0.55)
    ctx.lineWidth = 1 + 3 * s
    ctx.beginPath()
    ctx.moveTo(cx - aisle * s, top + 2)
    ctx.quadraticCurveTo(cx - aisle * s * 0.82, top - aisle * s * 0.75, cx, top - aisle * s * 1.12)
    ctx.quadraticCurveTo(cx + aisle * s * 0.82, top - aisle * s * 0.75, cx + aisle * s, top + 2)
    ctx.stroke()
    // Pillars, also further out in the side aisles of the wide view.
    for (const row of [2.1, 1]) {
      for (const side of [-1, 1]) {
        const x = cx + side * aisle * s * row
        const lit = x - (side * wide) / 2
        const shaft = across(ctx, lit, 0, lit + side * wide, 0, [[0, blend([255, 150, 80], [150, 66, 36], near)], [0.12, blend([180, 86, 48], [48, 26, 26], near)], [0.5, high], [1, blend([60, 38, 42], [3, 3, 7], near)]])
        const body = (w, y0, y1) => ctx.fillRect(x - w / 2, y0, w, y1 - y0)
        // They stand in the river of fire, far below the bridge.
        const foot = horizon + H * 0.85 * s
        ctx.globalCompositeOperation = 'lighter'
        ctx.fillStyle = round(ctx, 0, 0, 1, [[0, 'rgba(255,150,50,.6)'], [1, 'rgba(255,70,10,0)']])
        ctx.save()
        ctx.translate(x, foot)
        ctx.scale(wide * 1.7, wide * 0.4)
        ctx.fillRect(-1, -1, 2, 2)
        ctx.restore()
        ctx.globalCompositeOperation = 'source-over'
        ctx.fillStyle = shaft
        body(wide, top, foot)
        for (let f = 1; f < 5; f++) {
          ctx.fillStyle = `rgba(0,0,0,${0.12 + near * 0.12})`
          ctx.fillRect(x - wide / 2 + (wide * f) / 5, top, wide * 0.05, foot - top)
        }
        ctx.fillStyle = shaft
        ;[[1.5, 0, 0.3], [1.28, 0.3, 0.55], [1.14, 0.75, 0.9], [1.14, 4.2, 4.4], [1.22, 4.4, 4.75]].forEach(([w, a, b]) => body(wide * w, top + wide * a, top + wide * b))
        ctx.fillStyle = across(ctx, 0, top, 0, foot, [[0, 'rgba(255,90,20,0)'], [0.45, 'rgba(255,90,20,.06)'], [1, low.replace(',1)', ',.95)')]])
        body(wide, top, foot)
      }
    }
  })
}

export function run(container, { winner } = {}) {
  const calm = prefersReducedMotion()
  const { clientWidth: W, clientHeight: H } = document.documentElement
  const tall = H > W
  // One look down the hall serves both screens: the demon above, the wizard below it.
  const view = tall
    ? { cx: W / 2, horizon: H * 0.44, aisle: W * 0.52, tallness: H * 0.5, pillar: W * 0.24, feet: H * 0.79, man: H * 0.00106, beast: Math.min(W / 1010, H / 1900), beastY: H * 0.07, spread: 0.62 }
    : { cx: W / 2, horizon: H * 0.42, aisle: W * 0.47, tallness: H * 0.62, pillar: W * 0.13, feet: H * 0.925, man: H * 0.00142, beast: H * 0.00062, beastY: H * 0.085, spread: 1.02 }
  const { cx, horizon, feet, man, beast } = view
  const bridgeHalf = (y) => (y - horizon) * 0.29
  const staffX = cx + 46 * man
  const ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2.4e6 / (W * H)))

  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.width = Math.round((W + BLEED * 2) * ratio)
  canvas.height = Math.round((H + BLEED * 2) * ratio)
  canvas.style.cssText = `position:fixed;left:${-BLEED}px;top:${-BLEED}px;width:${W + BLEED * 2}px;height:${H + BLEED * 2}px;pointer-events:none;z-index:42`
  canvas.animate([{ opacity: 0 }, { opacity: 1, offset: 0.03 }, { opacity: 1, offset: 0.96 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, canvas, duration)
  const ctx = canvas.getContext('2d')

  const map = cloudMap(256, 3)
  const hump = (y) => Math.sin(y * Math.PI) ** 1.5
  const smoke = paintMap(map, 256, [26, 14, 18], (v, y) => (v - 0.34) * 3 * hump(y))
  const haze = paintMap(map, 256, [255, 132, 62], (v, y) => (v - 0.4) * 2.2 * hump(y))
  const mist = paintMap(map, 256, [130, 180, 255], (v, y) => (v - 0.4) * 2.2 * hump(y))
  const grain = paintMap(map, 256, [0, 0, 0], (v) => (v - 0.42) * 4)
  const lava = paintMap(map, 256, [255, 120, 30], (v) => 1 - Math.abs(v - 0.48) * 14)
  const fire = glow([0, 'rgba(255,240,180,1)'], [0.25, 'rgba(255,170,50,.7)'], [0.6, 'rgba(255,70,10,.22)'], [1, 'rgba(160,20,0,0)'])
  const cold = glow([0, '#ffffff'], [0.14, 'rgba(214,236,255,.9)'], [0.4, 'rgba(110,175,255,.32)'], [1, 'rgba(40,90,255,0)'])
  const hall = layer(W, H, ratio, (c) => drawHall(c, W, H, view, lava))

  const label = DEMONS[Math.floor(Math.random() * DEMONS.length)]
  const detail = beast * ratio
  const piece = (x, y, w, h, draw) => ({ x, y, w, h, image: layer(w, h, detail, (c) => { c.translate(-x, -y); draw(c) }) })
  const wing = piece(0, -480, 1520, 1300, (c) => drawWing(c, grain))
  const body = piece(-720, 150, 1440, 1150, (c) => drawBody(c, grain, label))
  const head = piece(-460, -190, 920, 780, (c) => drawHead(c, grain))
  const place = ({ image, x, y, w, h }) => ctx.drawImage(image, x, y, w, h)

  const light = (sprite, x, y, r, alpha = 1, ry = r) => {
    ctx.globalAlpha = clamp(alpha)
    ctx.drawImage(sprite, x - r, y - ry, r * 2, ry * 2)
    ctx.globalAlpha = 1
  }
  const drift = (sprite, t, y, height, alpha, speed) => {
    const wide = Math.max(W, height * 1.6)
    const x = (((calm ? 0 : t) * speed * wide) / 9000) % wide
    ctx.globalAlpha = clamp(alpha)
    for (const shift of [-wide, 0, wide]) ctx.drawImage(sprite, x + shift, y, wide + 1, height)
    ctx.globalAlpha = 1
  }

  const drawDemon = (t) => {
    const come = smooth(span(t, 0, 2100))
    const drop = span(t, FALL + 60, FALL + 1000) ** 2
    if (drop === 1) return
    const recoil = smooth(span(t, STRIKE, STRIKE + 200))
    const sway = calm ? 0 : Math.sin(t / 420) * 6
    // It walks: a dip with every step on the way in.
    const step = calm ? 0 : Math.abs(Math.sin((t / 700) * Math.PI)) * 14 * (1 - come)
    const size = beast * mix(0.72, 1, come) * mix(1, 0.5, drop)
    ctx.save()
    ctx.translate(cx, view.beastY + (1 - come) * H * 0.1 + step + drop * H * 0.62 - recoil * 8)
    ctx.scale(size, size)
    ctx.translate(0, 480)
    ctx.rotate(drop * 0.35 - recoil * 0.03)
    ctx.translate(0, -480 + sway)
    const shown = mix(0.62, 1, come) * (1 - span(drop, 0.75, 1))
    ctx.globalAlpha = shown
    const open = smooth(span(t, 700, 2300))
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side * view.spread * mix(0.35, 1, open) * (1 - drop * 0.3), 1)
      ctx.translate(150, 420)
      ctx.rotate(mix(-0.5, 0, open) + (calm ? 0 : Math.sin(t / 380) * 0.035) - recoil * 0.12 - drop * 0.9)
      ctx.translate(-150, -420)
      place(wing)
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'lighter'
    light(fire, 0, 280, 620, 0.5 * shown)
    // The mane: tongues of fire that rise from the shoulders and the back of the head.
    const tongues = (count, wide, base, reach, k) => {
      for (let i = 0; i < count; i++) {
        const life = (noise(i, k) + (calm ? 0 : t / (520 + noise(i, k + 1) * 480))) % 1
        const spot = (noise(i, k + 2) - 0.5) * 2
        const x = spot * wide * (1 - life * 0.35) + Math.sin(life * 6 + i) * 18
        const y = base + Math.abs(spot) * 90 - life * reach * (1.15 - Math.abs(spot) * 0.6)
        const r = mix(105, 22, life)
        light(fire, x, y, r * 0.62, Math.sin(life * Math.PI) * 0.8 * shown, r * 1.5)
      }
    }
    tongues(54, 300, 340, 520, 5)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = shown
    place(body)
    ctx.globalCompositeOperation = 'lighter'
    tongues(26, 210, 330, 260, 11)
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = shown
    ctx.save()
    const roar = smooth(span(t, 1950, 2200)) * (1 - smooth(span(t, 2500, 2800))) + recoil
    ctx.translate(0, 330)
    ctx.rotate(calm ? 0 : Math.sin(t / 300) * 0.02 + Math.sin(t / 23) * 0.012 * roar)
    ctx.scale(1 + roar * 0.05, 1 + roar * 0.1)
    ctx.translate(0, -330)
    place(head)
    ctx.globalCompositeOperation = 'lighter'
    light(fire, 0, 460, 210 + roar * 160, (0.45 + roar * 0.4) * shown)
    for (const side of [-1, 1]) light(fire, side * 76, 288, 110, (0.55 + 0.1 * Math.sin(t / 60)) * shown, 60)
    ctx.restore()
    ctx.restore()
  }

  // The bridge, slab by slab. Those past the wizard fall, nearest to him first.
  const edge = feet - (feet - horizon) * 0.17
  const far = horizon + (feet - horizon) * 0.2
  const slabs = Array.from({ length: 14 }, (_, i) => {
    const y = (n) => horizon + (far - horizon) * ((H * 1.12 - horizon) / (far - horizon)) ** (n / 14)
    return { a: y(i), b: y(i + 1), i }
  })
  const drawBridge = (t, front) => {
    for (const { a, b, i } of slabs) {
      const stays = b > edge
      if (stays !== front) continue
      const top = stays ? Math.max(a, edge) : a
      const age = stays ? 0 : Math.max(0, t - FALL - (1 - (a - far) / (edge - far)) * 420) / 1000
      if (age > 1.1) continue
      const lit = clamp(1 - Math.abs((a + b) / 2 - feet) / (H * 0.3))
      for (let k = 0; k < 3; k++) {
        const [l, r] = [-1 + (k * 2) / 3 + (k ? (noise(i, k) - 0.5) * 0.3 : 0), -1 + ((k + 1) * 2) / 3 + (k < 2 ? (noise(i, k + 1) - 0.5) * 0.3 : 0)]
        const [ha, hb] = [bridgeHalf(top), bridgeHalf(b)]
        ctx.save()
        if (age) {
          const x = cx + ((l + r) / 2) * hb
          ctx.translate(x + (noise(i, k + 5) - 0.5) * 160 * age, b + age * age * H * 0.7 + age * 20 * noise(k, i))
          ctx.rotate((noise(i, k + 7) - 0.5) * 4 * age)
          ctx.scale(1 - age * 0.45, 1 - age * 0.3)
          ctx.translate(-x, -b)
        }
        const thick = (b - horizon) * 0.13
        if (!stays || top === edge) poly(ctx, [[cx + l * hb, b - 1], [cx + r * hb, b - 1], [cx + r * hb, b + (stays ? 0 : thick)], [cx + l * hb, b + (stays ? 0 : thick)]], '#2a0f0a')
        const shade = noise(i, k + 20) * 0.35
        poly(ctx, [[cx + l * ha, top], [cx + r * ha, top], [cx + r * hb + 0.5, b + 0.5], [cx + l * hb, b + 0.5]], blend([40, 28, 30], [106, 104, 124], clamp(lit * 0.7 + shade)))
        ctx.strokeStyle = 'rgba(8,5,8,.75)'
        ctx.lineWidth = Math.max(0.6, (b - horizon) * 0.008)
        ctx.stroke()
        ctx.restore()
      }
      if (age) continue
      for (const side of [-1, 1]) {
        ctx.strokeStyle = `rgba(255,140,60,${stays ? 0.8 : 0.95})`
        ctx.lineWidth = Math.max(1, (b - horizon) * 0.009)
        ctx.beginPath()
        ctx.moveTo(cx + side * bridgeHalf(top), top)
        ctx.lineTo(cx + side * bridgeHalf(b), b)
        ctx.stroke()
      }
    }
  }

  // White light running through the stone, from the staff towards the demon.
  const drawSplits = (t) => {
    const p = smooth(span(t, STRIKE, STRIKE + 420))
    if (!p || t > FALL + 350) return
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = 1 - span(t, FALL, FALL + 350)
    for (let n = 0; n < 5; n++) {
      ctx.beginPath()
      ctx.moveTo(staffX, feet)
      for (let i = 1; i <= 12 * p; i++) {
        const y = mix(feet, far, 1 - (1 - i / 12) ** 1.6)
        ctx.lineTo(cx + ((n - 2) * 0.38 + (noise(i, n + 40) - 0.5) * 0.5) * bridgeHalf(y), y)
      }
      for (const [wide, color] of [[9, 'rgba(90,160,255,.25)'], [2.4, '#eaf6ff']]) {
        ctx.strokeStyle = color
        ctx.lineWidth = wide * man
        ctx.stroke()
      }
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  const glowOf = (t) => mix(0.35, 1, span(t, 300, 1050)) + 0.5 * span(t, RAISE, STRIKE) + 1.6 * span(t, STRIKE - 30, STRIKE) * (1 - smooth(span(t, STRIKE + 250, STRIKE + 1300))) - 0.75 * smooth(span(t, LIGHT - 400, LIGHT + 300))
  const liftOf = (t) => 44 * smooth(span(t, RAISE, RAISE + 480)) * (1 - span(t, STRIKE - 110, STRIKE) ** 2)

  // Seen from behind, 230 units high, dark against the fire with the staff lighting one side.
  const drawWizard = (t) => {
    const lift = liftOf(t)
    const bright = Math.min(1, glowOf(t) * 0.7)
    const wind = (k) => (calm ? 0 : Math.sin(t / 210 + k) * 4 + Math.sin(t / 90 + k * 2) * 1.5) * (1 + 2.5 * span(t, STRIKE, STRIKE + 80) * (1 - span(t, STRIKE + 300, STRIKE + 1100)))
    ctx.save()
    ctx.translate(cx, feet)
    ctx.scale(man, man)
    ctx.lineCap = ctx.lineJoin = 'round'
    // His shadow falls towards us.
    ctx.fillStyle = across(ctx, 0, -6, 0, 95, [[0, 'rgba(0,0,0,.8)'], [1, 'rgba(0,0,0,0)']])
    poly(ctx, [[-44, -4], [44, -4], [80, 95], [-80, 95]])
    ctx.fill()

    const cloth = across(ctx, -58, 0, 60, 0, [[0, '#2a1512'], [0.25, '#0b0c13'], [0.62, '#161a27'], [1, blend([30, 36, 54], [104, 140, 196], bright)]])
    const rim = (color, width) => {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.stroke()
    }
    const coolRim = blend([90, 110, 150], [205, 230, 255], bright, 0.95)
    // Staff first, then the sleeve over it.
    const hand = [44, -122 - lift * 0.95]
    ctx.save()
    ctx.translate(46, -lift)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-3, -60, 4, -130, 0, -200)
    rim('#120d0d', 7)
    rim('#6b5442', 4)
    ctx.beginPath()
    ctx.moveTo(0, -198)
    ctx.bezierCurveTo(-15, -208, -13, -232, 1, -238)
    ctx.moveTo(0, -198)
    ctx.bezierCurveTo(13, -206, 13, -224, 7, -232)
    rim('#120d0d', 6)
    rim('#8a705a', 3)
    ctx.restore()
    // The other arm is held out, palm to the demon.
    const reach = -112 - lift * 0.5
    ctx.beginPath()
    ctx.moveTo(-14, -146)
    ctx.quadraticCurveTo(-44, -140, -70, reach - 14)
    ctx.lineTo(-74, reach + 2)
    ctx.quadraticCurveTo(-60, reach + 34 + wind(1), -52, reach + 46 + wind(1))
    ctx.quadraticCurveTo(-34, -92, -14, -96)
    ctx.closePath()
    ctx.fillStyle = '#0f1019'
    ctx.fill()
    rim('rgba(255,140,70,.6)', 1.3)
    ctx.beginPath()
    ctx.moveTo(14, -146)
    ctx.quadraticCurveTo(30, -146, hand[0] - 2, hand[1] - 9)
    ctx.lineTo(hand[0] + 6, hand[1] + 8)
    ctx.quadraticCurveTo(hand[0] - 2, hand[1] + 40 + wind(2), hand[0] - 10, hand[1] + 54 + wind(2))
    ctx.quadraticCurveTo(22, -88, 12, -92)
    ctx.closePath()
    ctx.fillStyle = cloth
    ctx.fill()
    rim(coolRim, 1.8)
    ctx.fillStyle = '#d9b79c'
    ctx.beginPath()
    ctx.ellipse(hand[0] + 2, hand[1], 6, 8, 0, 0, 7)
    ctx.fill()

    // The cloak: one sweep from the shoulders to a hem the wind moves.
    const hem = [-50, -30, -10, 11, 31, 48].map((x, i) => [x + wind(i) * 1.6 - 8, (i % 2 ? 5 : -1) + wind(i + 3) * 0.6])
    ctx.beginPath()
    ctx.moveTo(-9, -158)
    ctx.bezierCurveTo(-34, -152, -32, -110, -40, -62)
    ctx.quadraticCurveTo(-46, -28, ...hem[0])
    hem.slice(1).forEach(([x, y], i) => ctx.quadraticCurveTo((hem[i][0] + x) / 2, y + 7, x, y))
    ctx.quadraticCurveTo(42, -34, 36, -66)
    ctx.bezierCurveTo(30, -112, 34, -152, 9, -158)
    ctx.closePath()
    ctx.fillStyle = cloth
    ctx.fill()
    ctx.save()
    ctx.clip()
    hem.forEach(([x], i) => {
      ctx.beginPath()
      ctx.moveTo((i - 2.5) * 8, -146)
      ctx.quadraticCurveTo((i - 2.5) * 11, -70, x + 8, 8)
      rim('rgba(3,4,10,.6)', 6)
      ctx.translate(3.5, 0)
      rim(`rgba(150,180,230,${0.1 + (i / 5) * 0.34 * bright})`, 1.6)
      ctx.translate(-3.5, 0)
    })
    ctx.restore()
    ctx.beginPath()
    ctx.moveTo(-9, -158)
    ctx.bezierCurveTo(-34, -152, -32, -110, -40, -62)
    ctx.quadraticCurveTo(-46, -28, ...hem[0])
    rim('rgba(255,140,70,.75)', 1.6)
    ctx.beginPath()
    ctx.moveTo(hem[5][0], hem[5][1])
    ctx.quadraticCurveTo(42, -34, 36, -66)
    ctx.bezierCurveTo(30, -112, 34, -152, 9, -158)
    rim(coolRim, 1.8)

    // Long grey hair, then the hat with its bent point.
    ctx.beginPath()
    ctx.moveTo(-15, -172)
    ctx.quadraticCurveTo(-21, -138, -11 + wind(4) * 0.5, -104)
    ctx.quadraticCurveTo(0 + wind(5) * 0.5, -94, 9 + wind(4) * 0.5, -106)
    ctx.quadraticCurveTo(20, -138, 15, -172)
    ctx.closePath()
    ctx.fillStyle = across(ctx, -18, 0, 18, 0, [[0, '#5a4038'], [0.4, '#3f4250'], [1, blend([96, 102, 120], [206, 224, 246], bright)]])
    ctx.fill()
    for (let i = -2; i < 3; i++) {
      ctx.beginPath()
      ctx.moveTo(i * 5, -168)
      ctx.quadraticCurveTo(i * 6.5, -135, i * 4 + wind(4) * 0.5, -104)
      rim('rgba(20,22,34,.5)', 1.4)
    }
    ctx.save()
    ctx.translate(0, -172)
    ctx.rotate(-0.05 - lift * 0.002)
    const felt = across(ctx, -30, 0, 32, 0, [[0, '#2c1712'], [0.35, '#0f111a'], [0.7, '#1c2131'], [1, blend([44, 52, 76], [112, 150, 204], bright)]])
    ctx.beginPath()
    ctx.moveTo(-22, 0)
    ctx.quadraticCurveTo(-13, -34, -8, -52)
    ctx.quadraticCurveTo(-6, -66, -24 + wind(6) * 0.4, -74)
    ctx.quadraticCurveTo(4, -76, 9, -50)
    ctx.quadraticCurveTo(14, -26, 23, 0)
    ctx.closePath()
    ctx.fillStyle = felt
    ctx.fill()
    rim('rgba(255,150,80,.5)', 1.3)
    ctx.beginPath()
    ctx.ellipse(0, 1, 36, 7, 0, 0, 7)
    ctx.fillStyle = felt
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(0, 1, 36, 7, 0, -1.4, 1)
    rim(coolRim, 1.8)
    ctx.beginPath()
    ctx.ellipse(0, 1, 36, 7, 0, 1.7, 4.4)
    rim('rgba(255,140,70,.85)', 1.8)
    ctx.restore()
    ctx.restore()
    ctx.globalCompositeOperation = 'lighter'
    const top = feet - (218 + lift) * man
    const power = glowOf(t)
    light(cold, staffX, top, 150 * man * power, 0.95)
    light(cold, staffX, top, 24 * man * (1 + power * 0.3))
    ctx.globalCompositeOperation = 'source-over'
  }

  // The strike: a flat ring that races over the stone, a dome of light above it, and rays.
  const drawShock = (t) => {
    const age = t - STRIKE
    if (age < 0 || age > 1500) return
    ctx.globalCompositeOperation = 'lighter'
    const reach = Math.hypot(W, H)
    const gone = 1 - smooth(span(age, 150, 1300))
    const ring = (delay, speed, flat, alpha) => {
      const p = 1 - (1 - span(age - delay, 0, speed)) ** 2.4
      if (p <= 0 || p === 1) return
      const r = reach * p * 0.95
      ctx.save()
      ctx.translate(staffX, feet)
      ctx.scale(1, flat)
      ctx.globalAlpha = alpha * (1 - p ** 2)
      ctx.fillStyle = round(ctx, 0, 0, r, [[0, 'rgba(60,120,255,0)'], [0.62, 'rgba(70,130,255,.05)'], [0.86, 'rgba(110,180,255,.5)'], [0.95, '#ffffff'], [0.975, 'rgba(190,225,255,.85)'], [1, 'rgba(120,120,255,0)']])
      ctx.fillRect(-r, -r, r * 2, r * 2)
      ctx.restore()
    }
    ring(0, 900, 1, 0.75)
    ring(0, 1000, 0.3, 1)
    ring(170, 1100, 0.3, 0.8)
    for (let i = 0; i < 22; i++) {
      const a = -Math.PI * noise(i, 60) + (calm ? 0 : Math.sin(i) * age * 0.00012)
      const long = reach * (0.35 + noise(i, 61) * 0.6)
      const wide = 0.012 + noise(i, 62) * 0.03
      ctx.globalAlpha = gone * 0.55
      ctx.fillStyle = round(ctx, staffX, feet, long, [[0, 'rgba(235,246,255,.95)'], [0.3, 'rgba(140,195,255,.35)'], [1, 'rgba(70,120,255,0)']])
      poly(ctx, [[staffX, feet], [staffX + Math.cos(a - wide) * long, feet + Math.sin(a - wide) * long], [staffX + Math.cos(a + wide) * long, feet + Math.sin(a + wide) * long]])
      ctx.fill()
    }
    light(cold, staffX, feet, reach * 0.42 * (0.5 + gone * 0.5), gone)
    light(cold, staffX, feet, reach * 0.8, gone, 22 * man)
    ctx.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 60; i++) {
      const a = -Math.PI * noise(i, 63)
      const far = (1 - Math.exp(-age / 260)) * reach * 0.42 * noise(i, 64)
      const size = (1 + noise(i, 65) * 3) * gone
      ctx.fillStyle = i % 3 ? '#cfe7ff' : '#ffffff'
      ctx.fillRect(staffX + Math.cos(a) * far, feet + Math.sin(a) * far + (age / 1000) ** 2 * 90, size, size)
    }
  }

  // With the demon gone, a bridge of light grows to a door at the end of the hall.
  const drawPassage = (t) => {
    const p = smooth(span(t, LIGHT, LIGHT + 700))
    if (!p) return
    ctx.globalCompositeOperation = 'lighter'
    const end = horizon + (far - horizon) * 0.35
    const reach = mix(edge, end, p)
    const wide = Math.min(W, H) * (tall ? 0.036 : 0.029)
    light(cold, cx, end - wide * 2, wide * 9 * p, 0.5 * p)
    ctx.fillStyle = `rgba(240,248,255,${p})`
    ctx.beginPath()
    ctx.moveTo(cx - wide, end)
    ctx.lineTo(cx - wide, end - wide * 2.4)
    ctx.quadraticCurveTo(cx - wide * 0.8, end - wide * 3.7, cx, end - wide * 4.3)
    ctx.quadraticCurveTo(cx + wide * 0.8, end - wide * 3.7, cx + wide, end - wide * 2.4)
    ctx.lineTo(cx + wide, end)
    ctx.fill()
    poly(ctx, [[cx - bridgeHalf(edge), edge], [cx + bridgeHalf(edge), edge], [cx + bridgeHalf(reach), reach], [cx - bridgeHalf(reach), reach]], across(ctx, 0, edge, 0, end, [[0, 'rgba(90,150,255,.4)'], [1, 'rgba(200,228,255,.7)']]))
    ctx.strokeStyle = 'rgba(225,242,255,.9)'
    ctx.lineWidth = 1.6
    for (let i = 0; i <= 9; i++) {
      const y = horizon + (end - horizon) * ((edge - horizon) / (end - horizon)) ** (i / 9)
      if (y < reach - 1) continue
      ctx.beginPath()
      ctx.moveTo(cx - bridgeHalf(y), y)
      ctx.lineTo(cx + bridgeHalf(y), y)
      ctx.stroke()
    }
    for (const side of [-1, 1]) {
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(cx + side * bridgeHalf(edge), edge)
      ctx.lineTo(cx + side * bridgeHalf(reach), reach)
      ctx.stroke()
    }
    ctx.globalCompositeOperation = 'source-over'
  }

  const drawEmbers = (t) => {
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 130; i++) {
      const near = noise(i, 72) ** 3
      const life = (noise(i, 70) + (calm ? 0 : t / mix(5200, 2200, near))) % 1
      const x = noise(i, 71) * W + Math.sin(life * 9 + i) * 24
      const y = H * (1.05 - life * 1.1)
      const size = mix(1.4, 5.5, near)
      ctx.globalAlpha = Math.sin(life * Math.PI) * mix(0.9, 0.3, span(t, LIGHT, LIGHT + 600))
      ctx.fillStyle = t > LIGHT + 300 && i % 3 ? '#a9d2ff' : i % 4 ? '#ff8a2c' : '#ffd98a'
      ctx.fillRect(x, y, size, size * 1.4)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  const lettering = (text, size, room, colors, halo) => {
    ctx.font = `900 ${size}px ${FONT}`
    const px = size * Math.min(1, room / ctx.measureText(text).width)
    ctx.font = `900 ${px}px ${FONT}`
    const wide = ctx.measureText(text).width + px
    return {
      wide,
      high: px * 2,
      ink: wide - px,
      image: layer(wide, px * 2, ratio, (c) => {
        c.font = `900 ${px}px ${FONT}`
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.lineJoin = 'round'
        c.lineWidth = px * 0.16
        c.strokeStyle = 'rgba(4,6,16,.9)'
        c.shadowColor = halo
        c.shadowBlur = px * 0.32 * ratio
        c.strokeText(text, wide / 2, px)
        c.shadowBlur = 0
        c.fillStyle = across(c, 0, px * 0.6, 0, px * 1.4, colors)
        c.fillText(text, wide / 2, px)
      }),
    }
  }
  const put = (word, x, y, scale, alpha) => {
    ctx.globalAlpha = clamp(alpha)
    ctx.drawImage(word.image, x - (word.wide * scale) / 2, y - (word.high * scale) / 2, word.wide * scale, word.high * scale)
    ctx.globalAlpha = 1
  }
  const ice = [[0, '#ffffff'], [0.55, '#d3e8ff'], [1, '#7fb0f5']]
  const gold = [[0, '#fffbe6'], [0.5, '#ffdf8a'], [1, '#e79a2c']]
  // Two words left of the wizard and two right; on a phone, two lines at his feet.
  const size = tall ? W * 0.155 : Math.min(H * 0.115, W * 0.06)
  const shout = WORDS.map(([word]) => lettering(word, size, W, ice, '#2f7bff'))
  const gap = size * 0.3
  const spots = shout.map((word, i) => {
    const other = shout[i ^ 1]
    const middle = tall ? cx : i < 2 ? W * 0.205 : W * 0.79
    const total = word.ink + gap + other.ink
    return [i % 2 ? middle + total / 2 - word.ink / 2 : middle - total / 2 + word.ink / 2, tall ? H * (i < 2 ? 0.868 : 0.945) : H * 0.84]
  })
  const name = (winner || '').toUpperCase()
  // A long name takes two lines on a phone, split at the space nearest its middle.
  const spaces = [...name].flatMap((c, i) => (c === ' ' ? [i] : []))
  const cut = spaces.sort((a, b) => Math.abs(a - name.length / 2) - Math.abs(b - name.length / 2))[0]
  const lines = !name ? [] : tall && name.length > 9 && cut ? [name.slice(0, cut), `${name.slice(cut + 1)},`] : [`${name},`]
  const ending = [
    ...lines.map((line) => lettering(line, tall ? W * 0.17 : H * 0.17, W * 0.9, gold, '#ff9a2c')),
    lettering('YOU MAY PASS', tall ? W * 0.13 : H * 0.115, W * 0.9, ice, '#2f7bff'),
  ]

  const draw = (t) => {
    ctx.setTransform(ratio, 0, 0, ratio, BLEED * ratio, BLEED * ratio)
    // The camera creeps in, then settles.
    const zoom = calm ? 1 : 1 + 0.05 * smooth(span(t, 0, STRIKE))
    ctx.translate(cx, feet)
    ctx.scale(zoom, zoom)
    ctx.translate(-cx, -feet)
    ctx.drawImage(hall, -BLEED, -BLEED, W + BLEED * 2, H + BLEED * 2)
    const blue = smooth(span(t, LIGHT - 300, LIGHT + 600))
    drift(haze, t, horizon - H * 0.3, H * 0.6, 0.55, 1)
    drift(smoke, t, H * 0.02, H * 0.6, 0.6, -0.8)
    drawDemon(t)
    // It lands, far below.
    const crash = span(t, FALL + 800, FALL + 950) * (1 - span(t, FALL + 1000, FALL + 1900))
    ctx.globalCompositeOperation = 'lighter'
    light(fire, cx, H * 0.86, W * 0.9, crash, H * 0.45)
    ctx.globalCompositeOperation = 'source-over'
    drift(haze, t, H * 0.5, H * 0.5, 0.5, -1.3)
    if (blue) {
      ctx.fillStyle = `rgba(8,16,44,${blue * 0.62})`
      ctx.fillRect(-50, -50, W + 100, H + 100)
      drift(mist, t, H * 0.1, H * 0.8, blue * 0.5, 1)
    }
    drawPassage(t)
    drawBridge(t, false)
    drawBridge(t, true)
    drawSplits(t)
    // Light from the staff on the stone round his feet.
    ctx.globalCompositeOperation = 'lighter'
    light(cold, staffX, feet, 150 * man * glowOf(t), 0.4, 34 * man * glowOf(t))
    ctx.globalCompositeOperation = 'source-over'
    drawWizard(t)
    drift(smoke, t, H * 0.66, H * 0.5, 0.7, 1.6)
    drawShock(t)
    drawEmbers(t)

    ctx.setTransform(ratio, 0, 0, ratio, BLEED * ratio, BLEED * ratio)
    ctx.fillStyle = fade(ctx, [cx, H * 0.5, Math.min(W, H) * 0.45, cx, H * 0.5, Math.hypot(W, H) * 0.56], [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.72)']])
    ctx.fillRect(-BLEED, -BLEED, W + BLEED * 2, H + BLEED * 2)
    shout.forEach((word, i) => {
      const at = WORDS[i][1]
      if (t < at) return
      const hit = calm ? 1 : mix(i === 3 ? 3 : 1.7, 1, smooth(span(t, at, at + 130)))
      put(word, ...spots[i], hit, span(t, at, at + 90) * (1 - span(t, LIGHT - 150, LIGHT + 100)))
    })
    ending.forEach((word, i) => {
      const at = NAME + i * 220
      const y = tall ? H * (0.285 - (ending.length - 1 - i) * 0.085) : H * (0.115 + (i + (name ? 0 : 0.5)) * 0.135)
      if (t >= at) put(word, cx, y, calm ? 1 : mix(1.25, 1, smooth(span(t, at, at + 260))), span(t, at, at + 200))
    })
  }

  const start = performance.now()
  const tick = () => {
    if (!canvas.isConnected) return
    draw(performance.now() - start)
    requestAnimationFrame(tick)
  }
  tick()

  playSample('/sounds/you-shall-not-pass.mp3', { volume: 1.2 })
  later(() => playSample('/sounds/wizard-bridge.mp3', { volume: 0.45 }), 1050)
  ;[700, 1400, 2100].forEach((at) => later(() => screenShake(container, { duration: 110 }), at))
  later(() => {
    flash(container, { color: '#dff1ff', duration: 260 })
    screenShake(container, { duration: 520 })
  }, STRIKE)
  later(() => screenShake(container, { duration: 380 }), FALL)
}
