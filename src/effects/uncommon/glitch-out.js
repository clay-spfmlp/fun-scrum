// The stand-up crashes, blue screen and all. Then it was only kidding.
import { confettiBurst } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { fitSize } from '../scenes'
import { playErrorChord, playPowerUp, playTypewriter, playZap } from '../sound'

export const duration = 3800
export const assets = []
export const stage = '#1238c8'

const JOKE = 2250
const STOP_CODES = ['TOO_MANY_BLOCKERS', 'COFFEE_NOT_FOUND', 'YESTERDAY_IS_UNDEFINED', 'PARKING_LOT_OVERFLOW']
// How far it is at each moment: quick, stuck, then all at once.
const PROGRESS = [[250, 4], [420, 11], [600, 23], [780, 38], [960, 41], [1140, 42], [1500, 42], [1640, 69], [1760, 88], [1880, 99]]
// [ms, top %, height %, shift in em]: bands of the screen that jump sideways.
const TEARS = [[620, 18, 9, 3], [660, 55, 6, -4], [1180, 34, 12, -2.5], [1220, 70, 7, 5], [1960, 8, 14, -5], [1990, 40, 9, 7], [2030, 62, 16, -7], [2080, 24, 12, 6], [2120, 80, 12, -4]]

const CSS = `
.glo-screen { position: fixed; inset: 0; z-index: 42; overflow: hidden; pointer-events: none; background: #1238c8; color: #fff; text-align: left; font-weight: 600; line-height: 1.25; }
.glo-page { position: absolute; inset: 0; box-sizing: border-box; padding: 0 3.2em; display: flex; flex-direction: column; justify-content: center; background: linear-gradient(160deg, #1a49ea, #0c2796); }
.glo-page > * { font-size: 1.25em; margin-top: .75em; }
.glo-page > .glo-face { font: 900 5.6em/1 Consolas, Menlo, monospace; margin: 0; letter-spacing: -.04em; }
.glo-page > .glo-title { font-size: 1.8em; line-height: 1.12; font-weight: 800; margin-top: .45em; }
.glo-track { height: .7em; border: .12em solid #fff; }
.glo-track i { display: block; height: 100%; width: 0; background: #fff; }
.glo-page > .glo-code { font: 700 1em/1.3 Consolas, Menlo, monospace; color: #b9ccff; }
.glo-tear { position: absolute; inset: 0; visibility: hidden; }
.glo-tear .glo-page { filter: hue-rotate(65deg) brightness(1.15); }
.glo-tear:nth-of-type(odd) .glo-page { filter: hue-rotate(-45deg) brightness(1.7); }
.glo-page.glo-joke { background: linear-gradient(160deg, #06b98a, #04705f); visibility: hidden; }
.glo-page.glo-joke > .glo-name { font-weight: 900; line-height: 1.05; margin-top: .25em; color: #ffe27a; }
.glo-tall .glo-page { padding: 0 1.4em; }
.glo-tall .glo-page > .glo-title { font-size: 2.1em; }
.glo-tall .glo-page > .glo-face { font-size: 4.8em; }
`

const add = (parent, className, text = '', tag = 'div') => {
  const el = document.createElement(tag)
  el.className = className
  el.textContent = text
  parent.appendChild(el)
  return el
}

export function run(container, { winner } = {}) {
  const name = winner || 'You'
  const [width, height] = [window.innerWidth, window.innerHeight]
  const tall = height > width
  const em = tall ? Math.min(width / 19.5, height / 34) : Math.min(width / 40, height / 22.5)

  spawn(container, add(container, '', CSS, 'style'), duration)
  const screen = add(container, `glo-screen${tall ? ' glo-tall' : ''}`)
  screen.setAttribute('aria-hidden', 'true')
  screen.style.fontSize = `${em}px`
  spawn(container, screen, duration)

  const page = add(screen, 'glo-page')
  add(page, 'glo-face', 'x_x')
  add(page, 'glo-title', 'Your stand-up ran into a problem.')
  add(page, '', 'It was supposed to take 15 minutes.')
  add(page, 'glo-count', 'Collecting excuses: 0%')
  const fill = add(add(page, 'glo-track'), '', '', 'i')
  add(page, 'glo-code', `Stop code: ${STOP_CODES[Math.floor(Math.random() * STOP_CODES.length)]}`)

  for (const [at, percent] of PROGRESS)
    later(() => {
      for (const el of screen.querySelectorAll('.glo-count')) el.textContent = `Collecting excuses: ${percent}%`
      fill.style.width = `${percent}%`
      playTypewriter(0.05)
    }, at)

  // Torn bands are copies of the same page, each cut down to one strip and pushed aside.
  if (!prefersReducedMotion())
    for (const [at, top, size, shift] of TEARS)
      later(() => {
        const tear = add(screen, 'glo-tear')
        tear.appendChild(page.cloneNode(true))
        tear.style.cssText = `visibility:visible;clip-path:inset(${top}% 0 ${100 - top - size}% 0);transform:translateX(${shift}em)`
        later(() => tear.remove(), 130)
      }, at)

  const joke = add(screen, 'glo-page glo-joke')
  add(joke, 'glo-face', '^o^')
  add(joke, 'glo-title', 'Just kidding.')
  // A tall screen has room to wrap a long name, which keeps it large.
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length), Math.ceil(name.length / 2))
  add(joke, 'glo-name', `${name},`).style.fontSize = `${fitSize('M'.repeat(tall ? longest + 1 : name.length + 1), em * 5.5, em * (tall ? 16.5 : 33))}px`
  add(joke, 'glo-title', 'go ahead.')

  later(playErrorChord, 40)
  for (const at of [620, 1180, 1960]) later(playZap, at)
  later(() => {
    joke.style.visibility = 'visible'
    playPowerUp()
    confettiBurst({ colors: ['#ffe27a', '#ffffff', '#1a49ea'] })
  }, JOKE)
}
