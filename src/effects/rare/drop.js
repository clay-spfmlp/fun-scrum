// Legendary Drop: an ancient vault opens, and the treasure inside is office equipment.
import { confettiBurst, flash, screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playClink, playFanfare, playRiser, playRumble, playThump } from '../sound'

export const duration = 4800
export const assets = []
export const stage = '#0a0812'

const [KNOCKS, OPEN, CARD, STATS] = [[450, 850], 1250, 1950, 2450]

const LOOT = [
  { item: 'KEYBOARD OF CLARITY', stats: ['+40 to updates under 2 minutes', '+15 to finishing a sentence', '−10 Jira'], lore: '“It has no Reply All key.”' },
  { item: 'KEYBOARD OF SILENCE', stats: ['+50 to being on mute', '+20 to knowing it', '−100% crunching noises'], lore: '“The open office wept with joy.”' },
  { item: 'KEYBOARD OF ENDINGS', stats: ['+60 to closing tickets', '+25 to closing tabs', '−3 follow-up meetings'], lore: '“Its Escape key works on calls.”' },
]

// A keyboard worth guarding: gold case, violet keys, one of them glowing.
const keyboard = `
  <path d="M-190-62H190L214 70H-214Z" fill="#8a5a14"/><path d="M-190-72H190L212 56H-212Z" fill="#ffcf5c"/><path d="M-176-60H176L194 44H-194Z" fill="#3a2207"/>
  ${[0, 1, 2].map((row) => Array.from({ length: 10 }, (_, i) => `<rect x="${-172 - row * 5 + i * (34.6 + row)}" y="${-54 + row * 25}" width="${29 + row}" height="20" rx="4" fill="${row === 1 && i === 9 ? '#fff3b8' : (i + row) % 4 ? '#7b4dff' : '#a98bff'}"/>`).join('')).join('')}
  <rect x="-100" y="21" width="200" height="17" rx="4" fill="#a98bff"/><path d="M0-112 16-92 0-72-16-92Z" fill="#ff5ea8" stroke="#ffcf5c" stroke-width="6"/>`

const half = (side) => `
  <g transform="scale(${side} 1)"><path d="M0-250 120-215 175-110V0H0Z" fill="#2c2842"/><path d="M0-250 120-215 175-110H0Z" fill="#3d3860"/>
  <path d="M0-250 120-215 175-110V0" fill="none" stroke="#6d64a3" stroke-width="8"/><path d="M50-180 110-160 130-105V-45H50Z" fill="#1c192e" stroke="#6d64a3" stroke-width="5"/>
  <path class="drop-rune" d="M75-135 100-110 75-85M100-70H72" fill="none" stroke="#b08cff" stroke-width="8" stroke-linecap="round"/></g>`

export function run(container, { winner } = {}) {
  const name = (winner ?? 'The finder').toUpperCase()
  const loot = LOOT[Math.floor(Math.random() * LOOT.length)]
  // Names are in capitals, wider than fitSize expects, so they get less room than there is.
  // The stage takes the shape of the window: x 0 is the middle, y 0 is the top of the plinth.
  const W = window.innerWidth > window.innerHeight ? 1600 : 860
  const H = (W * window.innerHeight) / window.innerWidth
  const top = -H * 0.74
  const cardY = top + H / 2 - 375
  const pillar = (x) => `<path d="M${x - 60} ${top}H${x + 60}V160H${x - 60}Z" fill="#171329"/><path d="M${x - 60} ${top}h18V160h-18Z" fill="#282145"/><path d="M${x - 80} 130H${x + 80}V170H${x - 80}Z" fill="#282145"/>`

  const { root, move, write } = scene(container, {
    duration,
    background: '#0a0812',
    svg: `
      <defs>
        <radialGradient id="drop-hall"><stop offset="0" stop-color="#3b2a6e"/><stop offset="1" stop-color="#0a0812" stop-opacity="0"/></radialGradient>
        <radialGradient id="drop-halo"><stop offset="0" stop-color="#fff6cf"/><stop offset=".3" stop-color="#ffc53d" stop-opacity=".6"/><stop offset="1" stop-color="#ff8a00" stop-opacity="0"/></radialGradient>
        <linearGradient id="drop-beam"><stop offset="0" stop-color="#ffb21f" stop-opacity="0"/><stop offset=".35" stop-color="#ffc53d" stop-opacity=".8"/><stop offset=".5" stop-color="#fffbe6"/><stop offset=".65" stop-color="#ffc53d" stop-opacity=".8"/><stop offset="1" stop-color="#ffb21f" stop-opacity="0"/></linearGradient>
        <linearGradient id="drop-card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3410"/><stop offset=".45" stop-color="#21162f"/><stop offset="1" stop-color="#120d1f"/></linearGradient>
      </defs>
      <ellipse cy="-160" rx="${W * 0.75}" ry="620" fill="url(#drop-hall)"/>
      ${[-0.42, -0.25, 0.25, 0.42].map((x) => pillar(x * W)).join('')}
      <path d="M${-W} 160H${W}V${H}H${-W}Z" fill="#120f20"/><path d="M${-W} 160H${W}" stroke="#3d3860" stroke-width="6"/>
      <ellipse class="drop-pool" cy="185" rx="560" ry="70" fill="url(#drop-halo)" opacity=".7"/>
      <path d="M-250 0H250L275 50H-275Z" fill="#4b4475"/><path d="M-230 50H230V170H-230Z" fill="#282145"/><path d="M-290 170H290V210H-290Z" fill="#3d3860"/>
      <g class="drop-beam"><path d="M-170 0H170V${top - 100}H-170Z" fill="url(#drop-beam)"/></g>
      <circle class="drop-halo" cy="-120" r="430" fill="url(#drop-halo)" style="transform-box:fill-box;transform-origin:center"/>
      <g class="drop-item"><g transform="translate(0 -110)">${keyboard}</g></g>
      <g class="drop-vault"><g class="drop-left">${half(-1)}</g><g class="drop-right">${half(1)}</g><path class="drop-crack" d="M0-250-14-190 12-140-12-90 10-40 0 0" fill="none" stroke="#ffe9a3" stroke-width="12" stroke-linejoin="round"/></g>
      <g class="drop-motes" fill="#ffe08a">${Array.from({ length: 26 }, (_, i) => `<circle class="drop-m${i % 5}" cx="${((i * 173) % 700) - 350}" cy="0" r="${4 + (i % 4) * 2}"/>`).join('')}</g>
      <path class="drop-shade" d="M${-W} ${top - 50}H${W}V${H}H${-W}Z" fill="#0a0812"/>
      <g class="drop-flip"><g transform="translate(0 ${cardY})" text-anchor="middle">
        <rect x="-375" y="-15" width="750" height="780" rx="38" fill="#ffb21f" opacity=".3"/>
        <rect x="-355" y="5" width="710" height="740" rx="26" fill="url(#drop-card)" stroke="#ffc53d" stroke-width="12"/>
        <rect x="-333" y="27" width="666" height="696" rx="14" fill="none" stroke="#a86a12" stroke-width="4"/>
        <path d="M-150-22H150L175 8 150 38H-150L-175 8Z" fill="#ffc53d"/><text y="22" font-size="38" style="fill:#3a2207">LEGENDARY</text>
        <g transform="translate(0 178) scale(.98)">${keyboard}</g>
        <text class="drop-owner" y="318" font-size="${fitSize(`${name}’S`, 58, 520)}"></text>
        <text class="drop-title" y="378" font-size="${fitSize(loot.item, 58, 620)}" style="fill:#ffc53d"></text>
        <path d="M-280 408H280" stroke="#a86a12" stroke-width="4"/>
        ${loot.stats.map((stat, i) => `<text class="drop-stat${i}" y="${466 + i * 56}" font-size="37" style="fill:${stat.startsWith('−') ? '#ff8fa3' : '#8dffb0'}">${stat}</text>`).join('')}
        <text class="drop-lore" y="668" font-size="32" style="fill:#d9c08a;font-style:italic;font-weight:600">${loot.lore}</text>
      </g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${top} ${W} ${H}`)
  write('.drop-owner', `${name}’S`)
  write('.drop-title', loot.item)

  // Something inside knocks twice, and each knock lets out more light.
  KNOCKS.forEach((at, i) => {
    move('.drop-vault', [{ transform: 'none' }, { transform: `translateY(${-14 - i * 14}px) rotate(${i ? 3 : -2}deg)`, offset: 0.35 }, { transform: 'none' }], { ms: 220, at, fill: 'none' })
    later(() => playThump(), at)
  })
  move('.drop-rune', [{ opacity: 0.25 }, { opacity: 1 }], { ms: OPEN, easing: 'ease-in' })
  move('.drop-crack', [{ opacity: 0 }, { opacity: 0.5, offset: 0.4 }, { opacity: 1 }], { ms: OPEN - KNOCKS[0], at: KNOCKS[0] })
  move('.drop-crack', [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: OPEN, fill: 'forwards' })
  move('.drop-left', [{ transform: 'none' }, { transform: 'translate(-190px, 30px) rotate(-24deg)' }], { ms: 380, at: OPEN, easing: 'cubic-bezier(.1,.8,.3,1)' })
  move('.drop-right', [{ transform: 'none' }, { transform: 'translate(190px, 30px) rotate(24deg)' }], { ms: 380, at: OPEN, easing: 'cubic-bezier(.1,.8,.3,1)' })
  move('.drop-beam', [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1.3)', offset: 0.4 }, { transform: 'scaleX(1)' }], { ms: 420, at: OPEN })
  move('.drop-halo, .drop-pool', [{ opacity: 0 }, { opacity: 0.8 }], { ms: 300, at: OPEN })
  move('.drop-item', [{ opacity: 0, transform: 'translateY(40px) scale(.6)' }, { opacity: 1, offset: 0.15 }, { opacity: 1, transform: 'translateY(-230px) scale(1)' }], { ms: CARD - OPEN, at: OPEN })
  for (let i = 0; i < 5; i++) move(`.drop-m${i}`, [{ opacity: 0, transform: 'none' }, { opacity: 1, offset: 0.2 }, { opacity: 0, transform: `translateY(${top}px)` }], { ms: 1100 + i * 130, at: OPEN + i * 150, repeat: 2 })
  // The keyboard turns edge-on and comes round as its own card.
  move('.drop-item', [{ transform: 'translateY(-230px) scale(1)' }, { transform: 'translateY(-230px) scale(0, 1)' }], { ms: 140, at: CARD, easing: 'ease-in', fill: 'forwards' })
  move('.drop-shade', [{ opacity: 0 }, { opacity: 0.45 }], { ms: 250, at: CARD })
  move('.drop-flip', [{ transform: 'scale(0, 1)' }, { transform: 'scale(1.06, 1)', offset: 0.7 }, { transform: 'none' }], { ms: 320, at: CARD + 140 })
  loot.stats.forEach((_, i) => {
    move(`.drop-stat${i}`, [{ opacity: 0, transform: 'translateX(-60px)' }, { opacity: 1, transform: 'none' }], { ms: 180, at: STATS + i * 280 })
    later(() => playClink(), STATS + i * 280)
  })
  move('.drop-lore', [{ opacity: 0 }, { opacity: 1 }], { ms: 250, at: STATS + 900 })

  playRiser(OPEN / 1000)
  later(() => {
    flash(container, { color: '#ffe9a3', duration: 260 })
    screenShake(container, { duration: 400 })
    playRumble(0.8)
  }, OPEN)
  later(() => {
    confettiBurst({ colors: ['#ffc53d', '#fff3b8', '#a98bff'], particleCount: 120 })
    playFanfare()
  }, CARD + 140)
}
