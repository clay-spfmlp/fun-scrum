import confetti from 'canvas-confetti'
import { spawn, later, prefersReducedMotion, flashAllowed } from './runtime'
import './effects.css'

// Sizes in the registry are for a laptop window. This grows them on a projector or a big
// monitor, where a 240px gif was a postage stamp, and shrinks them on a phone.
function stageScale() {
  return Math.max(0.6, Math.min(2.4, Math.min(window.innerWidth / 1100, window.innerHeight / 640)))
}

const EMOJIS = ['🎉', '✨', '🎊', '🥳', '⭐', '🔥', '💥', '🌈', '🎈', '👏']
const CODE_SYMBOLS = ['{ }', '</>', ';', '=>', '&&', '||', '0x1A', 'null', '#TODO', '404', 'git push', 'catch{}']
export function confettiBurst({ colors, particleCount = 220, spread = 130, origin = { y: 0.5 }, angle = 90 } = {}) {
  confetti({ particleCount, spread, origin, angle, colors, startVelocity: 55, ticks: 240, scalar: 1.2 })
}

export function fireworksBurst({ colors } = {}) {
  const origins = [
    { x: 0.2, y: 0.4 },
    { x: 0.8, y: 0.4 },
    { x: 0.5, y: 0.25 },
    { x: 0.5, y: 0.5 },
  ]
  origins.forEach((origin, i) => {
    later(
      () => confetti({ particleCount: 130, spread: 130, startVelocity: 45, origin, colors, scalar: 1.15 }),
      i * 200,
    )
  })
}

// Skipped entirely under prefers-reduced-motion: a shaking viewport is a
// vestibular trigger, and the celebration still reads fine without it.
export function screenShake(container, { duration = 500 } = {}) {
  if (prefersReducedMotion()) return
  container.classList.add('wheel-fx-shake')
  later(() => container.classList.remove('wheel-fx-shake'), duration)
}

// Full-screen flashes are the one effect here that can cause actual harm, so this
// is gated twice: skipped under reduced-motion, and rate-limited to the WCAG 2.3.1
// ceiling of three flashes per second (see flashAllowed in runtime.js).
export function flash(container, { color = '#ffffff', duration = 400 } = {}) {
  if (prefersReducedMotion() || !flashAllowed()) return
  const el = document.createElement('div')
  el.className = 'wheel-fx-flash'
  el.style.background = color
  el.style.animationDuration = `${duration}ms`
  spawn(container, el, duration)
}

export function ringPulse(container, { color = '#ff5e5e', rings = 3 } = {}) {
  for (let i = 0; i < rings; i++) {
    const el = document.createElement('div')
    el.className = 'wheel-fx-ring'
    el.style.borderColor = color
    el.style.animationDelay = `${i * 0.18}s`
    spawn(container, el, 1600)
  }
}

export function sweep(container, { color = '#7cf' } = {}) {
  const el = document.createElement('div')
  el.className = 'wheel-fx-sweep'
  el.style.background = `linear-gradient(100deg, transparent, ${color}, transparent)`
  spawn(container, el, 900)
}

export function textPop(container, { text = 'TA-DA!', color = '#ffd166', duration = 2000, maxFontSize = 96, top, left } = {}) {
  const el = document.createElement('div')
  el.className = 'wheel-fx-pop'
  el.textContent = text
  el.style.color = color
  // With a picture on screen the text is its caption, so it goes underneath rather than
  // across the face everyone is meant to be looking at.
  const captioning = container.querySelector('.wheel-fx-image-pop')
  if (left) {
    // Placed off to one side, so it only gets the room there.
    el.style.left = left
    el.style.width = '34vw'
  }
  el.style.top = top ?? (captioning ? '85%' : '40%')
  const size = Math.round((captioning && !top ? Math.min(72, maxFontSize) : maxFontSize) * Math.min(1.6, stageScale()))
  el.style.fontSize = `${size}px`
  el.style.animationDuration = `${duration}ms`

  spawn(container, el, duration)

  // The box used to cap at 640px while the font reached 96px, so anything past roughly a
  // dozen characters wrapped mid-phrase — "CHAMPIONSHIP PARADE" needs about 1250px at that
  // size. The text now never wraps, and the font shrinks to whatever fits. Measured from
  // the laid-out element rather than estimated from character count, so emoji (which are
  // much wider than a letter) and the actual font metrics are both accounted for.
  if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth) {
    const fitted = Math.floor(size * (el.clientWidth / el.scrollWidth))
    el.style.fontSize = `${Math.max(20, fitted)}px`
  }
}

// Stars streaking outward from centre — warp speed. Under reduced motion they appear
// scattered and fade instead of rushing the viewer, which is the vestibular part.
export function starfield(container, { count = 70, duration = 1400, color = '#ffffff' } = {}) {
  const reduced = prefersReducedMotion()

  for (let i = 0; i < count; i++) {
    const el = document.createElement('div')
    el.className = 'wheel-fx-star'
    const angle = Math.random() * Math.PI * 2
    const distance = 240 + Math.random() * 620
    const tx = Math.cos(angle) * distance
    const ty = Math.sin(angle) * distance

    el.style.background = color
    el.style.animationDelay = `${Math.random() * 300}ms`

    if (reduced) {
      el.classList.add('wheel-fx-star-still')
      el.style.transform = `translate(${tx}px, ${ty}px)`
      el.style.animationDuration = `${duration}ms`
    } else {
      el.style.setProperty('--tx', `${tx}px`)
      el.style.setProperty('--ty', `${ty}px`)
      el.style.setProperty('--angle', `${(angle * 180) / Math.PI}deg`)
      el.style.animationDuration = `${duration * (0.6 + Math.random() * 0.6)}ms`
    }

    spawn(container, el, duration * 1.2 + 400)
  }
}

// Darkens the edges of the room so everything recedes except the winner — the Legendary
// tier's "this one matters" beat. Sits at z-index 42, just under .winner-card at 43, so
// the name stays bright while the rest dims.
//
// `solid` fills the whole screen instead of fanning out from a clear centre. Needed when
// the point is that the lights actually went out, rather than that attention narrowed —
// a radial vignette leaves the middle untouched, which reads as nothing on a light stage.
//
// Deliberately not gated on reduced motion: it's an opacity fade rather than movement,
// and it's what keeps a five-second Legendary legible.
export function vignette(container, { duration = 2600, opacity = 0.82, solid = false } = {}) {
  const el = document.createElement('div')
  el.className = solid ? 'wheel-fx-vignette wheel-fx-vignette-solid' : 'wheel-fx-vignette'
  el.style.setProperty('--vignette-opacity', String(opacity))
  el.style.animationDuration = `${duration}ms`
  spawn(container, el, duration)
}

// A scrolling banner across the screen — stadium boards, end credits, arcade attract mode.
export function marquee(
  container,
  { text = '', color = '#ffd166', background = 'rgba(0, 0, 0, 0.55)', duration = 2600, top = '30%', repeatCount = 3 } = {},
) {
  const el = document.createElement('div')
  el.className = 'wheel-fx-marquee'
  el.style.top = top
  el.style.background = background

  const strip = document.createElement('div')
  strip.className = 'wheel-fx-marquee-strip'
  strip.style.color = color
  strip.textContent = Array.from({ length: repeatCount }, () => text).join('   •   ')
  strip.style.animationDuration = `${duration}ms`
  el.appendChild(strip)

  if (prefersReducedMotion()) {
    strip.style.animation = 'none'
    strip.textContent = text
    strip.classList.add('wheel-fx-marquee-static')
  }

  spawn(container, el, duration + 200)
}

// Something flying across the screen with a wake behind it — Nyan Cat's rainbow. The tail
// is a gradient stretched out behind the flyer inside the same moving wrapper, rather than
// spawned particles, so it stays glued to it without having to read animated positions.
export function trail(
  container,
  {
    emoji = '🚀',
    src,
    size = 64,
    duration = 2000,
    top = '40%',
    // Height of the wake as a share of the flyer's size.
    tailWidth = 0.8,
    colors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'],
  } = {},
) {
  const wrap = document.createElement('div')
  wrap.className = 'wheel-fx-trail'
  wrap.style.top = top
  wrap.style.animationDuration = `${duration}ms`
  const flyerSize = size * stageScale()

  const tail = document.createElement('div')
  tail.className = 'wheel-fx-trail-tail'
  tail.style.height = `${flyerSize * tailWidth}px`
  tail.style.background = `linear-gradient(90deg, transparent, ${colors.join(', ')})`

  const flyer = src ? document.createElement('img') : document.createElement('span')
  flyer.className = 'wheel-fx-trail-flyer'
  if (src) {
    flyer.src = src
    flyer.alt = ''
    flyer.style.width = `${flyerSize}px`
  } else {
    flyer.textContent = emoji
    flyer.style.fontSize = `${flyerSize}px`
  }

  wrap.append(tail, flyer)

  if (prefersReducedMotion()) {
    wrap.style.animation = 'none'
    wrap.classList.add('wheel-fx-trail-static')
  }

  spawn(container, wrap, duration + 200)
}

// Audio bars pumping along the bottom of the screen. The pulse is an infinite CSS
// animation rather than repeat(), so it needs no manual cancel — spawn's lifespan ends it.
export function equalizer(
  container,
  { bars = 22, duration = 2400, colors = ['#f72585', '#7209b7', '#4361ee', '#4cc9f0'], height = 220 } = {},
) {
  const reduced = prefersReducedMotion()
  const el = document.createElement('div')
  el.className = 'wheel-fx-eq'
  el.style.height = `${height}px`

  for (let i = 0; i < bars; i++) {
    const bar = document.createElement('div')
    bar.className = 'wheel-fx-eq-bar'
    bar.style.background = colors[i % colors.length]

    if (reduced) {
      // Frozen mid-song rather than pumping: still reads as an equalizer.
      bar.style.animation = 'none'
      bar.style.transform = `scaleY(${0.25 + Math.random() * 0.7})`
    } else {
      bar.style.animationDuration = `${260 + Math.random() * 340}ms`
      bar.style.animationDelay = `${Math.random() * 200}ms`
    }

    el.appendChild(bar)
  }

  spawn(container, el, duration)
}

// Coloured beams fanning from the top corners and sweeping across the room. Under reduced
// motion they hold still.
export function lasers(container, { colors = ['#39ff14', '#00f5d4'], beams = 8, duration = 1600, front = false } = {}) {
  const root = document.createElement('div')
  root.className = 'wheel-fx-lasers'
  // A full-screen scene would otherwise cover them.
  if (front) root.style.zIndex = 43
  root.style.animationDuration = `${duration}ms`
  const still = prefersReducedMotion()

  for (let i = 0; i < beams; i++) {
    const left = i % 2 === 0
    const beam = document.createElement('div')
    beam.className = 'wheel-fx-laser'
    beam.style[left ? 'left' : 'right'] = '0'
    beam.style.color = colors[i % colors.length]
    const from = 12 + (Math.floor(i / 2) * 70) / Math.max(1, beams / 2)
    beam.style.setProperty('--from', `${left ? -from : from}deg`)
    beam.style.setProperty('--to', `${left ? -(82 - from * 0.8) : 82 - from * 0.8}deg`)
    beam.style.animationDuration = `${700 + i * 60}ms`
    if (still) beam.style.animation = 'none'
    root.appendChild(beam)
  }
  spawn(container, root, duration)
}

// The console-style banner that slides up when you unlock something.
export function toast(container, { icon = '🏆', title = '', text = '', duration = 2000 } = {}) {
  const el = document.createElement('div')
  el.className = 'wheel-fx-toast'
  el.style.animationDuration = `${duration}ms`
  const badge = document.createElement('span')
  badge.className = 'wheel-fx-toast-icon'
  badge.textContent = icon
  const words = document.createElement('span')
  const heading = document.createElement('strong')
  heading.textContent = title
  const body = document.createElement('span')
  body.textContent = text
  words.append(heading, body)
  el.append(badge, words)
  spawn(container, el, duration)
}

// Pixel-art row data for pixelSprite. Characters index into each sprite's own palette.
const SPRITES = {
  invader: {
    colors: { g: '#39ff14' },
    rows: [
      '  g     g  ',
      '   g   g   ',
      '  ggggggg  ',
      ' gg ggg gg ',
      'ggggggggggg',
      'g ggggggg g',
      'g g     g g',
      '   gg gg   ',
    ],
  },
  heart: {
    colors: { r: '#ff2d55' },
    rows: [
      ' rr   rr ',
      'rrrrrrrrr',
      'rrrrrrrrr',
      'rrrrrrrrr',
      ' rrrrrrr ',
      '  rrrrr  ',
      '   rrr   ',
      '    r    ',
    ],
  },
  mushroom: {
    colors: { g: '#3ec300', w: '#fff6e0' },
    rows: [
      '  ggggg  ',
      ' ggwwwgg ',
      'gwwgggwwg',
      'gwgggggwg',
      'ggggggggg',
      '  wwwww  ',
      ' wwgwgww ',
      ' wwwwwww ',
      '  wwwww  ',
    ],
  },
}

export { EMOJIS, CODE_SYMBOLS, SPRITES }
