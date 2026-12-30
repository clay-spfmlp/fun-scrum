// Escaped Vim: `git commit` opened Vim, and nobody can remember how to leave.
import { confettiBurst, flash, screenShake } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playArpeggio, playCountdownBlip, playErrorChord, playFanfare, playRumble, playThump, playTypewriter } from '../sound'

export const duration = 7000
export const assets = []
export const stage = '#1d2021'

// What gets typed into the file, when, and how long the winner has been stuck by then.
const TRIES = [
  [250, 'exit', '9 SECONDS'],
  [620, 'quit', '4 MINUTES'],
  [980, 'help', '3 HOURS'],
  [1320, 'ctrl c', '2 DAYS'],
  [1680, 'HELP!!!', '5 WEEKS'],
  [2050, 'alexa, close vim', '7 MONTHS'],
  [2700, 'tell my kids i love them', '4 YEARS'],
]
const CHAR_MS = 32
const [ESCAPE, REFUSED, FORCE, BREAK] = [3580, 3820, 4380, 4760]

const COMMENTS = ['', '# Please enter the commit', '# message for your changes.', '#', '# On branch main', '# Changes to be committed:', '#   modified: README.md']

const CSS = `
.vimx-wall { position: fixed; inset: 0; z-index: 43; overflow: hidden; pointer-events: none; }
.vimx-page { position: absolute; inset: 0; background: #1d2021; color: #ebdbb2; transform-origin: 0 100%; counter-reset: vimx;
  font: 400 var(--vimx-size)/1.22 Consolas, Menlo, 'DejaVu Sans Mono', 'Courier New', monospace; white-space: pre; text-align: left; }
.vimx-row::before { counter-increment: vimx; content: counter(vimx); display: inline-block; width: 2ch; margin-right: 1ch; text-align: right; color: #7c6f64; }
.vimx-try { color: #fff; font-weight: 700; }
.vimx-title { color: #fabd2f; }
.vimx-comment { color: #83a598; }
.vimx-tilde { color: #458588; }
.vimx-cursor::after { content: ''; display: inline-block; width: 1ch; height: 1.05em; vertical-align: -0.18em; background: #ebdbb2; }
.vimx-foot { position: absolute; left: 0; bottom: 0; background: #1d2021; }
.vimx-bar { display: flex; justify-content: space-between; padding: 0 1ch; background: #a89984; color: #1d2021; font-weight: 700; }
.vimx-command { min-height: 1.22em; padding: 0 0.3ch; font-weight: 700; white-space: pre-wrap; }
.vimx-error { background: #cc241d; color: #fff; }
.vimx-trap { position: absolute; box-sizing: border-box; padding: 0.5em 0.6em; border: 3px solid #fb4934; background: #282828; text-align: center;
  font-size: calc(var(--vimx-size) * 0.8); box-shadow: 0 0.4em 1.4em #000a; }
.vimx-trap strong { display: block; color: #fb4934; line-height: 1.1; }
.vimx-trap svg { display: block; width: 100%; margin-top: 0.4em; }
.vimx-shard { position: absolute; overflow: hidden; }
.vimx-free { position: absolute; left: 4%; right: 4%; top: 5%; text-align: center; font-weight: 900; line-height: 1.08; color: #fff;
  text-shadow: 0 0.03em 0 #4a1040, 0 0.06em 0 #4a1040, 0 0 0.12em #4a1040, 0 0.1em 0.35em #2b0a3d; }
.vimx-free div { opacity: 0; }
`

const add = (parent, className, text = '') => {
  const el = document.createElement('div')
  el.className = className
  el.textContent = text
  parent.appendChild(el)
  return el
}

// Scratched on the cell wall, one bundle of five for each try.
const tally = TRIES.map((_, i) => {
  const x = 12 + i * 58
  return `<path class="vimx-tally" visibility="hidden" d="M${x} 8l2 46M${x + 11} 6l-2 48M${x + 21} 9l1 44M${x + 32} 6l-1 47M${x - 7} 46l50-31"/>`
}).join('')

function sunrise(container, name, width, height) {
  const { root, move } = scene(container, {
    duration,
    background: '#ffb35c',
    svg: `
      <defs>
        <linearGradient id="vimx-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b1c6b"/><stop offset=".38" stop-color="#c2407a"/><stop offset=".62" stop-color="#ff8a4c"/><stop offset=".8" stop-color="#ffe08a"/></linearGradient>
        <radialGradient id="vimx-halo"><stop offset="0" stop-color="#fff6cf"/><stop offset=".3" stop-color="#ffe08a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb35c" stop-opacity="0"/></radialGradient>
        <linearGradient id="vimx-ray" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-1000"><stop offset="0" stop-color="#fff1b8" stop-opacity=".55"/><stop offset="1" stop-color="#fff1b8" stop-opacity="0"/></linearGradient>
      </defs>
      <path d="M0 0H1600V900H0Z" fill="url(#vimx-sky)"/>
      <g class="vimx-sun">
        <g transform="translate(800 590)"><g class="vimx-rays">${Array.from({ length: 18 }, (_, i) => `<path d="M0 0-52-1000H52Z" fill="url(#vimx-ray)" transform="rotate(${i * 20})"/>`).join('')}</g></g>
        <circle cx="800" cy="590" r="420" fill="url(#vimx-halo)"/><circle cx="800" cy="590" r="112" fill="#fffbe6"/>
      </g>
      <path d="M0 690Q150 590 330 650T640 640 960 655 1260 610 1600 680V900H0Z" fill="#c9547a"/>
      <path d="M0 740Q230 650 470 715T900 710 1300 690 1600 745V900H0Z" fill="#7d2f68"/>
      <path d="M0 800Q300 725 640 780T1200 765 1600 800V900H0Z" fill="#431a4c"/>
      <path d="M0 860Q420 800 820 838T1600 850V900H0Z" fill="#220c2e"/>
      <g class="vimx-birds" fill="none" stroke="#3b1c4d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M640 560q14-18 28 0 14-18 28 0"/><path d="M596 596q11-14 22 0 11-14 22 0"/><path d="M700 604q10-13 20 0 10-13 20 0"/><path d="M930 520q12-16 24 0 12-16 24 0"/></g>`,
  })
  // Fill the screen at any shape, rather than letterbox the landscape.
  root.querySelector('svg').setAttribute('preserveAspectRatio', 'xMidYMax slice')
  move('.vimx-sun', [{ transform: 'translateY(230px)' }, { transform: 'translateY(0)' }], { ms: 1500, at: BREAK, easing: 'cubic-bezier(.2,.7,.3,1)' })
  move('.vimx-rays', [{ transform: 'rotate(0deg)' }, { transform: 'rotate(24deg)' }], { ms: duration - BREAK, at: BREAK, easing: 'linear' })
  move('.vimx-birds', [{ transform: 'translate(-60px, 90px)' }, { transform: 'translate(70px, -30px)' }], { ms: duration - BREAK, at: BREAK, easing: 'linear' })

  const free = add(root, 'vimx-free')
  // A tall screen has room to wrap a long name, which keeps it large.
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length), Math.ceil(name.length / 2))
  const lines = [
    [name, fitSize(width > height ? name : 'M'.repeat(longest), height * 0.2, width * 0.82), '#ffe08a', 300],
    ['IS FREE', fitSize('IS FREE', height * 0.22, width * 0.92), '#fff', 440],
    ['4 years in Vim. Nothing was saved.', Math.min(height * 0.075, width * 0.07), '#fff', 760],
  ]
  for (const [text, size, color, at] of lines) {
    const line = add(free, '', text)
    line.style.fontSize = `${size}px`
    line.style.color = color
    // The small print crosses the sun, so it brings some dark of its own.
    if (at === 760) line.style.textShadow = '0 0 .12em #4a1243, 0 0 .3em #4a1243, 0 0 .6em #4a1243'
    line.animate([{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(1)' }], {
      duration: prefersReducedMotion() ? 1 : 260,
      delay: BREAK + at,
      easing: 'cubic-bezier(.2,1.3,.4,1)',
      fill: 'both',
    })
  }
}

// Cuts the editor into pieces that crack apart, let the light through, and fall.
function collapse(container, wall, width, height) {
  const cols = Math.max(4, Math.round(width / 170))
  const rows = Math.max(4, Math.round(height / 150))
  const jitter = (i, count) => (i === 0 || i === count ? 0 : (Math.random() - 0.5) * 0.62)
  const points = Array.from({ length: rows + 1 }, (_, r) =>
    Array.from({ length: cols + 1 }, (_, c) => [((c + jitter(c, cols)) * width) / cols, ((r + jitter(r, rows)) * height) / rows]),
  )
  const ruins = document.createElement('div')
  ruins.className = 'vimx-wall'
  ruins.style.perspective = '1100px'
  spawn(container, ruins, 1900)

  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const corners = [points[r][c], points[r][c + 1], points[r + 1][c + 1], points[r + 1][c]]
      const [xs, ys] = [corners.map((p) => p[0]), corners.map((p) => p[1])]
      const [x, y] = [Math.min(...xs), Math.min(...ys)]
      const shard = add(ruins, 'vimx-shard')
      // Only as big as its piece, so forty of them stay cheap to move.
      shard.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(...xs) - x}px;height:${Math.max(...ys) - y}px;clip-path:polygon(${corners.map((p) => `${p[0] - x}px ${p[1] - y}px`).join(',')})`
      const copy = wall.cloneNode(true)
      copy.style.cssText += `;position:absolute;inset:auto;left:${-x}px;top:${-y}px;width:${width}px;height:${height}px`
      shard.appendChild(copy)

      const side = c / (cols - 1) - 0.5
      const spin = () => (Math.random() - 0.5) * 260
      shard.animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(.95)', offset: 0.14, easing: 'cubic-bezier(.5,0,.9,.6)' },
          { transform: `translate3d(${side * width * 0.5}px, ${height * 1.25}px, 260px) rotateX(${spin()}deg) rotateZ(${spin() * 0.6}deg)` },
        ],
        // The top goes first, so the sky opens where the name is about to appear.
        { duration: 1050, delay: r * 55 + Math.random() * 130, easing: 'ease-out', fill: 'both' },
      )
    }
  wall.remove()
}

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const [width, height] = [window.innerWidth, window.innerHeight]
  const wide = width > height
  const reduced = prefersReducedMotion()

  const css = document.createElement('style')
  css.textContent = CSS
  spawn(container, css, duration)
  sunrise(container, name, width, height)

  const wall = document.createElement('div')
  wall.className = 'vimx-wall'
  wall.setAttribute('aria-hidden', 'true')
  const size = Math.min(height * 0.058, width * 0.062)
  wall.style.setProperty('--vimx-size', `${size}px`)
  spawn(container, wall, duration)

  const page = add(wall, 'vimx-page')
  add(page, 'vimx-row vimx-title', 'fix typo')
  let row = add(page, 'vimx-row vimx-try vimx-cursor')
  const after = COMMENTS.map((text) => add(page, 'vimx-row vimx-comment', text))[0]
  for (let i = 0; i < 40; i++) add(page, 'vimx-tilde', '~')

  const zoom = wide ? 1.5 : 1
  const foot = add(page, 'vimx-foot')
  foot.style.width = '100%'
  const bar = add(foot, 'vimx-bar')
  const file = add(bar, '', 'COMMIT_EDITMSG')
  const ruler = add(bar, '', '2,1')
  const command = add(foot, 'vimx-command', '-- INSERT --')

  const trap = add(page, 'vimx-trap')
  const trapWidth = wide ? width * 0.42 : width * 0.88
  trap.style.cssText = `width:${trapWidth}px;${wide ? 'right:3%;top:9%' : `left:6%;bottom:${size * 4.3}px`}`
  add(trap, '', name).style.fontSize = `${fitSize(name, size * 1.1, trapWidth * 0.88)}px`
  add(trap, '', 'TRAPPED FOR')
  const clock = document.createElement('strong')
  clock.style.fontSize = `${fitSize('9 SECONDS', size * 2.1, trapWidth * 0.9)}px`
  clock.textContent = '0 SECONDS'
  trap.appendChild(clock)
  trap.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 412 60" fill="none" stroke="#d5c4a1" stroke-width="4" stroke-linecap="round">${tally}</svg>`)
  const marks = trap.querySelectorAll('.vimx-tally')

  TRIES.forEach(([at, text, stuck], i) => {
    later(() => {
      if (i) {
        row.classList.remove('vimx-cursor')
        row = add(page, 'vimx-row vimx-try vimx-cursor')
        page.insertBefore(row, after)
      }
      file.textContent = 'COMMIT_EDITMSG [+]'
      clock.textContent = stuck
      marks[i].setAttribute('visibility', 'visible')
      playTypewriter((text.length * CHAR_MS) / 1000)
    }, at)
    for (let n = 1; n <= text.length; n++)
      later(() => {
        row.textContent = text.slice(0, n)
        ruler.textContent = `${i + 2},${n + 1}`
      }, at + n * CHAR_MS)
  })

  // Somebody finally remembers the Escape key, and the camera leans in on the command line.
  later(() => {
    row.classList.remove('vimx-cursor')
    if (!reduced) page.style.transition = 'transform 260ms ease-out'
    page.style.transform = `scale(${zoom})`
    // Keeps the bottom two lines within the part of the page that is still on screen.
    foot.style.width = `${100 / zoom}%`
    command.classList.add('vimx-cursor')
    command.textContent = ':'
    playTypewriter(0.1)
  }, ESCAPE)
  later(() => (command.textContent = ':q'), ESCAPE + 110)
  later(() => {
    command.className = 'vimx-command vimx-error'
    command.textContent = 'E37: No write since last change'
    playErrorChord()
  }, REFUSED)
  ;[':', ':q', ':q!'].forEach((text, i) =>
    later(() => {
      command.className = 'vimx-command vimx-cursor'
      command.textContent = text
      playCountdownBlip({ last: i === 2 })
    }, FORCE + i * 90),
  )

  later(() => {
    playThump()
    playRumble(1)
    if (reduced) {
      wall.remove()
      return
    }
    flash(container, { color: '#ffe9b0', duration: 260 })
    screenShake(container, { duration: 350 })
    collapse(container, wall, width, height)
  }, BREAK)
  later(() => playArpeggio(), BREAK + 380)
  later(() => {
    playFanfare()
    confettiBurst({ colors: ['#fabd2f', '#fb4934', '#8ec07c', '#ffffff'] })
  }, BREAK + 760)
}
