// A cat unplugs PROD. The city goes dark block by block, two eyes blink in the blackout, and when
// the plug goes back in, the lights return as a wave that spells the winner's name in windows.
import { flash } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { scene } from '../scenes'
import { playPowerUp, playRiser, playRumble, playThump, playZap } from '../sound'

export const duration = 4800
export const assets = []
export const stage = '#03050f'

const [YANK, DARK, REPLUG] = [1250, 1950, 2820]
const OUTAGE_MS = 620
const WAVE_MS = 750

const clamp = (n) => Math.max(0, Math.min(1, n))
// Looks random, but is the same every time.
const scatter = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1
const canvasOf = (width, height) => Object.assign(document.createElement('canvas'), { width, height })

// The name as a grid of windows: how bright each one is, from 0 to 1. Lines break wherever that
// leaves the windows largest.
function nameGrid(name, width, height) {
  const FINE = 6
  const ROWS = 12
  const canvas = canvasOf(1, 1)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const type = () => {
    ctx.font = `bold ${ROWS * FINE}px Arial, sans-serif`
    ctx.letterSpacing = `${FINE}px`
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
  }
  type()
  const parts = name.match(/[^\s-]+-?\s*|-/g).slice(0, 8)
  let best = { cell: 0 }
  for (let breaks = 0; breaks < 2 ** (parts.length - 1); breaks++) {
    const lines = ['']
    parts.forEach((part, i) => {
      if (i && breaks & (1 << (i - 1))) lines.push('')
      lines[lines.length - 1] += part
    })
    const cols = Math.ceil(Math.max(...lines.map((line) => ctx.measureText(line.trim()).width)) / FINE) + 2
    const cell = Math.min(width / cols, height / (lines.length * ROWS), 26)
    if (cell > best.cell) best = { cell, cols, rows: lines.length * ROWS, lines }
  }
  const { cell, cols, rows, lines } = best
  canvas.width = cols * FINE
  canvas.height = rows * FINE
  type()
  lines.forEach((line, i) => ctx.fillText(line.trim(), canvas.width / 2, (i + 0.55) * ROWS * FINE))
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const light = (col, row) => {
    let sum = 0
    for (let y = 0; y < FINE; y++) for (let x = 0; x < FINE; x++) sum += data[((row * FINE + y) * canvas.width + col * FINE + x) * 4 + 3]
    return clamp((sum / (FINE * FINE * 255) - 0.2) * 1.8)
  }
  return { cell, cols, rows, light }
}

// Three pictures of the same skyline: no power, a normal evening, and the name.
function city(name, w, h, ledge) {
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const layer = () => {
    const ctx = canvasOf(w * ratio, h * ratio).getContext('2d')
    ctx.scale(ratio, ratio)
    return ctx
  }
  const [off, evening, sign] = [layer(), layer(), layer()]
  const top = h * (w < h ? 0.17 : 0.15)
  const grid = nameGrid(name, w * 0.94, ledge - top)
  const c = grid.cell
  const left = (w - grid.cols * c) / 2
  const y0 = top + Math.max(0, (ledge - top - grid.rows * c) * 0.4)

  const blocks = []
  for (let col = -Math.ceil(left / c), i = 0; left + col * c < w; i++) {
    const cols = Math.round(Math.max(6, (w / c) * 0.06) * (1 + scatter(i + 3) * 0.9))
    const [from, to] = [Math.max(0, col), Math.min(grid.cols, col + cols)]
    // A building that carries part of the name has to be taller than it.
    const roof = from < to ? -2 - Math.round((scatter(i + 7) * top * 0.8) / c) : Math.round((scatter(i) * (ledge - y0) * 0.45) / c)
    blocks.push({ x: left + col * c, w: cols * c, y: y0 + roof * c, col, cols, roof, tone: scatter(i + 20) })
    col += cols
  }

  for (const b of blocks) {
    const wall = off.createLinearGradient(b.x, 0, b.x + b.w, 0)
    wall.addColorStop(0, `hsl(${222 + b.tone * 44} 32% ${13 + b.tone * 14}%)`)
    wall.addColorStop(1, `hsl(${222 + b.tone * 44} 40% ${6 + b.tone * 6}%)`)
    off.fillStyle = wall
    off.fillRect(b.x, b.y - c * 0.7, b.w, h)
    off.fillStyle = `hsl(228 30% ${24 + b.tone * 8}%)`
    off.fillRect(b.x - 1, b.y - c * 0.7, b.w + 2, Math.max(2, h * 0.005))
    // Something on every roof.
    off.fillStyle = 'hsl(230 36% 12%)'
    const mid = b.x + b.w * (0.3 + b.tone * 0.4)
    if (b.tone > 0.5) {
      off.fillRect(mid, b.y - c * 0.7 - h * 0.07, Math.max(2, h * 0.004), h * 0.07)
      evening.fillStyle = '#ff4b4b'
      evening.beginPath()
      evening.arc(mid + 1, b.y - c * 0.7 - h * 0.07, Math.max(2, h * 0.005), 0, 7)
      evening.fill()
    } else off.fillRect(mid - b.w * 0.18, b.y - c * 0.7 - h * 0.022, b.w * 0.36, h * 0.022)

    // Offices keep whole floors lit, homes only a window here and there.
    const office = scatter(b.col + 60) > 0.6
    const awake = 0.12 + scatter(b.col + 80) * 0.26
    const pane = [c * 0.17, c * 0.14, c * 0.66, c * 0.72]
    for (let col = b.col; col < b.col + b.cols; col++)
      for (let row = b.roof; y0 + row * c < h; row++) {
        const [x, y] = [left + col * c + pane[0], y0 + row * c + pane[1]]
        const n = scatter(col * 7.3 + row * 13.7)
        off.fillStyle = `hsl(222 45% ${11 + n * 7}%)`
        off.fillRect(x, y, pane[2], pane[3])
        const floor = scatter(b.col * 3.1 + row)
        if (n < (office ? (floor < 0.4 ? 0.85 : 0.06) : awake)) {
          const warm = scatter(n * 99)
          evening.fillStyle = office ? `hsl(${b.tone < 0.6 ? 46 : 200} 45% ${50 + warm * 18}%)` : `hsl(${28 + warm * 18} 85% ${42 + warm * 30}%)`
          evening.fillRect(x, y, pane[2], pane[3])
        }
        const inName = col >= 0 && col < grid.cols && row >= 0 && row < grid.rows
        const bright = inName ? grid.light(col, row) : 0
        const near = col > -3 && col < grid.cols + 3 && row > -3 && row < grid.rows + 2
        if (bright > 0.05) {
          sign.fillStyle = `rgba(255,${214 + n * 30},${120 + n * 70},${bright})`
          sign.fillRect(x - c * 0.07, y - c * 0.05, pane[2] + c * 0.14, pane[3] + c * 0.1)
        } else if (!near && n < awake) {
          sign.fillStyle = `hsl(${34 + n * 10} 80% ${26 + n * 14}%)`
          sign.fillRect(x, y, pane[2], pane[3])
        }
      }
  }
  // Bloom: a tiny copy, stretched back over the original, is a cheap and very soft blur.
  for (const ctx of [evening, sign]) {
    const small = canvasOf(Math.ceil(w / 9), Math.ceil(h / 9))
    small.getContext('2d').drawImage(ctx.canvas, 0, 0, small.width, small.height)
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = 0.75
    ctx.drawImage(small, 0, 0, w, h)
  }
  return { off: off.canvas, evening: evening.canvas, sign: sign.canvas, blocks, ratio }
}

const plug = (x, color, height, cable) =>
  `<path d="${cable}" fill="none" stroke="#07080f" stroke-width="13" stroke-linecap="round"/><path d="${cable}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/>
   <rect x="${x - 24}" y="${392 - height}" width="48" height="${height}" rx="9" fill="${color}"/><rect x="${x - 24}" y="${392 - height}" width="14" height="${height}" rx="7" fill="#fff" opacity=".16"/>`

// Drawn 760 wide, standing on the window ledge.
const LEDGE = `<defs>
    <linearGradient id="sg-sill" x2="0" y2="1"><stop stop-color="#6a5668"/><stop offset=".1" stop-color="#3b3048"/><stop offset="1" stop-color="#120d1c"/></linearGradient>
    <linearGradient id="sg-strip" x2="0" y2="1"><stop stop-color="#fdfaf0"/><stop offset=".25" stop-color="#d9d4c8"/><stop offset="1" stop-color="#8b8698"/></linearGradient>
    <linearGradient id="sg-fur" x2="0" y2="1"><stop stop-color="#3a3044"/><stop offset="1" stop-color="#171220"/></linearGradient>
  </defs>
  <path d="M-2000 432H3000V1200H-2000z" fill="url(#sg-sill)"/><path d="M-2000 430H3000v5H-2000z" fill="#a98a94"/>
  ${plug(560, '#5b6b86', 58, 'M560 340C560 250 650 250 660 330S700 452 800 456H2600')}
  ${plug(622, '#ece7dc', 44, 'M622 350C622 290 700 280 720 350S760 430 900 440H2600')}
  ${plug(684, '#3f8f7a', 66, 'M684 330C684 260 760 270 790 340S860 420 1000 420H2600')}
  <g class="sg-prod">${plug(452, '#c8323c', 78, 'M452 316C450 170 560 130 640 190S820 300 1100 250 1700 330 2600 200')}
    <path d="M440 392v16M464 392v16" stroke="#e6c26a" stroke-width="7"/></g>
  <rect x="396" y="388" width="336" height="50" rx="12" fill="url(#sg-strip)"/>
  <rect x="404" y="400" width="26" height="26" rx="5" fill="#ff3b30"/><circle cx="417" cy="413" r="5" fill="#ffd0c8"/>
  <path d="M430 392h44M538 392h44M600 392h44M662 392h44" stroke="#5e596b" stroke-width="5"/>
  <g class="sg-tail" style="transform-origin:150px 420px"><path d="M160 418C70 432 30 390 52 340S20 270 6 300" fill="none" stroke="#2a2233" stroke-width="28" stroke-linecap="round"/></g>
  <path d="M178 232C120 280 108 350 116 432H324C332 350 320 280 262 232z" fill="url(#sg-fur)"/>
  <path d="M150 432C146 392 172 372 186 400M290 432C294 392 268 372 254 400" fill="none" stroke="#0d0a14" stroke-width="5" stroke-linecap="round"/>
  <path d="M192 330v92M220 360v64" fill="none" stroke="#0d0a14" stroke-width="4" stroke-linecap="round"/>
  <path d="M170 432a24 18 0 0 1 48 0zM222 432a24 18 0 0 1 48 0z" fill="#e9e2ee"/>
  <path d="M190 262q30 74 60 0z" fill="#e9e2ee"/>
  <path d="M154 196C150 166 146 130 156 102 176 112 188 124 196 134 212 129 228 129 244 134 252 124 264 112 284 102 294 130 290 166 286 196 284 240 250 262 220 262S156 240 154 196z" fill="url(#sg-fur)"/>
  <path d="M164 120l22 22-18 20zM276 120l-22 22 18 20z" fill="#a4647a"/>
  <path d="M198 222q22-14 44 0 4 26-22 28-26-2-22-28z" fill="#e9e2ee"/><path d="M212 218h16l-8 10z" fill="#e08a9a"/><path d="M220 228v7M220 235q-7 8-14 3M220 235q7 8 14 3" fill="none" stroke="#3a3044" stroke-width="3" stroke-linecap="round"/>
  <path d="M192 226l-52-10M192 233l-52 6M248 226l52-10M248 233l52 6" stroke="#fff" stroke-opacity=".65" stroke-width="2"/>
  <path d="M116 420C110 350 122 280 172 240M156 180C151 150 148 126 156 104" fill="none" stroke="#ffb870" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>
  <g class="sg-arm" style="transform-origin:284px 316px"><path d="M284 316V408" stroke="#2f2639" stroke-width="42" stroke-linecap="round"/><path d="M268 408a16 18 0 0 0 32 0z" fill="#e9e2ee" stroke="#e9e2ee" stroke-width="10"/></g>`

const EYES = `<radialGradient id="sg-shine"><stop stop-color="#d9ff6a" stop-opacity=".45"/><stop offset="1" stop-color="#d9ff6a" stop-opacity="0"/></radialGradient>
  <g class="sg-eyes" style="transform-box:fill-box;transform-origin:center"><circle cx="193" cy="190" r="40" fill="url(#sg-shine)"/><circle cx="247" cy="190" r="40" fill="url(#sg-shine)"/>
    <ellipse cx="193" cy="190" rx="19" ry="17" fill="#d9ff6a"/><ellipse cx="247" cy="190" rx="19" ry="17" fill="#d9ff6a"/>
    <g class="sg-look"><ellipse cx="193" cy="190" rx="6" ry="14" fill="#0c0a12"/><ellipse cx="247" cy="190" rx="6" ry="14" fill="#0c0a12"/><circle cx="198" cy="183" r="4" fill="#fff"/><circle cx="252" cy="183" r="4" fill="#fff"/></g></g>`

export function run(container, { winner } = {}) {
  const reduced = prefersReducedMotion()
  const { root, move } = scene(container, { duration, background: 'linear-gradient(#050a1f, #16204a 45%, #4a3560 75%)' })
  const [w, h] = [root.clientWidth, root.clientHeight]
  root.querySelector('svg').remove()
  const unit = Math.min(h / 800, w / 760)
  const offset = (w - 760 * unit) / 2
  // The drawing is 520 tall below its own origin, and hangs from the bottom of the screen.
  const rise = h - 520 * unit
  const add = (el, css, className = '') => {
    el.setAttribute('class', className)
    el.style.cssText = css
    root.appendChild(el)
    return el
  }
  const fill = 'position:absolute;inset:0;width:100%;height:100%;'
  const drawing = (art, className) => {
    root.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${w} ${h}"><g transform="translate(${offset} ${rise}) scale(${unit})">${art}</g></svg>`)
    root.lastElementChild.setAttribute('class', className)
  }

  const stars = add(canvasOf(w, h), fill).getContext('2d')
  for (let i = 0; i < 170; i++) {
    stars.fillStyle = `rgba(220,230,255,${0.2 + scatter(i) * 0.7})`
    stars.fillRect(scatter(i + 200) * w, scatter(i + 400) * h * 0.4, 1 + scatter(i + 9) * 1.4, 1 + scatter(i + 9) * 1.4)
  }
  const { off, evening, sign, blocks, ratio } = city((winner || 'You').toUpperCase(), w, h, rise + 90 * unit)
  add(off, fill)
  const lights = add(canvasOf(w * ratio, h * ratio), fill).getContext('2d')
  drawing(LEDGE, 'sg-front')
  // The room loses its light too, and only the eyes stay above the dark.
  add(document.createElement('div'), `${fill}background:rgba(1,2,10,.8)`, 'sg-night')
  drawing(EYES, 'sg-face')
  const sparks = add(canvasOf(w, h), fill).getContext('2d')

  const note = document.createElement('div')
  add(
    note,
    `position:absolute;left:${offset + 478 * unit}px;top:${rise + 204 * unit}px;width:${232 * unit}px;box-sizing:border-box;padding:${12 * unit}px;background:linear-gradient(#fff3a0,#ffd94f);color:#3a1020;font-weight:900;font-size:${33 * unit}px;line-height:1.08;text-align:center;transform:rotate(4deg);box-shadow:0 ${6 * unit}px ${16 * unit}px #0008`,
    'sg-note',
  )
  note.textContent = 'DO NOT UNPLUG: PROD'

  move('.sg-night', [{ opacity: 0 }, { opacity: 1 }], { ms: OUTAGE_MS, at: YANK })
  move('.sg-night', [{ opacity: 1 }, { opacity: 0 }], { ms: WAVE_MS, at: REPLUG, fill: 'forwards' })
  move('.sg-note', [{ filter: 'brightness(1)' }, { filter: 'brightness(.16)' }], { ms: OUTAGE_MS, at: YANK, fill: 'forwards' })

  move('.sg-tail', [{ transform: 'rotate(-5deg)' }, { transform: 'rotate(9deg)' }], { ms: 520, repeat: 10, alternate: true, easing: 'ease-in-out' })
  // Two innocent taps, then the yank. Later the same paw pushes the plug back.
  const arm = (at, turn) => ({ offset: at / duration, transform: `rotate(${turn}deg)`, easing: 'ease-in-out' })
  move(
    '.sg-arm',
    [arm(0, 0), arm(480, 0), arm(640, -72), arm(760, -52), arm(880, -72), arm(1000, -52), arm(1140, -76), arm(YANK, -118), arm(1500, -118), arm(1750, 0), arm(REPLUG - 320, 0), arm(REPLUG - 160, -112), arm(REPLUG, -70), arm(REPLUG + 160, -70), arm(REPLUG + 420, 0), arm(duration, 0)],
    { ms: duration, easing: 'linear' },
  )
  const out = `translate(${-22}px, -92px) rotate(-13deg)`
  move('.sg-prod', [{ transform: 'none' }, { transform: 'rotate(1.2deg)', offset: 0.3 }, { transform: 'none', offset: 0.55 }, { transform: 'rotate(1.2deg)', offset: 0.8 }, { transform: 'none' }], { ms: 480, at: 600 })
  move('.sg-prod', [{ transform: 'none' }, { transform: out }], { ms: 130, at: YANK, easing: 'cubic-bezier(.2,.8,.3,1.4)', fill: 'forwards' })
  move('.sg-prod', [{ transform: out }, { transform: 'none' }], { ms: 160, at: REPLUG - 160, easing: 'ease-in', fill: 'forwards' })
  // It looks at the plug, then at you, blinks, and checks whether you noticed.
  const look = (at, x) => ({ offset: at / duration, transform: `translateX(${x}px)`, easing: 'steps(1)' })
  move('.sg-look', [look(0, 0), look(350, 9), look(1500, 0), look(2280, -9), look(2460, 9), look(3300, 0), look(duration, 0)], { ms: duration, easing: 'linear' })
  for (const at of [DARK - 60, DARK + 210, 3900]) move('.sg-eyes', [{ transform: 'none' }, { transform: 'scaleY(.06)' }, { transform: 'none' }], { ms: 190, at, fill: 'none' })

  playRiser(1.1)
  later(() => {
    flash(container, { color: '#dfe9ff', duration: 220 })
    playZap()
    playRumble(0.8)
  }, YANK)
  for (const at of [YANK + 260, YANK + 450, YANK + 640]) later(playThump, at)
  later(() => {
    playZap()
    playPowerUp()
  }, REPLUG)
  later(() => {
    note.textContent = 'ROOT CAUSE: CAT'
    note.style.fontSize = `${42 * unit}px`
    playThump()
    move('.sg-note', [{ filter: 'brightness(1)', transform: 'scale(1.8) rotate(12deg)' }, { filter: 'brightness(1)', transform: 'rotate(4deg)' }], { ms: 220, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'forwards' })
  }, REPLUG + WAVE_MS + 60)

  // The city, one block at a time.
  const middle = w / 2
  const slice = (picture, x, width, alpha) => {
    if (alpha <= 0 || x + width <= 0 || x >= w) return
    const [from, to] = [Math.max(0, x), Math.min(w, x + width)]
    lights.globalAlpha = alpha
    lights.drawImage(picture, from * ratio, 0, (to - from) * ratio, h * ratio, from * ratio, 0, (to - from) * ratio, h * ratio)
  }
  const socket = [offset + 452 * unit, rise + 385 * unit]
  const bits = Array.from({ length: 46 }, (_, i) => ({ dx: (scatter(i) - 0.5) * 900 * unit, dy: -(0.25 + scatter(i + 50)) * 640 * unit, life: 350 + scatter(i + 90) * 450 }))
  const spray = (age, count) => {
    for (const bit of bits.slice(0, count)) {
      if (age < 0 || age > bit.life) continue
      const at = (ms) => [socket[0] + (bit.dx * ms) / 1000, socket[1] + (bit.dy * ms) / 1000 + 900 * unit * (ms / 1000) ** 2]
      sparks.globalAlpha = 1 - age / bit.life
      sparks.strokeStyle = '#ffe28a'
      sparks.lineWidth = 3 * unit
      sparks.beginPath()
      sparks.moveTo(...at(Math.max(0, age - 35)))
      sparks.lineTo(...at(age))
      sparks.stroke()
    }
  }
  // Kept small, and each arc holds its shape for a while: it must never strobe the screen.
  const arcs = (age) => {
    if (age < 0 || age > 480) return
    const shape = Math.floor(age / 160)
    for (let a = 0; a < 4; a++) {
      const angle = -2.9 + a * 0.85 + scatter(shape * 5 + a) * 0.5
      const path = new Path2D()
      path.moveTo(...socket)
      for (let s = 1; s <= 7; s++) {
        const bend = angle + (scatter(shape * 31 + a * 11 + s) - 0.5) * 0.8
        path.lineTo(socket[0] + Math.cos(bend) * s * 27 * unit, socket[1] + Math.sin(bend) * s * 27 * unit)
      }
      for (const [width, color] of [[16, 'rgba(90,150,255,.25)'], [7, 'rgba(140,190,255,.6)'], [2.5, '#fff']]) {
        sparks.globalAlpha = 1 - (age % 160) / 260
        sparks.lineWidth = width * unit
        sparks.strokeStyle = color
        sparks.stroke(path)
      }
    }
  }
  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!root.isConnected) return
    const t = now - began
    lights.clearRect(0, 0, w * ratio, h * ratio)
    if (t < REPLUG)
      for (const b of blocks) {
        const away = Math.abs(b.x + b.w / 2 - middle) / middle
        slice(evening, b.x, b.w, 1 - clamp((t - YANK - 60 - away * (OUTAGE_MS - 100)) / 60))
      }
    else
      for (let x = 0, step = Math.ceil(w / 60); x < w; x += step) slice(sign, x, step, clamp((t - REPLUG - (x / w) * (WAVE_MS - 200)) / 200))
    if (!reduced) {
      sparks.clearRect(0, 0, w, h)
      spray(t - YANK, 46)
      spray(t - REPLUG, 16)
      arcs(t - YANK)
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
