// The clouds part and a miracle descends: a "one hour" ticket from 2019 that is finally DONE.
import { confettiBurst, flash } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playChime, playSample, playThump } from '../sound'

const CHOIR = '/sounds/choir-aah.mp3'

export const duration = 4700
export const assets = [CHOIR]
export const stage = '#6d6fa8'

// The choir opens up to its full chord 2.3 s into the clip.
const [PART, DONE] = [450, 2300]

const mix = (a, b, t) => a + (b - a) * t
const clamp = (n) => Math.max(0, Math.min(1, n))

// Cloudy noise that repeats every 256 pixels, worked out once and looked up from then on.
function noiseTile() {
  const N = 256
  const tile = new Float32Array(N * N)
  for (let cells = 8, weight = 0.5; cells <= 128; cells *= 2, weight /= 2) {
    const grid = Float32Array.from({ length: cells * cells }, () => Math.random() - 0.5)
    const at = (x, y) => grid[(y % cells) * cells + (x % cells)]
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const [gx, gy] = [(x * cells) / N, (y * cells) / N]
        const [ix, iy] = [Math.floor(gx), Math.floor(gy)]
        const sx = (gx - ix) ** 2 * (3 - 2 * (gx - ix))
        const sy = (gy - iy) ** 2 * (3 - 2 * (gy - iy))
        tile[y * N + x] += weight * mix(mix(at(ix, iy), at(ix + 1, iy), sx), mix(at(ix, iy + 1), at(ix + 1, iy + 1), sx), sy)
      }
  }
  return (x, y) => tile[(y & 255) * N + (x & 255)]
}

// A bank of cumulus, painted from the back to the front as overlapping soft balls. Each big one
// carries smaller ones on the side facing the sun, like a real cloud, and noise roughens them all.
// `sun` is the direction the light comes from. Drawn small, because clouds are soft anyway.
function cloudBank(w, h, puffs, noise, sun) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  const ctx = canvas.getContext('2d')
  const light = new Float32Array(w * h)
  const cover = new Float32Array(w * h)
  const ball = (cx, cy, r) => {
    for (let y = Math.max(0, Math.floor(cy - r * 1.2)); y < Math.min(h, cy + r * 1.2); y++)
      for (let x = Math.max(0, Math.floor(cx - r * 1.2)); x < Math.min(w, cx + r * 1.2); x++) {
        const dx = (x - cx) / r + noise(x, y) * 0.6 + noise(x * 4, y * 4) * 0.5
        const dy = (y - cy) / r + noise(x + 90, y + 40) * 0.6 + noise(x * 4 + 50, y * 4) * 0.5
        const depth = 1 - Math.hypot(dx, dy)
        if (depth <= 0) continue
        const at = y * w + x
        const solid = Math.min(1, depth * 1.9) ** 1.6
        // Bright towards the sun, and shaded where the next ball will cover it.
        const shade = clamp(0.62 + (dx * sun[0] + dy * sun[1]) * 0.46 + noise(x * 2, y * 2) * 0.3)
        const total = cover[at] + (1 - cover[at]) * solid
        light[at] += ((shade - light[at]) * solid) / total
        cover[at] = total
      }
  }
  for (const [cx, cy, r] of puffs.sort((a, b) => a[1] - b[1])) {
    ball(cx, cy, r)
    for (let i = 0; i < 5; i++) {
      const angle = Math.atan2(sun[1], sun[0]) + (i - 2) * 0.62 + (Math.random() - 0.5) * 0.4
      ball(cx + Math.cos(angle) * r * 0.62, cy + Math.sin(angle) * r * 0.62, r * (0.32 + Math.random() * 0.22))
    }
  }
  const image = ctx.createImageData(w, h)
  const SHADES = [[104, 108, 182], [190, 172, 214], [255, 220, 172], [255, 254, 246]]
  for (let at = 0; at < w * h; at++) {
    const level = Math.min(light[at], 0.999) * 3
    const [from, to] = [SHADES[Math.floor(level)], SHADES[Math.floor(level) + 1]]
    for (let c = 0; c < 3; c++) image.data[at * 4 + c] = mix(from[c], to[c], level % 1)
    image.data[at * 4 + 3] = cover[at] * 255
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

// Beams of uneven width and strength around the light.
const beams = (count, strength) => {
  const stops = Array.from({ length: count }, (_, i) => {
    const middle = ((i + 0.2 + Math.random() * 0.6) * 360) / count
    const wide = (0.12 + Math.random() * 0.3) * (360 / count)
    return `transparent ${middle - wide}deg, rgba(255,246,205,${strength * (0.35 + Math.random() * 0.65)}) ${middle}deg, transparent ${middle + wide}deg`
  })
  return `conic-gradient(from 0deg at 50% 50%, ${stops.join(',')})`
}

const wing = Array.from({ length: 9 }, (_, i) => {
  const long = 210 - i * 15
  return `<path d="M0 0C${long * 0.3} -26 ${long * 0.8} -28 ${long} 0 ${long * 0.8} 20 ${long * 0.3} 20 0 0z" transform="translate(${i * 3} ${i * 11}) rotate(${-52 + i * 11})" fill="url(#ch-feather)" stroke="#e2b765" stroke-width="2"/>`
})
  .reverse()
  .join('')

export function run(container, { winner } = {}) {
  const name = winner || 'You'
  const { root, move } = scene(container, { duration, background: 'linear-gradient(#2f62c0, #86a4e6 40%, #ffd9b0 75%, #ffc48a)' })
  root.querySelector('svg').remove()
  const [w, h] = [root.clientWidth, root.clientHeight]
  const narrow = w < h
  const add = (el, css, className = '', parent = root) => {
    el.className = className
    el.style.cssText = `position:absolute;${css}`
    parent.appendChild(el)
    return el
  }
  const box = (css, className, parent) => add(document.createElement('div'), css, className, parent)

  // The light everything comes out of.
  const heart = h * (narrow ? 0.36 : 0.33)
  const far = Math.hypot(w, h) * 2
  const around = (size) => `left:${(w - size) / 2}px;top:${heart - size / 2}px;width:${size}px;height:${size}px;`
  box(`${around(far * 0.75)}background:radial-gradient(circle, #fffdf0 0, rgba(255,240,190,.95) 12%, rgba(255,214,140,.5) 30%, transparent 62%)`)
  const fade = 'mask-image:radial-gradient(circle, #000 8%, transparent 62%);-webkit-mask-image:radial-gradient(circle, #000 8%, transparent 62%);'
  box(`${around(far)}background:${beams(26, 0.95)};${fade}`, 'ch-rays-a')
  box(`${around(far)}background:${beams(15, 0.8)};${fade}`, 'ch-rays-b')
  move('.ch-rays-a', [{ transform: 'rotate(0deg)' }, { transform: 'rotate(16deg)' }], { ms: duration, easing: 'linear' })
  move('.ch-rays-b', [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-13deg)' }], { ms: duration, easing: 'linear' })

  const noise = noiseTile()
  const zoom = Math.sqrt(100000 / (w * h))
  const [cw, ch] = [Math.round(w * zoom), Math.round(h * zoom)]
  const size = Math.sqrt(cw * ch)
  const some = (count, place) => Array.from({ length: count }, (_, i) => place(i, Math.random(), Math.random()))
  const bank = (width, height, puffs, sun, css, className) => add(cloudBank(Math.round(width), Math.round(height), puffs, noise, sun), css, className)

  // Behind the ticket: a far bank along the horizon.
  bank(cw, ch * 0.5, some(46, (_, a, b) => [a * cw, ch * (0.24 + b * 0.3), size * (0.045 + b * 0.06)]), [0, -1], 'left:0;top:42%;width:100%;height:50%;opacity:.85', 'ch-far')

  // The ticket itself, 520 units wide.
  const unit = Math.min((w * (narrow ? 0.74 : 0.4)) / 520, (h * 0.4) / 330)
  const holy = box(`left:${w / 2 - 260 * unit}px;top:${heart - 150 * unit}px;width:${520 * unit}px;height:${330 * unit}px`, 'ch-holy')
  box(`inset:${-190 * unit}px;background:radial-gradient(closest-side, #fff 30%, rgba(255,244,200,.8) 55%, transparent)`, 'ch-glow', holy)
  holy.insertAdjacentHTML(
    'beforeend',
    `<svg viewBox="0 0 520 330" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><defs>
      <linearGradient id="ch-feather"><stop stop-color="#ffe9bd"/><stop offset=".5" stop-color="#fffdf6"/><stop offset="1" stop-color="#fff"/></linearGradient>
      <linearGradient id="ch-gold" x2="0" y2="1"><stop stop-color="#fff6c8"/><stop offset=".5" stop-color="#ffc53d"/><stop offset="1" stop-color="#c47a12"/></linearGradient></defs>
      <g transform="translate(496 110)"><g class="ch-wing-r" style="transform-origin:0 0">${wing}</g></g>
      <g transform="translate(24 110) scale(-1 1)"><g class="ch-wing-l" style="transform-origin:0 0">${wing}</g></g>
      <ellipse cx="260" cy="-46" rx="120" ry="25" fill="none" stroke="#fff3b0" stroke-opacity=".6" stroke-width="30"/>
      <ellipse cx="260" cy="-46" rx="120" ry="25" fill="none" stroke="url(#ch-gold)" stroke-width="14"/><ellipse cx="260" cy="-49" rx="120" ry="25" fill="none" stroke="#fffbe0" stroke-width="3"/></svg>`,
  )
  const card = box(
    `inset:0;box-sizing:border-box;padding:${24 * unit}px ${30 * unit}px;border-radius:${18 * unit}px;border:${7 * unit}px solid #e9b23c;background:linear-gradient(#fff, #fff8e6);box-shadow:0 ${14 * unit}px ${50 * unit}px rgba(150,80,20,.45);color:#2b2140;text-align:left;font-weight:700;line-height:1.25`,
    '',
    holy,
  )
  const line = (text, px, css = '') => {
    const el = document.createElement('div')
    el.textContent = text
    el.style.cssText = `font-size:${px * unit}px;white-space:nowrap;${css}`
    card.appendChild(el)
    return el
  }
  line('TICKET-1', 24, 'color:#7a6f92')
  line('“Quick fix, 1 hour”', 45, 'font-weight:900')
  line('Opened: March 2019', 27, 'color:#5b5070')
  line(`Assignee: ${name}`, Math.min(27, fitSize(`Assignee: ${name}`, 27, 520)), 'color:#5b5070')
  const status = line('IN PROGRESS', 34, `position:absolute;left:${30 * unit}px;bottom:${24 * unit}px;padding:.22em .6em;border-radius:.3em;background:#2f6fe0;color:#fff;font-weight:900`)

  // In front: two banks that start shut, and one along the bottom that stays.
  const side = (sign) => {
    const width = cw * 0.8
    const puffs = some(narrow ? 60 : 74, (i, a, b) => {
      const r = size * (0.07 + b * 0.075)
      const x = a ** 0.8 * (width - r * 1.5)
      return [sign < 0 ? x : width - x, ((i % 12) / 11) * ch * 1.05 + (b - 0.5) * size * 0.1, r]
    })
    bank(width, ch, puffs, [sign < 0 ? 0.7 : -0.7, -0.7], `${sign < 0 ? 'left:-12%' : 'right:-12%'};top:0;width:80%;height:100%`, sign < 0 ? 'ch-left' : 'ch-right')
  }
  side(-1)
  side(1)
  const open = narrow ? 88 : 72
  for (const [name_, sign] of [['.ch-left', -1], ['.ch-right', 1]])
    move(name_, [{ transform: 'none' }, { transform: `translateX(${sign * open}%) scale(1.12)`, offset: 0.55, easing: 'linear' }, { transform: `translateX(${sign * (open + 5)}%) scale(1.14)` }], { ms: duration - PART, at: PART, easing: 'cubic-bezier(.5,0,.2,1)' })
  bank(cw * 1.1, ch * 0.42, some(60, (_, a, b) => [a * cw * 1.1, ch * (0.17 + b * 0.27), size * (0.06 + b * 0.075)]), [0, -1], 'left:-5%;bottom:-3%;width:110%;height:42%', 'ch-low')
  move('.ch-low', [{ transform: 'translateX(-2%)' }, { transform: 'translateX(2%)' }], { ms: duration, easing: 'linear' })
  move('.ch-far', [{ transform: 'translateX(2%)' }, { transform: 'translateX(-2%)' }], { ms: duration, easing: 'linear' })

  // Before the light breaks through, it is only a grey morning.
  box('inset:0;background:rgba(38,32,78,.62)', 'ch-gloom')
  move('.ch-gloom', [{ opacity: 1 }, { opacity: 0 }], { ms: 1100, at: PART })

  for (let i = 0; i < 26; i++) {
    const dot = 3 + Math.random() * 6
    box(`left:${Math.random() * w}px;top:${h * (0.3 + Math.random() * 0.6)}px;width:${dot}px;height:${dot}px;border-radius:50%;background:#fffbe0;box-shadow:0 0 ${dot * 2}px ${dot * 0.7}px rgba(255,220,120,.8);opacity:0`, `ch-mote${i}`)
    move(`.ch-mote${i}`, [{ opacity: 0, transform: 'none' }, { opacity: 1, offset: 0.4 }, { opacity: 0, transform: `translateY(${-h * 0.28}px)` }], { ms: 1500 + Math.random() * 900, at: PART + 500 + Math.random() * 1800, easing: 'linear' })
  }

  const words = (text, className, top, px, color) => {
    const el = box(`left:0;right:0;top:${top}px;text-align:center;font-weight:900;line-height:1.05;font-size:${px}px;color:${color};-webkit-text-stroke:${px * 0.13}px #8a3f16;paint-order:stroke fill;text-shadow:0 ${px * 0.06}px ${px * 0.25}px rgba(110,40,10,.7)`, className)
    el.textContent = text
  }
  const big = fitSize('HALLELUJAH', h * 0.17, w * 0.92)
  words('HALLELUJAH', 'ch-shout', h * (narrow ? 0.66 : 0.64), big, '#fff')
  // A tall screen has room to wrap a long name, which keeps it large.
  const longest = narrow ? name.split(/[\s-]/).reduce((a, b) => (b.length > a.length ? b : a)) : name
  words(name.toUpperCase(), 'ch-name', h * (narrow ? 0.66 : 0.64) + big * 1.18, Math.min(fitSize(longest, h * 0.115, w * 0.9), narrow && name.length > longest.length ? h * 0.065 : h), '#ffe27a')

  move('.ch-holy', [{ transform: `translateY(${-heart - 260 * unit}px)` }, { transform: 'translateY(0)' }], { ms: 1350, at: 780, easing: 'cubic-bezier(.2,.6,.25,1)' })
  move('.ch-wing-r, .ch-wing-l', [{ transform: 'rotate(-9deg)' }, { transform: 'rotate(12deg)' }], { ms: 420, at: 700, repeat: 10, alternate: true, easing: 'ease-in-out' })
  move('.ch-glow', [{ opacity: 0.55, transform: 'scale(.9)' }, { opacity: 1, transform: 'scale(1.25)' }], { ms: 400, at: DONE })
  move('.ch-shout', [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }], { ms: 260, at: DONE + 260, easing: 'cubic-bezier(.2,1.3,.4,1)' })
  move('.ch-name', [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { ms: 300, at: DONE + 520 })

  playSample(CHOIR)
  later(() => {
    status.textContent = '✓ DONE'
    status.style.background = '#1f9d55'
    status.style.fontSize = `${46 * unit}px`
    status.className = 'ch-done'
    move('.ch-done', [{ transform: 'scale(2.4) rotate(-14deg)' }, { transform: 'rotate(-3deg)' }], { ms: 200, easing: 'ease-in' })
    flash(container, { color: '#fff4cf', duration: 420 })
    playThump()
    playChime([1046.5, 1318.5, 1568, 2093])
    confettiBurst({ colors: ['#ffffff', '#fff1b8', '#ffd166'], origin: { y: 0.4 }, particleCount: 140 })
  }, DONE)
}
