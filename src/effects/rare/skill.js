// Skill Unlocked: the long road through a stand-up skill tree, to the rarest talent of all.
import { confettiBurst, flash, screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playChime, playFanfare, playPowerUp, playRiser, playThump } from '../sound'

export const duration = 4700
export const assets = []
export const stage = '#0b0820'

// Drawn around 0,0, about 80 across.
const ICONS = {
  mug: '<path d="M-30-22H18V18q0 14-14 14H-16q-14 0-14-14ZM18-12h10q10 0 10 12T28 12H18M-16-46q8 7 0 14M4-46q8 7 0 14"/>',
  mic: '<path d="M-12-26q0-14 12-14t12 14V0q0 12-12 12T-12 0ZM-26-4q0 28 26 28T26-4M0 24v16M-34-36 34 36"/>',
  ticket: '<path d="M-38-26H38V-9q-10 0-10 9t10 9V26H-38V9q10 0 10-9t-10-9ZM-14-10H14M-14 8H6"/>',
  scope: '<path d="M-15-37H15L37-15V15L15 37H-15L-37 15V-15Z"/><text y="13" font-size="36" stroke="none" style="fill:currentColor">NO</text>',
  camera: '<path d="M-38-22H12V22H-38ZM12-6 36-20V20L12 6"/>',
  talk: '<path d="M-36-30H36V16H0L-18 34V16H-36Z"/>',
  estimate: '<circle cy="-8" r="29"/><path d="M-24 36H24L16 20M-24 36-16 20M-12-14q4-10 14-10"/>',
  mail: '<path d="M-38-26H38V26H-38ZM-38-26 0 6 38-26"/>',
  watch: '<circle cy="6" r="33"/><path d="M0 6V-14M0 6 12 14M0-27V-40M-12-40H12M26-22l8-8"/>',
}

// [x, y, icon, label]. The first five are the way to the prize, the rest stay locked.
const NODES = [
  [140, 450, 'mug', 'SHOW UP'],
  [440, 210, 'mic', 'FIND THE|MUTE BUTTON'],
  [770, 430, 'ticket', 'READ THE|TICKET'],
  [1090, 210, 'scope', 'SAY NO|TO SCOPE'],
  [1410, 430, 'watch', ''],
  [440, 660, 'camera', 'CAMERA|ON'],
  [770, 110, 'talk', 'SMALL|TALK'],
  [770, 720, 'estimate', 'ESTIMATES|NEEDS LVL 999'],
  [1090, 660, 'mail', 'INBOX|ZERO'],
]
const LOCKED_ROADS = [[0, 5], [1, 6], [6, 3], [5, 7], [5, 2], [2, 8], [7, 8], [8, 4]]
const LIT = [250, 780, 1310, 1840, 2300]
const BURST = 2400

const hexagon = (r) => `M0 ${-r}L${r * 0.87} ${-r / 2}V${r / 2}L0 ${r}L${-r * 0.87} ${r / 2}V${-r / 2}Z`

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const tall = window.innerHeight > window.innerWidth
  // On a phone the tree stands up and grows from the bottom.
  const place = ([x, y]) => (tall ? [y, 1560 - x] : [x, y])
  const [width, height] = tall ? [900, 1600] : [1600, 900]
  const road = (from, to) => {
    const [[ax, ay], [bx, by]] = [place(NODES[from]), place(NODES[to])]
    return tall ? `M${ax} ${ay}C${ax} ${(ay + by) / 2} ${bx} ${(ay + by) / 2} ${bx} ${by}` : `M${ax} ${ay}C${(ax + bx) / 2} ${ay} ${(ax + bx) / 2} ${by} ${bx} ${by}`
  }
  const size = (i) => (i === 4 ? 104 : 68)
  const node = (i, lit) => {
    const [x, y] = place(NODES[i])
    const [, , icon, label] = NODES[i]
    const color = lit ? '#ffe9a8' : '#a99fd6'
    return `<g transform="translate(${x} ${y})"><g ${lit ? `class="skl-lit skl-lit${i}"` : ''}>
      ${lit ? `<circle r="${size(i) * 1.9}" fill="url(#skl-glow)"/>` : ''}
      <path d="${hexagon(size(i))}" fill="${lit ? '#6a35d9' : '#1d1842'}" stroke="${lit ? '#ffd166' : '#5c5196'}" stroke-width="8" stroke-linejoin="round"/>
      <g transform="scale(${size(i) / 72})" fill="none" color="${color}" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${ICONS[icon]}</g>
      ${label.split('|').map((line, n) => `<text y="${size(i) + 42 + n * 38}" font-size="36" style="fill:${color}" stroke="#0b0820" stroke-width="10" paint-order="stroke">${line}</text>`).join('')}
    </g>${lit ? `<path class="skl-ring skl-ring${i}" d="${hexagon(size(i))}" fill="none" stroke="#fff3c4" stroke-width="8"/>` : ''}</g>`
  }
  const way = [0, 1, 2, 3]
  const [endX, endY] = place(NODES[4])
  const [cx, top] = [width / 2, tall ? 470 : 200]
  const title = tall ? 104 : 160
  const line = [top + 235, top + 235 + title * 0.98, top + (tall ? 480 : 500), top + (tall ? 550 : 570)]

  const { root, move, write } = scene(container, {
    duration,
    background: 'radial-gradient(circle at 25% 20%, #3b1d7a 0, transparent 45%), radial-gradient(circle at 80% 75%, #123a6b 0, transparent 50%), #0b0820',
    svg: `
      <defs>
        <radialGradient id="skl-glow"><stop offset=".3" stop-color="#ffd166" stop-opacity=".6"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>
        <linearGradient id="skl-ray" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-1000"><stop offset="0" stop-color="#ffd166" stop-opacity=".5"/><stop offset="1" stop-color="#9b5de5" stop-opacity="0"/></linearGradient>
      </defs>
      ${Array.from({ length: 110 }, (_, i) => `<circle cx="${((i * 397) % 2000) - 200}" cy="${((i * 611) % 2100) - 250}" r="${1.5 + (i % 3)}" fill="#cfc4ff" opacity="${0.25 + (i % 4) * 0.15}"/>`).join('')}
      <g class="skl-tree" text-anchor="middle" style="transform-origin:${endX}px ${endY}px">
        <g fill="none" stroke="#443b78" stroke-width="10" stroke-dasharray="4 20" stroke-linecap="round">${LOCKED_ROADS.map(([a, b]) => `<path d="${road(a, b)}"/>`).join('')}</g>
        <g fill="none" stroke="#443b78" stroke-width="12">${way.map((i) => `<path d="${road(i, i + 1)}"/>`).join('')}</g>
        ${way.map((i) => `<g class="skl-road${i}" fill="none" stroke-dasharray="1 2" opacity="0"><path pathLength="1" d="${road(i, i + 1)}" stroke="#ffb020" stroke-opacity=".35" stroke-width="34"/><path pathLength="1" d="${road(i, i + 1)}" stroke="#ffe9a8" stroke-width="12"/></g>`).join('')}
        ${NODES.map((_, i) => node(i, false)).join('')}
        ${LIT.map((_, i) => node(i, true)).join('')}
      </g>
      <g class="skl-prize" text-anchor="middle" opacity="0">
        <g transform="translate(${cx} ${top})"><g class="skl-rays">${Array.from({ length: 14 }, (_, i) => `<path d="M0 0-70-1300H70Z" fill="url(#skl-ray)" transform="rotate(${(i * 360) / 14})"/>`).join('')}</g>
          <g class="skl-medal"><circle r="250" fill="url(#skl-glow)"/><path d="${hexagon(150)}" fill="#6a35d9" stroke="#ffd166" stroke-width="14" stroke-linejoin="round"/>
            <g transform="scale(2.1)" fill="none" stroke="#fff3c4" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${ICONS.watch}</g></g></g>
        <g stroke="#150b33" stroke-width="16" stroke-linejoin="round" paint-order="stroke">
          <text x="${cx}" y="${line[0]}" font-size="${tall ? 60 : 64}" letter-spacing="6">SKILL UNLOCKED</text>
          <text class="skl-title" x="${cx}" y="${line[1]}" font-size="${title}" style="fill:#ffd166;transform-box:fill-box;transform-origin:center">SHORT UPDATE</text>
          <text class="skl-name" x="${cx}" y="${line[2]}" font-size="${fitSize(name, 84, width * 0.9)}"></text></g>
        <g transform="translate(${cx - 260} ${line[3] - 25})"><rect width="520" height="64" rx="32" fill="#150b33" stroke="#ffd166" stroke-width="5"/>
          <rect class="skl-fill" x="7" y="7" width="506" height="50" rx="25" fill="#7b3ff2" style="transform-box:fill-box;transform-origin:0 50%"/>
          <text class="skl-level" x="260" y="45" font-size="38">LEVEL 41</text></g>
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${width} ${height}`)
  write('.skl-name', name)

  move('.skl-lit', [{ opacity: 0 }, { opacity: 0 }], { ms: 1 })
  LIT.forEach((at, i) => {
    move(`.skl-lit${i}`, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.25)', offset: 0.45 }, { opacity: 1, transform: 'scale(1)' }], { ms: 320, at })
    move(`.skl-ring${i}`, [{ opacity: 0, transform: 'scale(1)' }, { opacity: 1, transform: 'scale(1)', offset: 0.01 }, { opacity: 0, transform: 'scale(2.4)' }], { ms: 500, at })
    if (i < 4) {
      move(`.skl-road${i}`, [{ opacity: 1 }, { opacity: 1 }], { ms: 1, at: at + 120, fill: 'forwards' })
      move(`.skl-road${i} path`, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { ms: LIT[i + 1] - at - 120, at: at + 120, easing: 'ease-in-out' })
      // One step higher at every node.
      later(() => playChime([392 * 1.19 ** i, 587 * 1.19 ** i], 0.12), at)
    }
  })
  later(() => playRiser(0.5), LIT[3] + 60)

  // The camera dives into the last node, and the prize comes out of it.
  move('.skl-tree', [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], { ms: 320, at: BURST, easing: 'ease-in' })
  move('.skl-prize', [{ opacity: 0 }, { opacity: 1 }], { ms: 160, at: BURST + 180, fill: 'forwards' })
  move('.skl-rays', [{ transform: 'rotate(0deg)' }, { transform: 'rotate(40deg)' }], { ms: duration - BURST, at: BURST, easing: 'linear' })
  move('.skl-medal', [{ transform: 'scale(.2)' }, { transform: 'scale(1.2)', offset: 0.6 }, { transform: 'scale(1)' }], { ms: 420, at: BURST + 180 })
  move('.skl-title', [{ transform: 'scale(1.8)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { ms: 240, at: BURST + 420 })
  move('.skl-fill', [{ transform: 'scaleX(.1)' }, { transform: 'scaleX(1)' }], { ms: 500, at: BURST + 700, easing: 'ease-in' })

  later(() => {
    flash(container, { color: '#ffe9a8', duration: 260 })
    screenShake(container, { duration: 300 })
    playThump()
  }, BURST + 180)
  later(() => {
    playFanfare()
    confettiBurst({ colors: ['#ffd166', '#9b5de5', '#ffffff', '#5cc4ff'] })
  }, BURST + 420)
  later(() => {
    write('.skl-level', 'LEVEL UP! 42')
    playPowerUp()
  }, BURST + 1200)
}
