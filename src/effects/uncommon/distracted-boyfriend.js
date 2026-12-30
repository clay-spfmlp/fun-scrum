// Distracted Boyfriend: the picture everyone knows, labeled one person at a time.
import { later } from '../runtime'
import { scene } from '../scenes'
import { playPop, playSample } from '../sound'

const PICTURE = '/images/meme-love-triangle.webp'
const VOICE = '/sounds/i-caught-you.mp3'

export const duration = 3700
export const assets = [PICTURE, VOICE]
export const stage = '#cfc6bb'

// Him first, then what he is looking at, then who saw it.
const TIMES = [250, 1000, 1850]

// [him, the woman in red, his girlfriend]
const SETS = [
  (name) => [name, 'A brand new framework', 'The current sprint'],
  (name) => ['The whole team', `${name}’s “quick question”`, 'The agenda'],
  (name) => ['Everyone', 'Rewriting it in Rust', `${name}’s PR, day 4`],
  (name) => [name, 'One tiny refactor', 'The actual ticket'],
]

// The middle of each label and the most room it has, in a picture 1600x900: on the shirt, clear of every face.
const SPOTS = [
  { x: 990, y: 470, room: 400 },
  { x: 460, y: 690, room: 420 },
  { x: 1335, y: 690, room: 380 },
]
// On a phone the camera visits each of them, then steps back to these edges of the picture.
const CLOSE = [960, 455, 1335]
const [LEFT, RIGHT] = [215, 1560]

const CSS = `
.dbx-world { position: absolute; left: 0; top: 0; width: 1600px; height: 900px; transform-origin: 0 0; }
.dbx-world img { width: 100%; height: 100%; display: block; }
.dbx-blur { position: absolute; inset: -5%; width: 110%; height: 110%; object-fit: cover; filter: blur(24px) brightness(.6); }
.dbx-spot { position: absolute; translate: -50% -50%; display: grid; place-items: center; }
.dbx-label { color: #fff; font-weight: 900; line-height: 1.04; text-align: center; overflow-wrap: anywhere; -webkit-text-stroke: .17em #111; paint-order: stroke fill; }
`

export function run(container, { winner } = {}) {
  const [width, height] = [window.innerWidth, window.innerHeight]
  const tall = height > width
  const { root, move } = scene(container, { duration, background: stage })
  root.appendChild(document.createElement('style')).textContent = CSS

  const addPicture = (parent, className) => {
    const img = document.createElement('img')
    img.className = className
    img.src = PICTURE
    img.alt = ''
    parent.appendChild(img)
  }
  if (tall) addPicture(root, 'dbx-blur')
  const world = root.appendChild(document.createElement('div'))
  world.className = 'dbx-world'
  addPicture(world, '')

  // Puts a point of the picture in the middle of the screen, without showing past its edges.
  const shot = (scale, x, y = 450) => {
    const clamp = (screen, size, middle) => (size * scale < screen ? (screen - size * scale) / 2 : Math.min(0, Math.max(screen - size * scale, screen / 2 - middle * scale)))
    return { transform: `translate(${clamp(width, 1600, x)}px, ${clamp(height, 900, y)}px) scale(${scale})` }
  }
  if (tall) {
    const near = height / 900
    move('.dbx-world', [shot(near, CLOSE[0]), shot(near, CLOSE[0])], { ms: 1 })
    move('.dbx-world', [shot(near, CLOSE[0]), shot(near, CLOSE[1])], { ms: 260, at: TIMES[1] - 260, easing: 'ease-in-out', fill: 'forwards' })
    move('.dbx-world', [shot(near, CLOSE[1]), shot(near, CLOSE[2])], { ms: 300, at: TIMES[2] - 300, easing: 'ease-in-out', fill: 'forwards' })
    move('.dbx-world', [shot(near, CLOSE[2]), shot(width / (RIGHT - LEFT), (LEFT + RIGHT) / 2)], { ms: 350, at: TIMES[2] + 850, easing: 'ease-in-out', fill: 'forwards' })
  } else {
    // A slow push in, then a quick one toward the look on her face.
    const whole = Math.max(width / 1600, height / 900)
    move('.dbx-world', [shot(whole, 800), shot(whole * 1.04, 800)], { ms: TIMES[2] })
    move('.dbx-world', [shot(whole * 1.04, 800), shot(whole * 1.1, 890, 430)], { ms: 220, at: TIMES[2], fill: 'forwards' })
  }

  SETS[Math.floor(Math.random() * SETS.length)](winner || 'You').forEach((text, i) => {
    const { x, y, room } = SPOTS[i]
    const spot = world.appendChild(document.createElement('div'))
    spot.className = 'dbx-spot'
    spot.style.cssText = `left:${x}px;top:${y}px;width:${room}px`
    const label = spot.appendChild(document.createElement('div'))
    label.className = `dbx-label dbx-label${i}`
    label.textContent = text
    // The longest word has to fit on a line of its own, and all of it on the shirt.
    const longest = Math.max(...text.split(' ').map((word) => word.length))
    label.style.fontSize = `${Math.min(80, room / (longest * 0.62), Math.sqrt((room * 250) / text.length))}px`
    move(`.dbx-label${i}`, [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'none' }], { ms: 170, at: TIMES[i] })
    if (i < 2) later(playPop, TIMES[i])
  })
  later(() => playSample(VOICE), TIMES[2])
}
