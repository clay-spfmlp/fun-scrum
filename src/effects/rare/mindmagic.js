// Mind Magic: two chat messages from the winner are bent, letter by letter, to his will.
import { flash } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playPop, playSample, playWhoosh } from '../sound'

const CLIP = '/images/shadows.webp'
const VOICE = '/sounds/matt-berry-mind-magic.mp3'

export const duration = 4700
export const assets = [CLIP, VOICE]
export const stage = '#0b0612'

// His hand goes up at 0.45s in the clip, and his fist closes at 4s.
const SPELL = 500
const FIST = 3950
const MESSAGES = [
  { at: 80, bend: 1450, before: 'Can I go last today?', after: 'I would LOVE to go first.' },
  { at: 330, bend: 2350, before: 'My update is 25 minutes.', after: 'It will take two minutes.' },
]
const TITLE = 3050
const LETTER_MS = 16

const CSS = `
.mmx { color: #fff; --mmx-x: 68%; --mmx-y: 34%; }
.mmx-tall { --mmx-x: 50%; --mmx-y: 50%; }
.mmx-halo { position: absolute; left: var(--mmx-x); top: var(--mmx-y); width: 150vmax; height: 150vmax; translate: -50% -50%;
  mask-image: radial-gradient(closest-side, #000 25%, #0009 45%, transparent 82%); }
.mmx-spiral { position: absolute; inset: 0; }
.wheel-fx-scene .mmx-spiral svg { inset: 0; }
.mmx-wave { position: absolute; width: 30vmin; height: 30vmin; margin: -15vmin; border-radius: 50%; border: 1.1vmin solid #ffd6ff; box-shadow: 0 0 4vmin #ff5cf4, inset 0 0 4vmin #ff5cf4; opacity: 0; }
.mmx-man { position: absolute; bottom: 0; filter: brightness(1.3) drop-shadow(0 0 10px #ff9df6) drop-shadow(0 0 26px #b13cff); }
.mmx-dark { position: absolute; inset: 0; background: radial-gradient(circle at var(--mmx-x) var(--mmx-y), transparent 45%, #05020ad0); }
.mmx-chat { position: absolute; left: 4%; top: 12%; width: 46%; text-align: left; }
.mmx-tall .mmx-chat { left: 5%; top: 3%; width: 90%; }
.mmx-name { margin: 0 0 .3em .3em; line-height: 1.2; font-weight: 800; color: #ffd166; text-shadow: 0 0 .3em #000; overflow-wrap: anywhere; }
.mmx-bubble { width: fit-content; margin-bottom: .45em; padding: .4em .75em; border-radius: .25em 1em 1em 1em; background: #f3eefb; color: #24163a; font-weight: 800; line-height: 1.2; transform-origin: 0 50%; box-shadow: 0 .2em .8em #0009; white-space: pre; }
.mmx-bent { background: linear-gradient(100deg, #7b2ff7, #e0359b); color: #fff; box-shadow: 0 0 1.2em #e05cff; }
.mmx-bubble span { display: inline-block; white-space: pre; }
.mmx-title { position: absolute; left: 11%; width: 40%; bottom: 7%; text-align: center; font: 900 min(9vw, 16vh)/.95 Georgia, 'Times New Roman', serif; color: #ffe9b8;
  text-shadow: 0 .04em 0 #6b1d8f, 0 0 .35em #ff4fd8, 0 0 .1em #3a0a55; }
.mmx-tall .mmx-title { left: 0; width: 100%; bottom: 5%; font-size: 17vw; }
`

// Two arms of a spiral that widen as they leave the middle.
function spiral() {
  const TURNS = 5
  const at = (t, offset) => {
    const angle = t * TURNS * Math.PI * 2 + offset
    const r = 500 * t ** 1.35
    return `${(500 + Math.cos(angle) * r).toFixed(1)} ${(500 + Math.sin(angle) * r).toFixed(1)}`
  }
  const steps = Array.from({ length: 241 }, (_, i) => i / 240)
  const arm = (offset) => `<path d="M${steps.map((t) => at(t, offset)).join('L')}L${steps.toReversed().map((t) => at(t, offset + Math.PI / 2)).join('L')}Z"/>`
  return `<svg viewBox="0 0 1000 1000" fill="#e63ddb">${arm(0)}${arm(Math.PI)}</svg>`
}

const candle = (x, y, h) => `
  <g transform="translate(${x} ${y})">
    <circle cy="${-h - 26}" r="150" fill="url(#mmx-glow)"/>
    <path d="M-15 0V${-h}q15 9 30 0V0Z" fill="#e9dcc0"/><path d="M-15 ${-h}q15 9 30 0v14q-5 22-9 0-4 8-8 2-6 34-13 0Z" fill="#fff6df"/>
    <g class="mmx-flame" style="transform-box:fill-box;transform-origin:50% 100%"><path d="M0 ${-h + 2}c-22-20-9-40 0-64 9 24 22 44 0 64Z" fill="#ff9d2e"/><path d="M0 ${-h}c-10-12-5-22 0-34 5 12 10 22 0 34Z" fill="#fff3b8"/></g>
  </g>`

// Three arms, each a curve from the stem to a small dish.
const candelabra = (x, y) => `
  <g transform="translate(${x} ${y})">
    <path d="M0 330V20M-120 0q0 90 120 100M120 0q0 90-120 100M-70 340q70-50 140 0" fill="none" stroke="#b58a3c" stroke-width="15" stroke-linecap="round"/>
    <path d="M-150-4h60l-12 18h-36ZM90-4h60l-12 18h-36ZM-32 6h64l-14 20h-36Z" fill="#dcb562"/><circle cy="100" r="20" fill="#dcb562"/><circle cy="200" r="14" fill="#dcb562"/>
    ${candle(-120, -4, 70)}${candle(120, -4, 70)}${candle(0, 6, 110)}
  </g>`

// A pointed window with a moonlit sky behind its bars.
const gothicWindow = (x) => `
  <g transform="translate(${x} 0)">
    <path d="M-135 640V300Q-130 130 0 40 130 130 135 300V640Z" fill="#1d1230"/>
    <path d="M-110 620V304Q-106 150 0 72 106 150 110 304V620Z" fill="url(#mmx-sky)"/>
    <path d="M0 72V620M-110 330H110M-110 475H110M-110 330Q-100 215-55 200 0 230 0 330 0 230 55 200 100 215 110 330" fill="none" stroke="#1d1230" stroke-width="13"/>
  </g>`

const ROOM = `
  <defs>
    <radialGradient id="mmx-glow"><stop stop-color="#ffc766" stop-opacity=".75"/><stop offset="1" stop-color="#ff9d2e" stop-opacity="0"/></radialGradient>
    <linearGradient id="mmx-sky" x2="0" y2="1"><stop stop-color="#27356e"/><stop offset="1" stop-color="#6d6bb0"/></linearGradient>
    <linearGradient id="mmx-wall" x2="0" y2="1"><stop stop-color="#1b0f2c"/><stop offset="1" stop-color="#3b1d3f"/></linearGradient>
    <pattern id="mmx-damask" width="120" height="160" patternUnits="userSpaceOnUse"><path d="M60 14q34 34 0 62-34-28 0-62ZM60 82q22 18 0 46-22-28 0-46ZM0 94q34 34 0 62-34-28 0-62ZM120 94q34 34 0 62-34-28 0-62Z" fill="#57295a" opacity=".45"/></pattern>
  </defs>
  <path d="M-400 0H2000V900H-400Z" fill="url(#mmx-wall)"/><path d="M-400 0H2000V900H-400Z" fill="url(#mmx-damask)"/>
  ${gothicWindow(230)}${gothicWindow(640)}${gothicWindow(1420)}`

const FRONT = `
  <path d="M-400 800H2000V900H-400Z" fill="#160a1c"/><path d="M-400 800H2000" stroke="#6d3b52" stroke-width="7"/>
  ${candelabra(90, 560)}${candelabra(1490, 560)}`

const add = (parent, className) => {
  const el = document.createElement('div')
  el.className = className
  parent.appendChild(el)
  return el
}

// Swaps the text one letter at a time, each new letter swinging into place.
function bend(bubble, text) {
  bubble.classList.add('mmx-bent')
  const old = [...bubble.textContent]
  const letters = [...text]
  for (let n = 0; n <= Math.max(old.length, letters.length); n++)
    later(() => {
      bubble.textContent = letters.slice(0, n).join('') + old.slice(n).join('')
    }, n * LETTER_MS)
}

export function run(container, { winner } = {}) {
  const name = winner || 'You'
  const [width, height] = [window.innerWidth, window.innerHeight]
  const tall = height > width
  const reduced = prefersReducedMotion()
  const { root, move } = scene(container, { duration, background: stage, svg: ROOM, className: `mmx ${tall ? 'mmx-tall' : ''}` })
  root.querySelector('svg').setAttribute('preserveAspectRatio', 'xMidYMax slice')
  root.appendChild(document.createElement('style')).textContent = CSS

  add(add(root, 'mmx-halo'), 'mmx-spiral').innerHTML = spiral()
  move('.mmx-halo', [{ opacity: 0, scale: 0.3 }, { opacity: 0.95, scale: 1 }], { ms: 700, at: SPELL - 150 })
  if (!reduced) move('.mmx-spiral', [{ transform: 'rotate(0)' }, { transform: 'rotate(-300deg)' }], { ms: duration, easing: 'linear' })
  add(root, 'mmx-dark')
  root.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">${FRONT}</svg>`)
  move('.mmx-flame', [{ transform: 'scale(1) skewX(-4deg)' }, { transform: 'scale(.92, 1.12) skewX(5deg)' }], { ms: 260, repeat: 18, alternate: true })

  // The clip is square with him in the right half of it, and it ends at his knees.
  const size = tall ? Math.min(height * 0.74, width * 1.5) : height * 1.12
  const middle = width * (tall ? 0.5 : 0.68)
  const man = document.createElement('img')
  man.src = CLIP
  man.alt = ''
  man.className = 'mmx-man'
  man.style.cssText = `width:${size}px;height:${size}px;left:${middle - size * 0.59}px`
  root.appendChild(man)

  const chat = add(root, 'mmx-chat')
  const chatWidth = width * (tall ? 0.9 : 0.46)
  const textSize = fitSize(MESSAGES[0].after, height * 0.07, chatWidth * 1.06)
  const label = add(chat, 'mmx-name')
  label.textContent = name
  label.style.fontSize = `${fitSize(name, textSize * 1.25, chatWidth)}px`
  MESSAGES.forEach(({ at, bend: bendAt, before, after }, i) => {
    const bubble = add(chat, `mmx-bubble mmx-bubble${i}`)
    bubble.style.fontSize = `${textSize}px`
    bubble.textContent = before
    move(`.mmx-bubble${i}`, [{ opacity: 0, transform: 'translateY(.5em)' }, { opacity: 1, transform: 'none' }], { ms: 160, at })
    later(playPop, at)
    later(() => {
      bend(bubble, after)
      playWhoosh(0.35)
      if (reduced) return
      bubble.animate(
        [{ transform: 'none' }, { transform: 'skewX(-16deg) scale(1.1, .86)' }, { transform: 'skewX(13deg) scale(.95, 1.14)' }, { transform: 'skewX(-6deg) scale(1.03)' }, { transform: 'none' }],
        { duration: 520, easing: 'ease-in-out' },
      )
    }, bendAt)
  })
  later(() => playSample(VOICE), SPELL)

  // Rings leave his raised hand for the chat, and reach each message as it bends.
  const hand = { x: middle - size * 0.13, y: height - size * 0.79 }
  const goal = tall ? { x: width * 0.4, y: height * 0.12 } : { x: width * 0.24, y: height * 0.28 }
  if (!reduced)
    MESSAGES.forEach(({ bend: bendAt }) =>
      [0, 130, 260].forEach((gap) => {
        const wave = add(root, 'mmx-wave')
        wave.style.cssText = `left:${hand.x}px;top:${hand.y}px`
        wave.animate(
          [{ opacity: 0, transform: 'scale(.15)' }, { opacity: 0.9, offset: 0.2 }, { opacity: 0, transform: `translate(${goal.x - hand.x}px, ${goal.y - hand.y}px) scale(2.2)` }],
          { duration: 620, delay: bendAt - 420 + gap, easing: 'ease-in' },
        )
      }),
    )

  const title = add(root, 'mmx-title')
  title.textContent = 'MIND MAGIC'
  move('.mmx-title', [{ opacity: 0, transform: 'scale(1.6)', filter: 'blur(12px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { ms: 320, at: TITLE })
  move('.mmx-title', [{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], { ms: 360, at: FIST, fill: 'none' })
  later(() => flash(container, { color: '#ff7bf0', duration: 300 }), FIST)
}
