// This Is Fine: every status is green, the room is on fire, and the winner signs off on it.
import { later } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playPop, playSample } from '../sound'

// this-is-fine-fire.gif enlarged and cut in two: the room, which loops, and the close-up, which
// plays once and is cropped above its burned-in caption. Apart, the close-up can start exactly when the line needs it to.
const ROOM = '/images/fine-wide.webp'
const CLOSE = '/images/fine-close.webp'
const SOUND = '/sounds/fine.mp3'

export const duration = 4600
export const assets = [ROOM, CLOSE, SOUND]
// Smoke above and fire below, for wherever the picture doesn't reach.
export const stage = 'linear-gradient(#5d5346 50%, #c08a06 50%)'

// The voice comes 1.47s before the end of the sound, and his mouth opens 0.4s into the close-up.
const LINE = 2450
const CUT = LINE - 400
const FROM_END = (LINE + 1470) / 1000

const STATUS = [
  [200, 'Build: failing (as usual)'],
  [720, 'Prod: warm'],
  [1240, 'Sprint: on track'],
  [3350, 'Smoke alarm: muted'],
]

const CSS = `
.finex { color: #fff; }
.finex-shot { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; object-position: 45% 0; }
.finex-close { top: -14%; }
/* A wide screen shows the whole picture, melting into a blurred copy of itself. */
.finex-wide .finex-shot { left: 50%; top: 0; width: auto; max-width: none; translate: -50% 0; mask-image: linear-gradient(90deg, #0000, #000 7% 93%, #0000); }
.finex-wide .finex-far { top: -5%; width: 110%; height: 110%; mask-image: none; filter: blur(26px); }
.finex-tall .finex-shot { top: 28%; height: 54%; object-position: 28% 0; }
.wheel-fx-scene .finex-fire { inset: auto 0 0; height: 100%; }
.finex-tongue { transform-box: fill-box; transform-origin: 50% 100%; }
.finex-list { position: absolute; right: 2.5%; top: 4%; width: 35%; display: grid; gap: .5em; font-size: min(2.05vw, 3.6vh); }
.finex-tall .finex-list { left: 5%; right: 5%; top: 2.5%; width: auto; font-size: 4.7vw; }
.finex-card { display: flex; align-items: center; gap: .6em; padding: .5em .7em; border-radius: .6em; background: #fffdf5; color: #23301f; font-weight: 700; text-align: left; box-shadow: 0 .15em .7em #0007; }
.finex-card::before { content: '\\2713'; flex: none; width: 1.5em; height: 1.5em; border-radius: 50%; background: #2fa84f; color: #fff; line-height: 1.5; text-align: center; font-weight: 900; }
.finex-words { position: absolute; left: 3%; right: 3%; bottom: 2.5%; text-align: center; font-weight: 900; line-height: 1; white-space: nowrap; }
.finex-line { font-size: min(12vw, 14vh); -webkit-text-stroke: .14em #2b1a05; paint-order: stroke fill; }
.finex-line span { display: inline-block; }
.finex-by { width: fit-content; margin: .35em auto 0; padding: .2em .6em; border-radius: .3em; background: #2b1a05; color: #ffd84a; }
`

const add = (parent, className, text = '') => {
  const el = document.createElement('div')
  el.className = className
  el.textContent = text
  parent.appendChild(el)
  return el
}

function addShot(root, src, className = '') {
  const img = document.createElement('img')
  img.className = `finex-shot ${className}`
  img.src = src
  img.alt = ''
  root.appendChild(img)
}

// Flames in the cartoon's own style, tallest at the sides so they close in on him.
function fire(width, step, low, high) {
  const tongue = (x, w, y, lean) => {
    const h = 960 - y
    return `M${x - w} 960C${x - w * 1.25} ${y + h * 0.55} ${x - w * 0.1} ${y + h * 0.5} ${x + lean} ${y}C${x + lean + w * 0.1} ${y + h * 0.3} ${x + w * 1.25} ${y + h * 0.5} ${x + w} 960Z`
  }
  return Array.from({ length: Math.ceil(width / step) + 1 }, (_, i) => {
    const x = i * step
    const edge = Math.min(1, Math.abs(x / width - 0.5) * 2)
    const top = 900 - (low + (high - low) * edge ** 3) * (i % 2 ? 1 : 0.7)
    const lean = ((i % 3) - 1) * step * 0.35
    return `<g class="finex-tongue finex-tongue${i % 3}"><path d="${tongue(x, step * 0.8, top, lean)}" fill="#c08a06" stroke="#4a3206" stroke-width="5"/><path d="${tongue(x, step * 0.5, top + (960 - top) * 0.3, lean * 0.7)}" fill="#fbdc3f"/></g>`
  }).join('')
}

export function run(container, { winner } = {}) {
  const [width, height] = [window.innerWidth, window.innerHeight]
  const tall = height > width
  const { root, move } = scene(container, { duration, background: stage, className: `finex ${tall ? 'finex-tall' : 'finex-wide'}` })
  root.appendChild(document.createElement('style')).textContent = CSS

  const shots = add(root, 'finex-shots')
  if (!tall) addShot(shots, ROOM, 'finex-far')
  addShot(shots, ROOM)
  later(() => {
    shots.replaceChildren()
    if (!tall) addShot(shots, CLOSE, 'finex-far')
    addShot(shots, CLOSE, 'finex-close')
  }, CUT)

  // As wide as the screen is at this height, so a phone gets whole flames too.
  const view = (900 * width) / height
  root.insertAdjacentHTML(
    'beforeend',
    `<svg class="finex-fire" viewBox="0 0 ${view} 900"><g class="finex-back">${fire(view, 130, 190, Math.min(500, view * 0.7))}</g><g class="finex-front">${fire(view, 95, tall ? 290 : 150, 330)}</g></svg>`,
  )
  move('.finex-back', [{ transform: 'translateY(560px)' }, { transform: 'translateY(90px)', offset: 0.5 }, { transform: 'none' }], { ms: duration - 600, easing: 'linear' })
  // On a phone the picture stops short of the bottom, so there the front row starts lit.
  move('.finex-front', [{ transform: `translateY(${tall ? 0 : 360}px)` }, { transform: 'translateY(0)', offset: 0.55 }, { transform: 'none' }], { ms: duration - 600, easing: 'linear' })
  for (const i of [0, 1, 2])
    move(`.finex-tongue${i}`, [{ transform: 'scaleY(1) skewX(-3deg)' }, { transform: 'scaleY(1.13) skewX(4deg)' }], { ms: 210 + i * 45, repeat: 22, alternate: true, easing: 'ease-in-out' })

  const list = add(root, 'finex-list')
  STATUS.forEach(([at, text], i) => {
    add(list, `finex-card finex-card${i}`, text)
    move(`.finex-card${i}`, [{ opacity: 0, transform: 'translateX(40%)' }, { opacity: 1, transform: 'none' }], { ms: 240, at, easing: 'cubic-bezier(.2,1.4,.5,1)' })
    later(playPop, at)
  })

  playSample(SOUND, { fromEnd: FROM_END })

  const words = add(root, 'finex-words')
  const line = add(words, 'finex-line')
  // "Fine" waits for the voice, which leaves a small gap before it.
  for (const [i, [text, at]] of [['THIS IS', LINE], ['FINE.', LINE + 330]].entries()) {
    const word = document.createElement('span')
    word.className = `finex-word${i}`
    word.textContent = text
    line.append(word, i ? '' : ' ')
    move(`.finex-word${i}`, [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }], { ms: 150, at })
  }
  const by = add(words, 'finex-by', `– ${winner || 'You'}, just now`)
  by.style.fontSize = `${fitSize(by.textContent, height * 0.05, width * 0.9)}px`
  move('.finex-by', [{ opacity: 0, transform: 'translateY(60%)' }, { opacity: 1, transform: 'none' }], { ms: 200, at: LINE + 650 })
}
