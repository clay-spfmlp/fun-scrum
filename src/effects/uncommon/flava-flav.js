// Yeah Boy: a wall of speakers, a clock the size of a door, and it says nine o'clock.
import { later } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playClink, playSample } from '../sound'

const CLIP = '/images/flava-flav-yeah-boy.gif'
const VOICE = '/sounds/flava-flav-yeah-boy.mp3'

export const duration = 3700
export const assets = [CLIP, VOICE]
export const stage = '#2a1503'

// "Yeah" is 0.15s into the sound file and "boy" 0.35s after it.
const SOUND = 750
const [YEAH, BOY, NAME] = [SOUND + 150, SOUND + 480, SOUND + 1000]

// The clip is 250x177 with a caption burned in along the bottom, which the frame hides.
const SHOWN = 0.77

const shine = (id, x2, y2, dark) =>
  `<linearGradient id="${id}" x2="${x2}" y2="${y2}"><stop stop-color="#fff3b0"/><stop offset=".3" stop-color="#f2b632"/><stop offset=".55" stop-color="${dark}"/><stop offset=".75" stop-color="#ffd75e"/><stop offset="1" stop-color="#a86b10"/></linearGradient>`

const speaker = `<pattern id="flv-wall" width="320" height="320" patternUnits="userSpaceOnUse"><path d="M0 0H320V320H0Z" fill="#150a02"/><rect x="8" y="8" width="304" height="304" rx="14" fill="#33200c" stroke="#6b4413" stroke-width="3"/><circle cx="160" cy="160" r="132" fill="#1a0e04" stroke="#d8992a" stroke-width="9"/><circle cx="160" cy="160" r="104" fill="none" stroke="#5a3a12" stroke-width="5"/><circle cx="160" cy="160" r="78" fill="none" stroke="#5a3a12" stroke-width="5"/><circle cx="160" cy="160" r="46" fill="#a86b10"/><circle cx="148" cy="146" r="20" fill="#f2c55a"/><path d="M30 30h.1M290 30h.1M30 290h.1M290 290h.1" stroke="#d8992a" stroke-width="16" stroke-linecap="round"/></pattern>`

// Drawn around its own middle. The chain runs up to a point above the screen.
const clock = (r, up) => {
  const chain = (side) => {
    const path = `M${side * r * 0.75} ${-r * 0.8}L${side * r * 0.45} ${-up}`
    return `<path d="${path}" stroke="#4a2c06" stroke-width="40" stroke-dasharray="30 26" stroke-linecap="round"/><path d="${path}" stroke="#f7c548" stroke-width="28" stroke-dasharray="30 26" stroke-linecap="round"/><path d="${path}" stroke="#fff0a8" stroke-width="9" stroke-dasharray="26 30"/>`
  }
  const ticks = Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M0 ${-r * 0.93}V${-r * 0.82}" stroke="#17120a" stroke-width="${i % 3 ? 7 : 15}"/>`).join('')
  const digits = [['12', 0, -0.52], ['3', 0.62, 0.13], ['6', 0, 0.78], ['9', -0.62, 0.13]]
    .map(([n, x, y]) => `<text x="${x * r}" y="${y * r}" text-anchor="middle" font-size="${r * 0.38}" style="fill:#17120a">${n}</text>`)
    .join('')
  return `${chain(-1)}${chain(1)}<circle r="${r * 1.2}" fill="#4a2c06"/><circle r="${r * 1.17}" fill="url(#flv-gold)"/><circle r="${r * 1.02}" fill="#5e3a08"/><circle r="${r * 0.98}" fill="#fffdf2"/>${ticks}${digits}
    <path d="M0 ${r * 0.1}V${-r * 0.5}" transform="rotate(-90)" stroke="#17120a" stroke-width="22" stroke-linecap="round"/>
    <g class="flv-minute"><path d="M0 ${r * 0.12}V${-r * 0.76}" stroke="#d3202a" stroke-width="15" stroke-linecap="round"/></g><circle r="20" fill="#17120a"/>`
}

export function run(container, { winner } = {}) {
  const name = (winner || 'Our winner').toUpperCase()
  const tall = window.innerHeight > window.innerWidth
  // Where things go on each shape of screen.
  const at = tall
    ? { box: '0 0 860 1500', clip: [40, 70, 780], clock: [430, 860, 195], shout: [430, 1250, 104], words: [430, 1350, 800] }
    : { box: '-160 -60 1920 1040', clip: [70, 60, 920], clock: [1312, 400, 208], shout: [800, 752, 180], words: [800, 850, 1500] }
  const [x, y, w] = at.clip
  const h = (w / 250) * 177
  const seen = h * SHOWN
  const [cx, cy, r] = at.clock
  const [sx, sy, size] = at.shout
  const [wx, wy, room] = at.words
  const line = `${name} KNOWS WHAT TIME IT IS`
  // A phone needs two lines for that.
  const lines = tall ? [name, 'KNOWS WHAT TIME IT IS'] : [line]

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `<defs>${shine('flv-gold', 1, 1, '#8f5a0c')}${shine('flv-type', 0, 1, '#e08a12')}${speaker}
        <radialGradient id="flv-glow"><stop stop-color="#ffc23d" stop-opacity=".62"/><stop offset="1" stop-color="#2a1503" stop-opacity="0"/></radialGradient>
        <clipPath id="flv-crop"><path d="M${x} ${y}h${w}v${seen}h${-w}Z"/></clipPath></defs>
      <path d="M-1600 -1600H3200V3200H-1600Z" fill="url(#flv-wall)"/>
      <ellipse class="flv-beat" cx="${sx}" cy="${tall ? 700 : 420}" rx="${tall ? 900 : 1200}" ry="${tall ? 1000 : 700}" fill="url(#flv-glow)"/>
      <g transform="translate(${cx} -120)"><g class="flv-swing"><g transform="translate(0 ${cy + 120})">${clock(r, cy + 400)}</g></g></g>
      <g class="flv-clip" style="transform-box:fill-box;transform-origin:center"><rect x="${x - 22}" y="${y - 22}" width="${w + 44}" height="${seen + 44}" rx="16" fill="url(#flv-gold)" stroke="#4a2c06" stroke-width="5"/>
        <g clip-path="url(#flv-crop)"><image href="${CLIP}" x="${x}" y="${y}" width="${w}" height="${h}"/></g></g>
      <g font-size="${size}" text-anchor="middle" style="paint-order:stroke" stroke="#2a1503" stroke-width="24" stroke-linejoin="round">
        <text x="${sx}" y="${sy}" style="fill:url(#flv-type);paint-order:stroke">${['YEAH ', 'BOY', 'E', 'E', 'E!'].map((part) => `<tspan class="flv-part" visibility="hidden">${part}</tspan>`).join('')}</text>
        ${lines.map((text, i) => `<text class="flv-line flv-line${i}" x="${wx}" y="${wy + i * 80}" font-size="${fitSize(text, 68, room)}" stroke-width="14" style="paint-order:stroke"></text>`).join('')}</g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', at.box)
  lines.forEach((text, i) => write(`.flv-line${i}`, text))

  move('.flv-swing', [{ transform: 'translateY(-900px) rotate(16deg)' }, { transform: 'rotate(11deg)' }], { ms: 380, easing: 'ease-in' })
  const swing = tall ? 6 : 4
  move('.flv-swing', [{ transform: `rotate(${swing}deg)` }, { transform: `rotate(${-swing}deg)` }, { transform: 'rotate(0deg)' }], { ms: 1, at: 380 })
  move('.flv-swing', [{ transform: `rotate(${swing}deg)` }, { transform: `rotate(${-swing}deg)` }], { ms: 620, at: 380, repeat: 6, alternate: true, easing: 'ease-in-out', fill: 'none' })
  move('.flv-minute', [{ transform: 'rotate(-150deg)' }, { transform: 'none' }], { ms: 480, at: 260, easing: 'cubic-bezier(.3,1.5,.6,1)' })
  move('.flv-clip', [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { ms: 260, at: SOUND - 150, easing: 'cubic-bezier(.2,1.5,.5,1)' })
  move('.flv-beat', [{ opacity: 0.45 }, { opacity: 1 }], { ms: 310, repeat: 11, alternate: true })
  move('.flv-line', [{ opacity: 0 }, { opacity: 1 }], { ms: 90, at: NAME })
  // As long as he holds it.
  root.querySelectorAll('.flv-part').forEach((part, i) => later(() => part.setAttribute('visibility', 'visible'), i ? BOY + (i - 1) * 130 : YEAH))

  later(playClink, 380)
  later(() => playSample(VOICE), SOUND)
}
