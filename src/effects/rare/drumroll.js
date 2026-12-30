// The drum roll builds, the curtain opens a crack too early on a rubber chicken, and then it whips
// open for real: the winner's name in lights, with the chicken demoted to understudy.
import { confettiBurst, flash } from '../primitives'
import { later } from '../runtime'
import { scene } from '../scenes'
import { playFanfare, playSample, playSqueak, playWhoosh } from '../sound'

const ROLL = '/sounds/drum-roll.mp3'
const CHICKEN = '/images/rubber-chicken.webp'

export const duration = 4700
export const assets = [ROLL, CHICKEN]
export const stage = '#0a0204'

const [PEEK, SHUT, OPEN] = [760, 1560, 2350]
// The last hit of the roll is 3.86 s into the clip, and it has to land on OPEN.
const ROLL_START = 3.86 - OPEN / 1000

const canvasOf = (width, height) => Object.assign(document.createElement('canvas'), { width, height })

// Velvet, worked out pixel by pixel: soft folds that catch the light on their edges, the way a
// pile fabric does. Drawn small and scaled up, because velvet has no sharp detail to lose.
function velvet(folds, seed) {
  const [w, h] = [420, 300]
  const canvas = canvasOf(w, h)
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    const down = y / h
    for (let x = 0; x < w; x++) {
      const u = x / w
      const phase = 6.283 * folds * u + 1.5 * Math.sin(u * 11 + seed) + 0.5 * Math.sin(down * 3 + u * 17 + seed)
      const height = Math.sin(phase) + 0.35 * Math.sin(phase * 2.3 + seed + down)
      const slope = Math.cos(phase) + 0.8 * Math.cos(phase * 2.3 + seed + down)
      const body = Math.max(0, 0.42 + height * 0.3 + slope * 0.16)
      const sheen = Math.max(0, slope * 0.62 - 0.25) ** 2 * (0.5 + 0.5 * Math.sin(down * 5 + u * 23))
      // Footlights from below, shadow under the valance above.
      const light = (0.5 + 0.55 * down ** 2) * Math.min(1, 0.25 + down * 5) * (0.96 + Math.random() * 0.08)
      const at = (y * w + x) * 4
      image.data[at] = (28 + 190 * body + 120 * sheen) * light
      image.data[at + 1] = (2 + 16 * body ** 2 + 62 * sheen) * light + 14 * body * down ** 6
      image.data[at + 2] = (10 + 30 * body + 74 * sheen) * light
      image.data[at + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

// A backdrop of hanging gold tinsel.
function tinsel() {
  const canvas = canvasOf(640, 360)
  const ctx = canvas.getContext('2d')
  for (let x = 0; x < 640; x += 2)
    for (let y = -Math.random() * 60; y < 360; ) {
      const length = 12 + Math.random() * 60
      const shine = Math.random() ** 3
      ctx.fillStyle = `hsl(${36 + shine * 12} 85% ${14 + shine * 62}%)`
      ctx.fillRect(x, y, 2, length)
      y += length
    }
  return canvas
}

// Breaks a name, at spaces and hyphens, where it leaves the lettering largest.
function layOut(ctx, family, name, width, height) {
  const parts = name.match(/[^\s-]+-?\s*|-/g).slice(0, 8)
  ctx.font = `900 100px ${family}`
  let best = { size: 0 }
  for (let breaks = 0; breaks < 2 ** (parts.length - 1); breaks++) {
    const lines = ['']
    parts.forEach((part, i) => {
      if (i && breaks & (1 << (i - 1))) lines.push('')
      lines[lines.length - 1] += part
    })
    const widest = Math.max(...lines.map((line) => ctx.measureText(line.trim()).width))
    const size = Math.min(height / lines.length / 1.05, (width / widest) * 100)
    if (size > best.size) best = { size, lines: lines.map((line) => line.trim()) }
  }
  return best
}

const bulb = (ctx, x, y, r, lit = true) => {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4)
  glow.addColorStop(0, lit ? '#fff' : '#a8712c')
  glow.addColorStop(0.35, lit ? '#fff1b0' : '#6b3f14')
  glow.addColorStop(0.45, lit ? 'rgba(255,180,60,.55)' : 'rgba(0,0,0,.3)')
  glow.addColorStop(1, 'rgba(255,140,30,0)')
  ctx.fillStyle = glow
  ctx.fillRect(x - r * 2.4, y - r * 2.4, r * 4.8, r * 4.8)
}

// The sign, with half of its border bulbs lit. Two of these take turns, so the lights chase.
function marquee(name, w, h, odd) {
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const canvas = canvasOf(w * ratio, h * ratio)
  const ctx = canvas.getContext('2d')
  ctx.scale(ratio, ratio)
  const edge = Math.min(w, h) * 0.085
  const gold = ctx.createLinearGradient(0, 0, 0, h)
  gold.addColorStop(0, '#ffe9a6')
  gold.addColorStop(0.5, '#c9821f')
  gold.addColorStop(1, '#7a4310')
  ctx.fillStyle = gold
  ctx.roundRect(0, 0, w, h, edge)
  ctx.fill()
  const face = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 1.7)
  face.addColorStop(0, '#6d0f22')
  face.addColorStop(1, '#25040c')
  ctx.fillStyle = face
  ctx.beginPath()
  ctx.roundRect(edge, edge, w - edge * 2, h - edge * 2, edge * 0.5)
  ctx.fill()

  const across = Math.round((w - edge) / edge / 1.1 / 2) * 2
  const down = Math.round((h - edge) / edge / 1.1 / 2) * 2
  const step = [(w - edge) / across, (h - edge) / down]
  for (let i = 0; i <= across; i++)
    for (const y of [edge / 2, h - edge / 2]) bulb(ctx, edge / 2 + i * step[0], y, edge * 0.24, (i % 2 === 1) === odd)
  for (let i = 1; i < down; i++)
    for (const x of [edge / 2, w - edge / 2]) bulb(ctx, x, edge / 2 + i * step[1], edge * 0.24, (i % 2 === 1) === odd)

  const family = getComputedStyle(document.body).fontFamily
  const { lines, size } = layOut(ctx, family, name, w - edge * 4.4, h - edge * 3.4)
  const font = `900 ${size}px ${family}`
  // Bulbs too small to see would only make small letters harder to read.
  const bulbs = size > 48
  const letters = canvasOf(Math.ceil(w), Math.ceil(h))
  const mask = letters.getContext('2d', { willReadFrequently: true })
  for (const c of [ctx, mask]) {
    c.font = font
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
  }
  lines.forEach((line, i) => {
    const y = h / 2 + (i - (lines.length - 1) / 2) * size * 1.05 + size * 0.05
    ctx.strokeStyle = bulbs ? '#ffcf5e' : '#b8381a'
    ctx.lineWidth = size * 0.09
    ctx.strokeText(line, w / 2, y)
    ctx.fillStyle = bulbs ? '#b8381a' : '#fff6d0'
    ctx.fillText(line, w / 2, y)
    mask.fillText(line, w / 2, y)
  })
  if (!bulbs) return canvas
  // A bulb wherever the middle of a stroke is, so the letters are made of lights.
  const inside = mask.getImageData(0, 0, letters.width, letters.height).data
  const filled = (x, y) => inside[(Math.round(y) * letters.width + Math.round(x)) * 4 + 3] > 128
  const gap = Math.max(3, size / 11)
  for (let y = edge, row = 0; y < h - edge; y += gap * 0.87, row++)
    for (let x = edge + (row % 2 ? gap / 2 : 0); x < w - edge; x += gap)
      if (filled(x, y) && filled(x - gap * 0.3, y) && filled(x + gap * 0.3, y)) bulb(ctx, x, y, gap * 0.36)
  return canvas
}

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const { root, move } = scene(container, { duration, background: '#0a0204' })
  const [w, h] = [root.clientWidth, root.clientHeight]
  const narrow = w < h
  const add = (el, css, className = '') => {
    el.className = className
    el.style.cssText = `position:absolute;${css}`
    root.appendChild(el)
    return el
  }
  const box = (css, className) => add(document.createElement('div'), css, className)

  // The stage behind the curtain.
  const floor = h * 0.8
  add(tinsel(), `left:0;top:0;width:100%;height:${floor}px`)
  box(`left:0;right:0;top:0;height:${floor}px;background:radial-gradient(ellipse at 50% 45%, transparent 20%, rgba(20,2,30,.88) 85%)`)
  box(`left:0;right:0;top:${floor}px;bottom:0;background:linear-gradient(#a45a22, #3a1608)`)
  const signW = Math.min(w * 0.86, h * 1.35)
  const signH = Math.min(h * 0.44, signW * (narrow ? 0.62 : 0.5))
  const signX = (w - signW) / 2
  const signY = narrow ? h * 0.2 : h * 0.17
  const place = `left:${signX}px;top:${signY}px;width:${signW}px;height:${signH}px;`
  box(`left:${signX}px;top:${floor}px;width:${signW}px;height:${h * 0.12}px;background:radial-gradient(ellipse at 50% 0, rgba(255,210,110,.75), transparent 70%)`)
  box(`${place}box-shadow:0 0 ${h * 0.16}px ${h * 0.04}px rgba(255,170,60,.75);border-radius:${signH * 0.1}px`, 'dr-glow')
  add(marquee(name, signW, signH, false), place, 'dr-sign')
  add(marquee(name, signW, signH, true), place, 'dr-chase')
  move('.dr-chase', [{ opacity: 0 }, { opacity: 1 }], { ms: 300, at: SHUT + 200, repeat: 10, alternate: true, easing: 'steps(2, jump-none)' })

  // Dark until the curtain is shut again, so the peek doesn't give the name away.
  move('.dr-sign, .dr-glow', [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: SHUT + 200 })

  const birdH = h * (narrow ? 0.42 : 0.56)
  const bird = (css, className) => {
    const img = document.createElement('img')
    img.src = CHICKEN
    img.alt = ''
    return add(img, css, className)
  }
  // Afterwards it stands beside its new job title.
  const smallH = h * (narrow ? 0.27 : 0.4)
  const smallX = w / 2 - Math.min(w * 0.42, h * 0.52)
  bird(`left:${smallX}px;top:${h * 0.91 - smallH}px;height:${smallH}px;transform-origin:50% 100%`, 'dr-understudy')
  const card = box(
    `left:${smallX + smallH * 0.46}px;max-width:${w * 0.5}px;top:${h * (narrow ? 0.72 : 0.68)}px;padding:.5em .8em;background:#fff6dc;color:#4a0b18;border:.14em solid #c9821f;border-radius:.3em;font-weight:900;font-size:${Math.min(h * 0.042, w * 0.046)}px;line-height:1.2;text-align:center;box-shadow:0 .3em 1em #0009;transform:rotate(-2deg)`,
    'dr-card',
  )
  card.textContent = 'UNDERSTUDY: RUBBER CHICKEN'
  bird(`left:${w / 2 - birdH * 0.2}px;top:${h * 0.9 - birdH}px;height:${birdH}px;transform-origin:50% 100%`, 'dr-early')

  // The curtain: two halves that gather towards the sides.
  const half = w / 2 + 6
  ;[-1, 1].forEach((side) => {
    const curtain = box(
      `top:0;bottom:${h * 0.07}px;width:${half}px;${side < 0 ? 'left:0' : 'right:0'};transform-origin:${side < 0 ? 0 : 100}% 0;filter:drop-shadow(0 0 ${h * 0.02}px #000)`,
      side < 0 ? 'dr-left' : 'dr-right',
    )
    const cloth = velvet(Math.max(4, Math.round(half / h * 8)), side * 2)
    // Mirrored, so both halves are lit from the middle.
    cloth.style.cssText = `position:absolute;width:100%;height:100%;${side < 0 ? 'transform:scaleX(-1)' : ''}`
    const fringe = document.createElement('div')
    fringe.style.cssText = `position:absolute;left:0;right:0;bottom:0;height:${h * 0.045}px;background:repeating-linear-gradient(90deg, #7a4310 0 1px, #ffd977 3px, #c9821f 5px, #7a4310 6px);border-top:${h * 0.008}px solid #ffe08a`
    curtain.append(cloth, fringe)
  })
  const gap = Math.min(0.62, (birdH * 0.27) / half)
  const pull = (sign) => [
    { transform: 'scaleX(1)', offset: 0 },
    { transform: 'scaleX(1)', offset: PEEK / 3200, easing: 'cubic-bezier(.3,0,.2,1)' },
    { transform: `scaleX(${1 - gap}) skewX(${sign}deg)`, offset: (PEEK + 260) / 3200 },
    { transform: `scaleX(${1 - gap}) skewX(${sign}deg)`, offset: SHUT / 3200, easing: 'cubic-bezier(.6,0,1,.6)' },
    { transform: 'scaleX(1.01)', offset: (SHUT + 150) / 3200 },
    { transform: 'scaleX(.985)', offset: (SHUT + 260) / 3200 },
    { transform: 'scaleX(1)', offset: (SHUT + 400) / 3200 },
    { transform: 'scaleX(1)', offset: OPEN / 3200, easing: 'cubic-bezier(.3,.1,.2,1)' },
    { transform: `scaleX(.09) skewX(${sign * 2}deg)`, offset: (OPEN + 420) / 3200 },
    { transform: `scaleX(${narrow ? 0.1 : 0.13})` },
  ]
  move('.dr-left', pull(1), { ms: 3200, easing: 'linear' })
  move('.dr-right', pull(-1), { ms: 3200, easing: 'linear' })

  // The valance and the footlights stay put.
  const swags = Math.max(3, Math.round(w / h * 3.2))
  const swag = w / swags
  const drop = h * 0.13
  root.querySelector('svg').remove()
  const trim = Array.from({ length: swags }, (_, i) => {
    const x = i * swag
    const folds = [0.95, 0.72, 0.5, 0.28]
      .map((f, n) => `<path d="M${x - 2} 0V${drop * 0.35 * f}Q${x + swag / 2} ${drop * 1.75 * f} ${x + swag + 2} ${drop * 0.35 * f}V0z" fill="url(#dr-swag${n % 2})"/>`)
      .join('')
    return `${folds}<path d="M${x} ${drop * 0.34}Q${x + swag / 2} ${drop * 1.68} ${x + swag} ${drop * 0.34}" fill="none" stroke="#7a4310" stroke-width="${h * 0.022}"/>
      <path d="M${x} ${drop * 0.34}Q${x + swag / 2} ${drop * 1.68} ${x + swag} ${drop * 0.34}" fill="none" stroke="#ffd977" stroke-width="${h * 0.02}" stroke-dasharray="2.5 2"/>
      <circle cx="${x}" cy="${drop * 0.36}" r="${h * 0.018}" fill="#ffd977"/><path d="M${x} ${drop * 0.4}l${h * 0.018} ${h * 0.07}h${-h * 0.036}z" fill="#c9821f"/>`
  }).join('')
  const lamps = Math.max(5, Math.round(w / h * 6))
  const lights = Array.from({ length: lamps }, (_, i) => {
    const x = ((i + 0.5) * w) / lamps
    const r = h * 0.03
    return `<ellipse cx="${x}" cy="${h * 0.93}" rx="${r * 3.4}" ry="${h * 0.2}" fill="url(#dr-foot)"/><circle cx="${x}" cy="${h * 0.93}" r="${r * 0.8}" fill="#fffbe0"/><path d="M${x - r} ${h * 0.93}h${r * 2}a${r} ${r * 1.15} 0 0 1 ${-r * 2} 0z" fill="url(#dr-brass)"/>`
  }).join('')
  root.insertAdjacentHTML(
    'beforeend',
    `<svg viewBox="0 0 ${w} ${h}"><defs>
      <linearGradient id="dr-swag0" x2="0" y2="1"><stop stop-color="#3a0510"/><stop offset=".6" stop-color="#8d1329"/><stop offset="1" stop-color="#d23350"/></linearGradient>
      <linearGradient id="dr-swag1" x2="0" y2="1"><stop stop-color="#2a030b"/><stop offset=".6" stop-color="#6d0c1e"/><stop offset="1" stop-color="#a81c38"/></linearGradient>
      <linearGradient id="dr-lip" x2="0" y2="1"><stop stop-color="#8a4a1c"/><stop offset=".12" stop-color="#4a200b"/><stop offset="1" stop-color="#140602"/></linearGradient>
      <linearGradient id="dr-brass" x2="0" y2="1"><stop stop-color="#ffe08a"/><stop offset="1" stop-color="#8a4e14"/></linearGradient>
      <radialGradient id="dr-foot"><stop stop-color="#ffdf9a" stop-opacity=".5"/><stop offset="1" stop-color="#ffb050" stop-opacity="0"/></radialGradient></defs>
      ${trim}<rect y="${h * 0.93}" width="${w}" height="${h * 0.07}" fill="url(#dr-lip)"/>${lights}</svg>`,
  )

  // The spotlight is a hole in a sheet of darkness, big enough to wander without showing its edge.
  const beam = Math.min(w * 0.42, h * 0.34)
  box(`left:-100%;top:-100%;width:300%;height:300%;background:radial-gradient(circle, rgba(255,235,190,.05) ${beam * 0.82}px, rgba(8,0,6,.66) ${beam}px)`, 'dr-spot')
  // It finds the chicken, stays for the whole embarrassing moment, then pretends to look elsewhere.
  const aim = (at, x, y) => ({ offset: at / OPEN, transform: `translate(${x * w}px, ${y * h}px)`, easing: 'ease-in-out' })
  move('.dr-spot', [aim(0, -0.34, 0.05), aim(420, 0.27, -0.12), aim(PEEK, 0, 0.07), aim(SHUT + 100, 0, 0.07), aim(1960, -0.24, -0.1), aim(OPEN, 0, 0)], { ms: OPEN, easing: 'linear' })
  move('.dr-spot', [{ opacity: 1 }, { opacity: 0 }], { ms: 200, at: OPEN, fill: 'forwards' })

  move('.dr-early', [{ transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' }], { ms: 130, at: PEEK + 200, repeat: 6, alternate: true })
  move('.dr-early', [{ opacity: 1 }, { opacity: 0 }], { ms: 1, at: SHUT + 200, fill: 'forwards' })
  move('.dr-understudy', [{ opacity: 0, transform: 'translateX(-60vw) rotate(-20deg)' }, { opacity: 1, transform: 'rotate(8deg)', offset: 0.7 }, { opacity: 1, transform: 'rotate(-3deg)' }], { ms: 520, at: OPEN + 560 })
  move('.dr-card', [{ opacity: 0, transform: 'scale(0) rotate(-14deg)' }, { opacity: 1, transform: 'scale(1.1) rotate(1deg)', offset: 0.7 }, { opacity: 1, transform: 'rotate(-2deg)' }], { ms: 320, at: OPEN + 960 })

  playSample(ROLL, { start: ROLL_START })
  later(playSqueak, PEEK + 180)
  later(() => playWhoosh(0.2), SHUT)
  later(() => {
    flash(container, { color: '#ffe9b0', duration: 260 })
    playFanfare()
    confettiBurst({ colors: ['#ffd166', '#fff3c4', '#d23350', '#ffffff'], origin: { y: 0.7 } })
  }, OPEN)
}
