// Back through a tunnel of clocks, past every sprint that was "almost done", to the place all
// time loops start: a flip clock turning over to 9:00 on Monday.
import { flash } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playClink, playPop, playRiser, playRumble, playThump, playWhoosh } from '../sound'

export const duration = 4800
export const assets = []
export const stage = '#0a0420'

const [ARRIVE, FLIP, ASK] = [2250, 2950, 3300]
const PAGES = [
  { at: -400, when: 'TODAY' },
  { at: 550, when: 'YESTERDAY' },
  { at: 950, when: 'LAST SPRINT' },
  { at: 1330, when: 'SPRINT 12' },
  { at: 1680, when: 'SPRINT 1' },
]
const LAND_MS = 230

const clamp = (n) => Math.max(0, Math.min(1, n))
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
const mix = (a, b, n) => a + (b - a) * n
// The same "random" number every time for the same i.
const noise = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const FONT = '"Arial Black", Inter, system-ui, sans-serif'

function fitFont(ctx, text, size, room) {
  ctx.font = `900 ${size}px ${FONT}`
  const wide = ctx.measureText(text).width
  if (wide > room) ctx.font = `900 ${(size * room) / wide}px ${FONT}`
}

function layer(width, height, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(width), height: Math.ceil(height) })
  draw(canvas.getContext('2d'))
  return canvas
}

const clockFace = (rim) =>
  layer(240, 240, (c) => {
    c.translate(120, 120)
    c.shadowColor = rim
    c.shadowBlur = 16
    c.fillStyle = rim
    c.beginPath()
    c.arc(0, 0, 100, 0, 7)
    c.fill()
    c.shadowBlur = 0
    c.fillStyle = '#fbf5e4'
    c.beginPath()
    c.arc(0, 0, 87, 0, 7)
    c.fill()
    c.fillStyle = '#251447'
    c.font = `900 24px ${FONT}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let hour = 1; hour <= 12; hour++) {
      const angle = (hour / 12) * Math.PI * 2 - Math.PI / 2
      c.fillText(hour, Math.cos(angle) * 68, Math.sin(angle) * 68)
    }
  })

// The bedside, in the brown of an old photograph.
function paintRoom(c, W, H, top) {
  const wall = c.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H * 0.4, Math.max(W, H) * 0.75)
  wall.addColorStop(0, '#d9a765')
  wall.addColorStop(0.5, '#8d5a2c')
  wall.addColorStop(1, '#24120a')
  c.fillStyle = wall
  c.fillRect(0, 0, W, H)
  // Morning, through the blinds.
  c.save()
  c.transform(1, -0.22, 0, 1, 0, 0)
  c.fillStyle = '#ffe3a52e'
  const slat = H * 0.055
  for (let i = 0; i < 9; i++) c.fillRect(W * 0.08, H * 0.12 + i * slat * 1.7, W * 0.84, slat)
  c.restore()

  const wood = c.createLinearGradient(0, top, 0, H)
  wood.addColorStop(0, '#6d3f1d')
  wood.addColorStop(0.25, '#47260f')
  wood.addColorStop(1, '#170a04')
  c.fillStyle = wood
  c.fillRect(0, top, W, H - top)
  c.fillStyle = '#c98a4a'
  c.fillRect(0, top, W, Math.max(2, H * 0.006))
  // Film grain and scratches.
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = noise(i, 3) > 0.5 ? '#fff1' : '#0002'
    c.fillRect(noise(i) * W, noise(i, 2) * H, 2, 2)
  }
  c.fillStyle = '#ffeccb22'
  for (let i = 0; i < 5; i++) c.fillRect(noise(i, 7) * W, 0, 1, H)
}

export function run(container, { winner } = {}) {
  const [W, H] = [window.innerWidth, window.innerHeight]
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const reduced = prefersReducedMotion()
  const canvas = Object.assign(document.createElement('canvas'), { width: W * ratio, height: H * ratio })
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:42'
  const ctx = canvas.getContext('2d')
  canvas.animate([{ opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, canvas, duration)

  const faces = ['#ffd166', '#c77dff', '#4cc9f0', '#ff5d8f'].map(clockFace)
  const far = Math.hypot(W, H) / 2
  const [cx, cy] = [W / 2, H / 2]

  // Everything rushes away from the viewer, because this trip goes backward.
  const drawTunnel = (t) => {
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, far)
    glow.addColorStop(0, '#f3d9ff')
    glow.addColorStop(0.12, '#b45cff')
    glow.addColorStop(0.45, '#3c1190')
    glow.addColorStop(1, '#0a0420')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, H)
    const travel = (t / 1000) * 0.42 + (t / 1000) ** 2 * 0.2
    ctx.lineCap = 'round'
    for (let i = 0; i < 170; i++) {
      const depth = 1 - ((noise(i) + travel * (1 + noise(i, 2))) % 1)
      const angle = noise(i, 3) * Math.PI * 2 + travel * 0.5
      const near = depth ** 2.2 * far * 1.25
      const reach = near * (1.12 + travel * 0.16)
      ctx.strokeStyle = ['#ffffff', '#ffd166', '#7ee8ff', '#ff9ee5'][i % 4]
      ctx.globalAlpha = clamp((1 - depth) * 5) * 0.75
      ctx.lineWidth = 0.6 + depth * 4
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(angle) * near, cy + Math.sin(angle) * near)
      ctx.lineTo(cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach)
      ctx.stroke()
    }
    const clocks = Array.from({ length: 34 }, (_, i) => ({ i, depth: 1 - ((i / 34 + travel * 0.75) % 1) })).sort((a, b) => a.depth - b.depth)
    for (const { i, depth } of clocks) {
      const angle = i * 2.4 + travel * 0.7
      const out = (0.06 + depth ** 2 * 1.1) * far
      const size = (0.03 + depth ** 2 * 0.36) * Math.min(far, H * 0.7)
      ctx.save()
      ctx.globalAlpha = clamp((1 - depth) * 6) * clamp(depth * 5)
      ctx.translate(cx + Math.cos(angle) * out, cy + Math.sin(angle) * out)
      ctx.rotate(noise(i, 5) - 0.5)
      ctx.scale(size / 120, size / 120)
      ctx.drawImage(faces[i % 4], -120, -120)
      ctx.strokeStyle = '#251447'
      for (const [speed, long, thick] of [[-9, 58, 7], [-0.75, 38, 11]]) {
        const hand = noise(i, 6) * 6 + travel * speed * 3
        ctx.lineWidth = thick
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(Math.cos(hand) * long, Math.sin(hand) * long)
        ctx.stroke()
      }
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }

  const pageW = Math.min(W * 0.8, H * (W > H ? 0.72 : 0.86))
  const pageH = Math.min(pageW * 0.74, H * (W > H ? 0.57 : 0.68))
  const drawPage = ({ when }) => {
    ctx.shadowColor = '#0009'
    ctx.shadowBlur = 30
    ctx.fillStyle = '#fffaf0'
    ctx.beginPath()
    ctx.roundRect(-pageW / 2, -pageH / 2, pageW, pageH, pageW * 0.03)
    ctx.fill()
    ctx.shadowBlur = 0
    ctx.fillStyle = '#e63946'
    ctx.beginPath()
    ctx.roundRect(-pageW / 2, -pageH / 2, pageW, pageH * 0.36, [pageW * 0.03, pageW * 0.03, 0, 0])
    ctx.fill()
    ctx.fillStyle = '#fff'
    fitFont(ctx, when, pageW * 0.135, pageW * 0.88)
    ctx.fillText(when, 0, -pageH * 0.3)
    ctx.fillStyle = '#8a7f93'
    ctx.font = `900 ${pageW * 0.05}px ${FONT}`
    ctx.fillText('STATUS', 0, 0)
    ctx.fillStyle = '#251447'
    fitFont(ctx, '“ALMOST DONE”', pageW * 0.13, pageW * 0.9)
    ctx.fillText('“ALMOST DONE”', 0, pageH * 0.2)
    ctx.fillStyle = '#251447'
    for (const x of [-0.3, 0.3]) {
      ctx.beginPath()
      ctx.roundRect(x * pageW - pageW * 0.02, -pageH * 0.56, pageW * 0.04, pageH * 0.13, pageW * 0.02)
      ctx.fill()
    }
  }
  // Torn-off pages fly back onto the pad.
  const drawPages = (t) => {
    PAGES.forEach((page, i) => {
      if (t < page.at || t > (PAGES[i + 1]?.at ?? ARRIVE) + LAND_MS) return
      const land = smooth((t - page.at) / LAND_MS)
      const side = i % 2 ? 1 : -1
      ctx.save()
      ctx.translate(cx + (1 - land) * side * W * 0.75, cy - (1 - land) * H * 0.4)
      ctx.rotate((1 - land) * side * 1.3 + side * 0.025)
      ctx.scale(mix(1.7, 1, land), mix(1.7, 1, land))
      drawPage(page)
      ctx.restore()
    })
  }

  const clockW = Math.min(W * 0.9, H * 1.2)
  const clockH = clockW * 0.42
  const clockY = H * 0.36
  const room = layer(W, H, (c) => paintRoom(c, W, H, clockY + clockH * 0.56))

  // One pair of flaps. `turn` runs 0 to 1: the old top folds down, then the new bottom lands.
  const drawFlap = (from, to, x, wide, tall, turn) => {
    const half = (text, top, squash) => {
      ctx.save()
      ctx.translate(x, 0)
      ctx.scale(1, squash)
      ctx.beginPath()
      ctx.rect(-wide / 2, top ? -tall / 2 : 0, wide, tall / 2)
      ctx.clip()
      ctx.fillStyle = top ? '#2b2622' : '#1d1916'
      ctx.beginPath()
      ctx.roundRect(-wide / 2, -tall / 2, wide, tall, tall * 0.07)
      ctx.fill()
      ctx.fillStyle = '#fff3d6'
      ctx.font = `900 ${tall * 0.82}px ${FONT}`
      ctx.fillText(text, 0, tall * 0.04, wide * 0.92)
      ctx.restore()
    }
    half(to, true, 1)
    half(turn < 1 ? from : to, false, 1)
    if (turn < 0.5) half(from, true, 1 - turn * 2)
    else if (turn < 1) half(to, false, turn * 2 - 1)
    ctx.fillStyle = '#000'
    ctx.fillRect(x - wide / 2, -tall * 0.01, wide, tall * 0.02)
  }

  const question = `${winner ?? 'Hey'},`
  const drawClock = (t) => {
    ctx.drawImage(room, 0, 0)
    const jolt = t > FLIP + 260 ? Math.sin((t - FLIP) / 22) * Math.exp(-(t - FLIP - 260) / 90) * H * 0.008 : 0
    ctx.save()
    ctx.translate(cx, clockY + jolt)
    const zoom = mix(1.12, 1, smooth((t - ARRIVE) / 600))
    ctx.scale(zoom, zoom)
    ctx.shadowColor = '#000a'
    ctx.shadowBlur = 40
    ctx.shadowOffsetY = clockH * 0.05
    const shell = ctx.createLinearGradient(0, -clockH / 2, 0, clockH / 2)
    shell.addColorStop(0, '#f3dcae')
    shell.addColorStop(0.15, '#c79a5b')
    shell.addColorStop(1, '#7d4f24')
    ctx.fillStyle = shell
    ctx.beginPath()
    ctx.roundRect(-clockW / 2, -clockH / 2, clockW, clockH, clockH * 0.12)
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.fillStyle = '#0d0a08'
    ctx.beginPath()
    ctx.roundRect(-clockW * 0.47, -clockH * 0.42, clockW * 0.94, clockH * 0.84, clockH * 0.07)
    ctx.fill()

    const turn = clamp((t - FLIP) / 300)
    const tall = clockH * 0.68
    drawFlap('8', '9', -clockW * 0.33, clockW * 0.22, tall, turn)
    drawFlap('59', '00', clockW * 0.02, clockW * 0.4, tall, turn)
    ctx.fillStyle = '#ffb347'
    ctx.font = `900 ${clockH * 0.15}px ${FONT}`
    ctx.fillText('MON', clockW * 0.345, -clockH * 0.2, clockW * 0.2)
    ctx.fillText('AM', clockW * 0.345, 0, clockW * 0.2)
    ctx.fillStyle = turn === 1 ? '#ff5a3c' : '#4a2018'
    ctx.fillText('AGAIN', clockW * 0.345, clockH * 0.2, clockW * 0.2)
    ctx.restore()

    const ask = smooth((t - ASK) / 250)
    ctx.globalAlpha = ask
    ctx.fillStyle = '#ffe9bd'
    ctx.shadowColor = '#000'
    ctx.shadowBlur = 12
    const size = Math.min(W * 0.13, H * 0.115)
    const lines = W > H ? ["didn't we just do this?"] : ["didn't we", 'just do this?']
    const top = clockY + clockH * 0.56 + (H - clockY - clockH * 0.56) * (W > H ? 0.33 : 0.25)
    ;[question, ...lines].forEach((line, i) => {
      fitFont(ctx, line, size, W * 0.92)
      ctx.fillText(line, cx, top + i * size * 1.25 + (1 - ask) * size * 0.4)
    })
    ctx.shadowBlur = 0
    ctx.globalAlpha = 1
  }

  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    const real = Math.max(0, now - began)
    // Reduced motion gets still pictures: two of the pages, then the clock.
    const t = reduced ? (real < 900 ? 500 : real < ARRIVE ? ARRIVE - 100 : duration) : real
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (t < ARRIVE) {
      drawTunnel(t)
      drawPages(t)
    } else drawClock(t)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  playRiser(ARRIVE / 1000)
  playRumble(1.6)
  for (const page of PAGES.slice(1)) later(playPop, page.at + LAND_MS - 60)
  later(() => {
    flash(container, { color: '#fff3d6', duration: 450 })
    playWhoosh(0.5)
  }, ARRIVE - 60)
  later(playThump, FLIP + 270)
  later(playClink, FLIP + 300)
}
