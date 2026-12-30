// npm install: one small package, and the 1,481 friends it brought, while the cat jams.
import { confettiBurst } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { fitSize } from '../scenes'
import { playChaChing, playPop, playThump, playTypewriter } from '../sound'

const CAT = '/images/jamming-cat-meme.gif'

export const duration = 3800
export const assets = [CAT]
export const stage = '#0b0d12'

const COMMAND = 'npm install center-a-div'
const [ENTER, DONE] = [620, 2450]
const PACKAGES = 1482
const LABELS = ['is-odd', 'is-even', 'left-pad', 'is-is-odd', 'right-pad', 'is-seven', 'no-op', 'yes-op', 'is-div', 'is-not-div', 'pad-pad', 'tiny-lib 90 MB', 'is-thirteen', 'todo', 'is-cat']

const CSS = `
.npmi { position: fixed; inset: 0; z-index: 42; overflow: hidden; pointer-events: none; background: #0b0d12; color: #fff; text-align: left; line-height: 1.15; }
.npmi-back, .npmi-cat { position: absolute; left: 0; width: 100%; object-fit: cover; }
.npmi-back { top: 0; height: 100%; filter: blur(18px) brightness(.5); transform: scale(1.1); }
.npmi-cat { top: 6.2em; height: calc(100% - 6.2em); object-position: 50% 30%; }
.npmi-term { position: absolute; z-index: 1; left: 0; right: 0; top: 0; height: 6.2em; box-sizing: border-box; padding: .5em 1.2em; background: #0b0d12; border-bottom: .12em solid #cb3837; font-family: Consolas, Menlo, 'DejaVu Sans Mono', monospace; font-weight: 700; }
.npmi-command { font-size: 1.5em; color: #aeb6c8; white-space: pre; }
.npmi-count { font-size: 3em; white-space: nowrap; }
.npmi-count b { color: #ffd166; font-variant-numeric: tabular-nums; }
.npmi-box { position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; background: linear-gradient(90deg, transparent 42%, #ecd2a0 42% 58%, transparent 58%), linear-gradient(#d9a566, #b87f42); border: .1em solid #6b431c; border-radius: .2em; }
.npmi-box span { max-width: 92%; padding: .15em .35em; background: #fff; color: #222; font-weight: 800; text-align: center; line-height: 1.05; border-radius: .15em; }
.npmi-done { position: absolute; left: 50%; bottom: 1.6em; translate: -50% 0; width: max-content; padding: .7em 1.6em .8em; border-radius: .8em; background: #0b2417; border: .2em solid #3ddc84; box-shadow: 0 .4em 2em #000a; text-align: center; font-weight: 900; opacity: 0; }
.npmi-zero { font-size: 2.9em; color: #6dffa8; }
.npmi-look { font-size: 1.7em; }
.npmi-who { margin-top: .35em; white-space: pre-line; color: #ffd166; }
.npmi-tall .npmi-cat { top: 6.2em; height: 58%; object-position: 34% 50%; }
.npmi-tall .npmi-command { font-size: 1.15em; margin: .4em 0 .35em; }
.npmi-tall .npmi-count { font-size: 1.5em; }
.npmi-tall .npmi-done { bottom: 5em; padding: .8em 1em; }
.npmi-tall .npmi-zero { font-size: 1.75em; }
.npmi-tall .npmi-look { font-size: 1.35em; }
`

const add = (parent, className, text = '', tag = 'div') => {
  const el = document.createElement(tag)
  el.className = className
  el.textContent = text
  parent.appendChild(el)
  return el
}

export function run(container, { winner } = {}) {
  const [width, height] = [window.innerWidth, window.innerHeight]
  const tall = height > width
  const em = tall ? Math.min(width / 19.5, height / 36) : Math.min(width / 48, height / 27)
  const reduced = prefersReducedMotion()
  const move = (el, keyframes, ms, at, easing) => el.animate(keyframes, { duration: reduced ? 1 : ms, delay: at, easing, fill: 'both' })

  spawn(container, add(container, '', CSS, 'style'), duration)
  const root = add(container, `npmi${tall ? ' npmi-tall' : ''}`)
  root.setAttribute('aria-hidden', 'true')
  root.style.fontSize = `${em}px`
  spawn(container, root, duration)
  for (const className of tall ? ['npmi-back', 'npmi-cat'] : ['npmi-cat']) Object.assign(add(root, className, '', 'img'), { src: CAT, alt: '' })

  const term = add(root, 'npmi-term')
  const command = add(term, 'npmi-command', '$ ')
  const line = add(term, 'npmi-count')
  line.append('added ')
  const count = add(line, '', '1', 'b')
  const noun = add(line, '', ' package', 'span')
  line.style.visibility = 'hidden'

  for (let n = 1; n <= COMMAND.length; n++) later(() => (command.textContent = `$ ${COMMAND.slice(0, n)}`), 60 + n * 18)
  playTypewriter(0.5)
  later(() => (line.style.visibility = 'visible'), ENTER)
  // One package long enough to believe it, then the rest, faster and faster.
  const steps = 40
  for (let i = 1; i <= steps; i++)
    later(() => {
      count.textContent = Math.max(2, Math.round(PACKAGES ** (i / steps))).toLocaleString('en-US')
      noun.textContent = ' packages'
    }, ENTER + 350 + ((DONE - ENTER - 450) * i) / steps)

  // Every package arrives in its own cardboard box.
  const columns = tall ? 5 : 11
  const side = width / columns
  const levels = tall ? 3 : 2
  const spots = Array.from({ length: columns * levels }, (_, i) => ({ column: i % columns, level: Math.floor(i / columns), order: Math.floor(i / columns) + Math.random() * 0.9 }))
    // The top layer has gaps, or it is a wall and not a pile.
    .filter(({ column, level }) => level < levels - 1 || column % 3 !== 1)
    .sort((a, b) => a.order - b.order)
  const boxHeight = side * 0.74
  spots.forEach(({ column, level }, i) => {
    const at = ENTER + 380 + 1350 * Math.sqrt(i / spots.length)
    const box = add(root, 'npmi-box')
    const label = LABELS[i % LABELS.length]
    add(box, '', label, 'span').style.fontSize = `${Math.min(side * 0.17, side / (Math.max(...label.split(' ').map((word) => word.length)) * 0.68))}px`
    Object.assign(box.style, { left: `${column * side}px`, bottom: `${level * boxHeight}px`, width: `${side}px`, height: `${boxHeight}px` })
    const tilt = `rotate(${(Math.random() * 8 - 4).toFixed(1)}deg)`
    move(box, [{ transform: `translateY(${-height - side}px) rotate(${i % 2 ? 40 : -40}deg)`, easing: 'ease-in' }, { transform: tilt, offset: 0.75 }, { transform: `translateY(${-side * 0.12}px) ${tilt}`, offset: 0.87 }, { transform: tilt }], 420, at)
    if (i % 3 === 0) later(playPop, at + 310)
  })

  // The drum in the clip has no sound of its own.
  for (let at = ENTER; at < DONE; at += 300) later(playThump, at)

  // Two lines where one would have to be tiny.
  const whose = winner ? `${winner}’s div` : 'Your div'
  const split = tall || whose.length > 20
  const who = `${whose}${split ? '\n' : ' '}is centered. Almost.`
  const done = add(root, 'npmi-done')
  add(done, 'npmi-zero', '0 vulnerabilities')
  add(done, 'npmi-look', '(we didn’t look)')
  add(done, 'npmi-who', who).style.fontSize = `${fitSize(split ? whose : who, em * 1.7, em * (tall ? 17 : 34))}px`
  move(done, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1.06)', offset: 0.6 }, { opacity: 1, transform: 'none' }], 300, DONE)
  later(() => {
    playChaChing()
    confettiBurst({ colors: ['#cb3837', '#3ddc84', '#ffd166', '#ffffff'], particleCount: 110 })
  }, DONE)
}
