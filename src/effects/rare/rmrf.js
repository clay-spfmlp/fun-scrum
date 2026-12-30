// rm -rf /: one short command deletes the whole computer, and then it turns out the winner has backups.
import { confettiBurst } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { fitSize } from '../scenes'
import { playCountdownBlip, playFanfare, playPop, playPowerUp, playRumble, playTypewriter, playZap } from '../sound'

export const duration = 4800
export const assets = []
export const stage = '#000'

const COMMAND = 'sudo rm -rf /'
const TYPE = 150
const CHAR_MS = 38
const ENTER = 780
const [ICONS, TASKBAR, WALLPAPER, TERMINAL] = [1850, 2350, 2500, 2680]
const RESTORED = 3350

// The last few come slowest, so they are the ones people get to read.
const DELETED = [
  [0, '/bin'], [50, '/boot'], [100, '/etc'], [150, '/home'], [200, '/music'], [250, '/taxes'], [310, '/src/good-branch'],
  [380, '/demo-for-today'], [470, '/node_modules'], [600, '/prod/database'], [780, '/prod/db-backup'], [980, '/prod/backup-backup'],
]
const FILES = 4194304

const folder = (color) => `<path d="M6 20q0-8 8-8h22l9 10h41q8 0 8 8v46q0 8-8 8H14q-8 0-8-8Z" fill="${color}"/><path d="M6 36h88v40q0 8-8 8H14q-8 0-8-8Z" fill="#fff" opacity=".28"/>`
const ICON_ART = [
  ['Prod', folder('#ff8a4c')],
  ['Demo', '<path d="M20 6h42l20 20v64H20Z" fill="#f4f5fb"/><path d="M62 6v20h20Z" fill="#aeb6d6"/><path d="M32 44h38M32 58h38M32 72h24" stroke="#7a84ad" stroke-width="6"/>'],
  ['Photos', '<rect x="6" y="14" width="88" height="70" rx="8" fill="#f4f5fb"/><path d="M14 22h72v54H14Z" fill="#5cc4ff"/><circle cx="68" cy="38" r="8" fill="#ffe08a"/><path d="M14 76 40 44l18 20 10-10 18 22Z" fill="#2c9a5b"/>'],
  ['Trash', '<path d="M22 28h56l-6 62H28Z" fill="#cfd6ea"/><path d="M16 18h68v10H16ZM40 8h20v10H40Z" fill="#eef1fa"/><path d="M40 40l2 38M60 40l-2 38" stroke="#8792b5" stroke-width="5"/>'],
]

const WALL = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice">
  <defs><linearGradient id="rmrf-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2a6b"/><stop offset=".55" stop-color="#7a4bb5"/><stop offset="1" stop-color="#ff9a76"/></linearGradient></defs>
  <path d="M0 0H1600V900H0Z" fill="url(#rmrf-sky)"/><circle cx="1010" cy="420" r="120" fill="#ffe3b0"/>
  <path d="M0 640 260 430 470 600 760 380 1080 640 1330 470 1600 650V900H0Z" fill="#5a3a94"/>
  <path d="M0 760 300 600 620 760 940 590 1260 770 1600 640V900H0Z" fill="#37256b"/><path d="M0 840Q420 740 820 810T1600 780V900H0Z" fill="#1d1546"/></svg>`

const CSS = `
.rmrf-wall { position: fixed; inset: 0; z-index: 42; overflow: hidden; pointer-events: none; background: #000; color: #fff; text-align: left; line-height: 1.2; }
.rmrf-paper, .rmrf-paper svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.rmrf-icons { position: absolute; left: 1em; top: 1em; display: flex; flex-direction: column; gap: .7em; }
.rmrf-icon { width: 4.6em; text-align: center; font-weight: 700; text-shadow: 0 .06em .25em #000; }
.rmrf-icon svg { display: block; width: 2.9em; margin: 0 auto; }
.rmrf-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 2.3em; box-sizing: border-box; padding: 0 1em; display: flex; align-items: center; gap: .6em; background: #131530e8; font-weight: 700; }
.rmrf-bar i { width: 1.4em; height: 1.4em; border-radius: .35em; }
.rmrf-bar span { margin-left: auto; }
.rmrf-term { position: absolute; left: 6.6em; right: 1em; top: 1em; bottom: 3.2em; display: flex; flex-direction: column; border-radius: .5em; overflow: hidden; background: #0b0d12; box-shadow: 0 .4em 1.6em #000b;
  font: 700 1em/1.25 Consolas, Menlo, 'DejaVu Sans Mono', 'Courier New', monospace; }
.rmrf-top { flex: none; display: flex; gap: .4em; padding: .45em .6em; background: #2a2e3a; }
.rmrf-top i { width: .7em; height: .7em; border-radius: 50%; }
.rmrf-command { flex: none; padding: .25em .5em; font-size: 2.6em; white-space: pre; }
.rmrf-command::after { content: ''; display: inline-block; width: .55em; height: 1em; vertical-align: -.15em; background: #fff; }
.rmrf-list { flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column; justify-content: flex-end; padding: 0 .8em; font-size: 1.6em; color: #ff8d8d; white-space: pre; mask-image: linear-gradient(transparent, #000 1.3em); }
.rmrf-count { flex: none; margin-top: .2em; padding: .2em .6em; background: #c8102e; font-size: 1.9em; }
.rmrf-cursor { position: absolute; left: 1.2em; top: 1.2em; width: 1.4em; height: 2.6em; background: #fff; opacity: 0; }
.rmrf-end { position: absolute; inset: 0 0 2.3em; padding-left: 5.4em; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #0d0a2a99; text-align: center; font-weight: 900; line-height: 1.05; opacity: 0;
  text-shadow: 0 .04em 0 #1d1546, 0 .06em .3em #000; }
.rmrf-end div:last-child { margin-top: .7em; font-size: 1.5em; font-weight: 700; }
.rmrf-tall .rmrf-icons { flex-direction: row; left: 0; right: 0; justify-content: space-evenly; gap: 0; }
.rmrf-tall .rmrf-term { left: .7em; right: .7em; top: 6em; bottom: 3em; }
.rmrf-tall .rmrf-command { font-size: 1.75em; }
.rmrf-tall .rmrf-list { font-size: 1.08em; line-height: 1.6; }
.rmrf-tall .rmrf-count { font-size: 1.25em; }
.rmrf-tall .rmrf-end { padding: 0; }
.rmrf-tall .rmrf-end div:last-child { font-size: 1.15em; }
`

const add = (parent, className, text = '', tag = 'div') => {
  const el = document.createElement(tag)
  el.className = className
  el.textContent = text
  parent.appendChild(el)
  return el
}

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const [width, height] = [window.innerWidth, window.innerHeight]
  const tall = height > width
  const em = tall ? Math.min(width / 19.5, height / 34) : Math.min(width / 40, height / 22.5)
  const reduced = prefersReducedMotion()
  // Only forwards: with a fill before the start, coming back would undo the vanishing.
  const move = (el, keyframes, ms, at) =>
    el.animate(keyframes, { duration: reduced ? 1 : ms, delay: at, easing: 'cubic-bezier(.3,1.2,.5,1)', fill: 'forwards' })
  const vanish = (el, at) => move(el, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.25)', opacity: 1, offset: 0.4 }, { transform: 'scale(0)', opacity: 0 }], 170, at)
  const restore = (el, at) => move(el, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 260, at)

  spawn(container, add(container, '', CSS, 'style'), duration)
  const wall = add(container, `rmrf-wall${tall ? ' rmrf-tall' : ''}`)
  wall.setAttribute('aria-hidden', 'true')
  wall.style.fontSize = `${em}px`
  spawn(container, wall, duration)

  const paper = add(wall, 'rmrf-paper')
  paper.innerHTML = WALL
  const end = add(wall, 'rmrf-end')
  const iconBox = add(wall, 'rmrf-icons')
  const icons = ICON_ART.map(([label, art]) => {
    const icon = add(iconBox, 'rmrf-icon')
    icon.innerHTML = `<svg viewBox="0 0 100 96">${art}</svg>${label}`
    return icon
  })
  const bar = add(wall, 'rmrf-bar')
  for (const color of ['#5cc4ff', '#ff8a4c', '#8ee07a', '#ffd166']) add(bar, '', '', 'i').style.background = color
  add(bar, '', '9:01 AM', 'span')

  const term = add(wall, 'rmrf-term')
  const top = add(term, 'rmrf-top')
  for (const color of ['#ff5f57', '#febc2e', '#28c840']) add(top, '', '', 'i').style.background = color
  const command = add(term, 'rmrf-command', '$ ')
  const list = add(term, 'rmrf-list')
  const count = add(term, 'rmrf-count', '0 FILES DELETED')
  count.style.visibility = 'hidden'

  for (let n = 1; n <= COMMAND.length; n++) later(() => (command.textContent = `$ ${COMMAND.slice(0, n)}`), TYPE + n * CHAR_MS)
  later(() => playTypewriter((COMMAND.length * CHAR_MS) / 1000), TYPE)

  later(() => {
    count.style.visibility = 'visible'
    playRumble(1.6)
  }, ENTER)
  for (const [at, path] of DELETED)
    later(() => {
      add(list, '', `deleted ${path}`)
      playTypewriter(0.05)
    }, ENTER + 60 + at)
  const steps = 36
  for (let i = 1; i <= steps; i++)
    later(() => (count.textContent = `${Math.round(FILES * (i / steps) ** 2).toLocaleString('en-US')} FILES DELETED`), ENTER + i * 48)

  // Then the desktop itself goes, piece by piece, and the terminal deletes itself last.
  icons.forEach((icon, i) => {
    vanish(icon, ICONS + i * 115)
    later(playPop, ICONS + i * 115)
    restore(icon, RESTORED + 80 + i * 70)
  })
  move(bar, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 130, TASKBAR)
  move(bar, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 220, RESTORED)
  move(paper, [{ opacity: 1 }, { opacity: 0 }], 90, WALLPAPER)
  move(paper, [{ opacity: 0 }, { opacity: 1 }], 200, RESTORED)
  // Switches off like an old television.
  move(term, [{ transform: 'none', opacity: 1 }, { transform: 'scale(1, .012)', opacity: 1, offset: 0.6 }, { transform: 'scale(0, .012)', opacity: 0 }], 240, TERMINAL)
  later(playPop, TASKBAR)
  later(playZap, TERMINAL)

  // A lone cursor in the silence, so nobody thinks the site crashed. Probably.
  const cursor = add(wall, 'rmrf-cursor')
  move(cursor, [{ opacity: 1 }, { opacity: 1 }], 1, TERMINAL + 280)
  move(cursor, [{ opacity: 0 }, { opacity: 0 }], 1, RESTORED)

  // A tall screen has room to wrap a long name, which keeps it large.
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length), Math.ceil(name.length / 2))
  add(end, '', name).style.cssText = `color:#ffd166;font-size:${fitSize(tall ? 'M'.repeat(longest) : name, em * 5, em * (tall ? 16 : 30))}px`
  add(end, '', 'HAS BACKUPS').style.fontSize = `${em * (tall ? 2.5 : 4)}px`
  add(end, '', 'Everything is back. Even node_modules.')
  move(end, [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }], 260, RESTORED + 60)
  later(() => {
    playPowerUp()
    playCountdownBlip({ last: true })
  }, RESTORED)
  later(() => {
    playFanfare()
    confettiBurst({ colors: ['#ffd166', '#5cc4ff', '#ff8a4c', '#8ee07a'] })
  }, RESTORED + 260)
}
