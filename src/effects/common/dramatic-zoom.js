// Dramatic Zoom: a soap opera about a coffee mug. Three hard zooms, and the mug is empty.
import { flash } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playDunDunDun } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#0d0a14'

// playDunDunDun hits at 0, 340 and 720 ms.
const START = 250
const DUNS = [START, START + 340, START + 720]

// [what is printed at the bottom of the mug, the subtitle]
const REVEALS = [
  ['404', () => '“Coffee... not found.”'],
  ['NULL', (name) => `“Who was the last to touch it, ${name}?”`],
  ['EMPTY', (name) => `“It was full when ${name} sat down.”`],
  ['LOL', () => '“And the stand-up... had only just begun.”'],
]

export function run(container, { winner } = {}) {
  const name = winner || 'you'
  const [print, line] = REVEALS[Math.floor(Math.random() * REVEALS.length)]
  const subtitle = line(name)
  const label = (winner || 'You').toUpperCase()
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const bar = H * (wide ? 0.1 : 0.16)
  const [cx, desk] = [W / 2, H * 0.72]
  // The mug: its opening is an ellipse at the origin, and it stands on the desk.
  const blinds = Array.from({ length: 11 }, (_, i) => `<path d="M-330 ${-460 + i * 40}H330v24H-330Z"/>`).join('')

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="dzoom-wall" x1="0" x2="1"><stop offset="0" stop-color="#2a1626"/><stop offset=".5" stop-color="#6b2f3a"/><stop offset="1" stop-color="#1d1020"/></linearGradient>
        <linearGradient id="dzoom-desk" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8a4b2a"/><stop offset="1" stop-color="#2c130c"/></linearGradient>
        <linearGradient id="dzoom-mug" x1="0" x2="1"><stop offset="0" stop-color="#fff6e4"/><stop offset=".45" stop-color="#f3e2c4"/><stop offset="1" stop-color="#8d6a55"/></linearGradient>
        <linearGradient id="dzoom-in" x1="0" x2="1"><stop offset="0" stop-color="#8a6b58"/><stop offset=".6" stop-color="#d9c4a4"/><stop offset="1" stop-color="#f7e9cf"/></linearGradient>
        <radialGradient id="dzoom-lamp"><stop offset="0" stop-color="#ffc98a" stop-opacity=".65"/><stop offset="1" stop-color="#ffc98a" stop-opacity="0"/></radialGradient>
        <radialGradient id="dzoom-edge" r=".75"><stop offset=".45" stop-opacity="0"/><stop offset="1" stop-opacity=".85"/></radialGradient>
        <clipPath id="dzoom-hole"><ellipse rx="150" ry="70"/></clipPath>
      </defs>
      <g class="dzoom-world" style="transform-origin:${cx}px ${desk - 170}px">
        <path d="M-900-600H${W + 900}V${desk}H-900Z" fill="url(#dzoom-wall)"/>
        <g transform="translate(${cx} ${desk - 130})"><path d="M-350-480H350V-20H-350Z" fill="#160b16"/><path d="M-330-460H330V-40H-330Z" fill="#33507f"/><path class="dzoom-bolt" d="M120-450 40-300H100L10-130 190-330H120L190-450Z" fill="#eaf4ff"/><g fill="#c98f63" opacity=".85">${blinds}</g></g>
        <path d="M-900 ${desk - 30}H${W + 900}V${H + 900}H-900Z" fill="url(#dzoom-desk)"/>
        <ellipse cx="${cx}" cy="${desk - 60}" rx="640" ry="420" fill="url(#dzoom-lamp)"/>
        <g transform="translate(${cx} ${desk - 170})">
          <ellipse cx="50" cy="222" rx="230" ry="42" opacity=".5"/>
          <path d="M140 50C260 30 270 190 128 180" fill="none" stroke="#a98a70" stroke-width="34"/>
          <path d="M-150 0C-150 90-140 170-124 206Q0 262 124 206C140 170 150 90 150 0Z" fill="url(#dzoom-mug)"/>
          <text class="dzoom-label" y="165" font-size="${fitSize(label, 58, 260)}" text-anchor="middle" style="fill:#a3272f"></text>
          <ellipse rx="150" ry="70" fill="url(#dzoom-in)"/>
          <g clip-path="url(#dzoom-hole)">
            <ellipse cy="46" rx="128" ry="62" fill="#e8d5b5"/><ellipse cy="46" rx="121" ry="57" fill="none" stroke="#5a2f1a" stroke-width="7" opacity=".85"/><ellipse cx="5" cy="44" rx="112" ry="51" fill="none" stroke="#7a4527" stroke-width="3" stroke-dasharray="90 26 40 14" opacity=".7"/>
            <path d="M96-52Q104-20 99 8" fill="none" stroke="#5a2f1a" stroke-width="6" stroke-linecap="round"/><ellipse cx="99" cy="11" rx="6" ry="8" fill="#5a2f1a"/>
            <g transform="translate(0 50) scale(1 .62)"><text class="dzoom-print" font-size="${fitSize(print, 74, 180)}" text-anchor="middle" style="fill:#a3272f"></text></g>
            <ellipse class="dzoom-dark" rx="150" ry="70" fill="#1c0d10"/>
          </g>
          <ellipse rx="150" ry="70" fill="none" stroke="#fffaf0" stroke-width="11"/>
        </g>
      </g>
      <path d="M0 0H${W}V${H}H0Z" fill="url(#dzoom-edge)"/>
      <path d="M-99-200H${W + 99}V${bar}H-99ZM-99 ${H - bar}H${W + 99}V${H + 200}H-99Z" fill="#000"/>
      <g class="dzoom-line"><text x="${W / 2}" y="${H - bar * (wide ? 0.32 : 0.55)}" font-size="${fitSize(subtitle, wide ? 52 : 46, W * 1.15)}" text-anchor="middle" style="fill:#ffe9a8;font-weight:600;font-style:italic"></text></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.dzoom-label', label)
  write('.dzoom-print', print)
  write('.dzoom-line text', subtitle)

  // Closer on every "dun", with the mug's opening coming to the middle of the screen, then a slow creep.
  const lift = H / 2 - (desk - 170)
  const shots = [
    [1, 0],
    [wide ? 1.35 : 1.2, wide ? -50 : lift * 0.4],
    [wide ? 2.1 : 1.75, wide ? -110 : lift * 0.7],
    [wide ? 4.1 : 2.6, lift - (wide ? 60 : 40)],
  ].map(([scale, y]) => ({ transform: `translateY(${y}px) scale(${scale})` }))
  DUNS.forEach((at, i) => {
    move('.dzoom-world', [shots[i], shots[i + 1]], { ms: 90, at, fill: i ? 'forwards' : 'both' })
    later(() => flash(container, { color: '#dbe8ff', duration: 160 }), at)
  })
  move('.dzoom-world', [shots[3], { transform: `translateY(${lift - (wide ? 70 : 45)}px) scale(${wide ? 4.5 : 2.8})` }], { ms: duration - DUNS[2] - 90, at: DUNS[2] + 90, easing: 'linear', fill: 'forwards' })
  // Too dark to see inside until the last one.
  move('.dzoom-dark', [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: DUNS[2] })
  move('.dzoom-bolt', [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0 }], { ms: 700, at: START })
  move('.dzoom-line', [{ opacity: 0 }, { opacity: 1 }], { ms: 150, at: DUNS[2] + 200 })
  later(playDunDunDun, START)
}
