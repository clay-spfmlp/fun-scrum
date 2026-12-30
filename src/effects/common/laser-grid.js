// Laser Grid: a museum robbery, for the one thing in the office that everybody wants.
import { screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playClink, playSiren, playWhoosh, playZap } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#0b1026'

const [GRAB, LIFT, ALARM] = [870, 960, 1330]
// What is in the case, drawn about 220 wide and standing on y 0.
const LOOT = [
  ['THE GOOD MARKER', 'Still writes', '<g transform="rotate(-14) translate(0 -34)"><rect x="-120" y="-25" width="240" height="50" rx="10" fill="#f7f7fa"/><rect x="-120" y="8" width="240" height="17" rx="8" fill="#b9bfd0"/><path d="M-60-25H30V25H-60Z" fill="#1976f2"/><rect x="38" y="-31" width="98" height="62" rx="12" fill="#1257c4"/><rect x="48" y="-23" width="78" height="13" rx="6" fill="#7fb2ff"/></g>'],
  ['THE LAST CLEAN MUG', 'Washed once, 2021', '<path d="M62-112H92Q126-108 124-66T62-30" fill="none" stroke="#d9dfee" stroke-width="20"/><path d="M-80-150H72V-20Q72 0 50 0H-58Q-80 0-80-20Z" fill="#fff"/><path d="M34-150H72V-20Q72 0 50 0H20Q34-10 34-30Z" fill="#c3cce0"/><ellipse cx="-4" cy="-150" rx="76" ry="15" fill="#8f9ab5"/><path d="M-4-42C-60-78-38-116-4-92C30-116 52-78-4-42Z" fill="#e8192c"/>'],
  ['THE HDMI ADAPTER', 'It works', '<path d="M-150-40Q-90-90-60-52" fill="none" stroke="#3a4160" stroke-width="20" stroke-linecap="round"/><path d="M-172-60h38v40h-38Z" fill="#c9d0e0"/><rect x="-70" y="-96" width="150" height="88" rx="16" fill="#eef1f8"/><rect x="-70" y="-34" width="150" height="26" rx="13" fill="#b9c1d6"/><path d="M80-76h46v40l-10 12H80Z" fill="#c9d0e0"/><path d="M88-62h30v10H88Z" fill="#59617c"/><text x="4" y="-46" font-size="38" text-anchor="middle" style="fill:#3a4160">HDMI</text>'],
]

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const [top, bottom] = [-H * 0.62, H * 0.38]
  const name = (winner || 'You').toUpperCase()
  const [thing, label, art] = LOOT[Math.floor(Math.random() * LOOT.length)]
  const crime = `TOOK ${thing}`
  const title = top + H * (wide ? 0.2 : 0.17)
  const frame = (x) => `<g transform="translate(${x} ${top + H * 0.4})"><rect x="-115" y="-140" width="230" height="280" fill="#b8892f"/><rect x="-98" y="-123" width="196" height="246" fill="#e8c766"/><rect x="-86" y="-111" width="172" height="222" fill="#2c3f66"/>`
  // Each beam starts at a small box on the wall.
  const beams = [[-1, 0.3, 0.86], [-1, 0.55, 0.42], [-1, 0.74, 0.98], [1, 0.36, 0.74], [1, 0.62, 0.9], [1, 0.84, 0.5]].map(([side, a, b]) => [side * (W / 2 - 12), top + H * a, -side * (W / 2 + 40), top + H * b])

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="lzg-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121a3d"/><stop offset="1" stop-color="#31427d"/></linearGradient>
        <linearGradient id="lzg-stone"><stop offset="0" stop-color="#f1eef8"/><stop offset=".6" stop-color="#b9b6cf"/><stop offset="1" stop-color="#77759a"/></linearGradient>
        <linearGradient id="lzg-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6cf" stop-opacity=".6"/><stop offset="1" stop-color="#fff6cf" stop-opacity=".08"/></linearGradient>
        <linearGradient id="lzg-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dff6ff" stop-opacity=".5"/><stop offset=".5" stop-color="#9fd8ff" stop-opacity=".1"/><stop offset="1" stop-color="#dff6ff" stop-opacity=".3"/></linearGradient>
      </defs>
      <path d="M${-W} ${-H}H${W}V${H}H${-W}Z" fill="url(#lzg-wall)"/><path d="M${-W} ${bottom - H * 0.13}H${W}V${H}H${-W}Z" fill="#1a2044"/><path d="M${-W} ${bottom - H * 0.13 - 16}H${W}v16H${-W}Z" fill="#55669f"/>
      ${wide ? `${frame(-560)}<path d="M-86 60Q-40-10 10 50T86 30V111H-86Z" fill="#5b9c6d"/><circle cx="34" cy="-54" r="26" fill="#ffd98a"/></g>${frame(560)}<path d="M-40 90V-20Q-40-60 0-60T40-20V90Z" fill="#d9743c"/><path d="M-8-60V-96M-8-86-40-100M-8-80 30-104" stroke="#6cc04a" stroke-width="12" stroke-linecap="round"/></g>` : ''}
      <path d="M-70 ${top}H70L330 ${bottom - 40}H-330Z" fill="url(#lzg-light)"/>
      <g transform="scale(${wide ? 1.15 : 1.25})">
        <path d="M-190 120H190V170H-190ZM-160 170H160V900H-160Z" fill="url(#lzg-stone)"/><path d="M-190 120H190V132H-190Z" fill="#fff"/>
        <rect x="-138" y="184" width="276" height="${wide ? 84 : 92}" rx="6" fill="#d9b24a"/><g text-anchor="middle"><text y="218" font-size="${fitSize(thing, 32, 235)}" style="fill:#3a2a08">${thing}</text><text y="250" font-size="24" style="fill:#3a2a08">${label}</text></g>
        <path d="M-150 120Q-168 84-134 82H134Q168 84 150 120Z" fill="#a3143a"/><path d="M-134 82H134Q152 84 146 96H-146Q-152 84-134 82Z" fill="#d93464"/>
        <g class="lzg-note"><g transform="translate(0 66) rotate(-7)"><path d="M-58-58H58V34L36 48H-58Z" fill="#ffe14d"/><path d="M58 34L36 48V34Z" fill="#c9a51c"/><text y="14" font-size="52" text-anchor="middle" style="fill:#23315e">IOU</text></g></g>
        <g class="lzg-loot"><g transform="translate(0 84)">${art}</g></g>
        <g class="lzg-claw"><path d="M-3-900H3V-190H-3Z" fill="#c9d0e0"/><rect x="-34" y="-196" width="68" height="44" rx="10" fill="#8d98b8"/><rect x="-26" y="-190" width="52" height="10" rx="5" fill="#e6ebf7"/>
          ${[-1, 1].map((s) => `<g transform="scale(${s} 1)"><path class="lzg-jaw" d="M14-156Q104-130 92-50L58-22" fill="none" stroke="#aab4d0" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('')}</g>
        <g class="lzg-lid"><path d="M-160 120V-170Q-160-186-144-186H144Q160-186 160-170V120Z" fill="url(#lzg-glass)" stroke="#dff6ff" stroke-width="6"/><path d="M-130 60V-140M-108-20V-140" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".7"/></g>
      </g>
      <g class="lzg-beams" stroke-linecap="round">${beams.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#ff1f3d" stroke-width="22" opacity=".28"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#ff2b48" stroke-width="8"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#ffd0d6" stroke-width="3"/><rect x="${x1 - 24}" y="${y1 - 24}" width="48" height="48" rx="8" fill="#0a0d1e" stroke="#6d7aa8" stroke-width="5"/>`).join('')}</g>
      <path class="lzg-red" d="M${-W} ${-H}H${W}V${H}H${-W}Z" fill="#ff0a2b" opacity="0"/>
      <g text-anchor="middle" stroke="#1a0410" stroke-width="26" stroke-linejoin="round" paint-order="stroke">
        <text class="lzg-name" y="${title}" font-size="${fitSize(name, wide ? 170 : 150, W * 0.9)}" style="fill:#ffd23f;transform-box:fill-box;transform-origin:center"></text>
        <text class="lzg-crime" y="${title + (wide ? 118 : 106)}" font-size="${fitSize(crime, 104, W * 0.92)}" style="transform-box:fill-box;transform-origin:center">${crime}</text>
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${top} ${W} ${H}`)
  write('.lzg-name', name)

  const up = (y) => ({ transform: `translateY(${y}px)` })
  move('.lzg-lid', [{ transform: 'none' }, { transform: `translateY(${-H}px)` }], { ms: 380, at: 300, easing: 'ease-in' })
  move('.lzg-claw', [up(-H * 0.7), up(74)], { ms: 260, at: GRAB - 260 })
  move('.lzg-jaw', [{ transform: 'rotate(-16deg)' }, { transform: 'none' }], { ms: 110, at: GRAB })
  move('.lzg-note', [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: LIFT })
  // Slowly, slowly, and then everything goes red.
  move('.lzg-loot', [up(0), up(-60)], { ms: ALARM - LIFT, at: LIFT, easing: 'linear' })
  move('.lzg-claw', [up(74), up(14)], { ms: ALARM - LIFT, at: LIFT, easing: 'linear', fill: 'forwards' })
  move('.lzg-loot', [up(-60), up(-H)], { ms: 260, at: ALARM, easing: 'ease-in', fill: 'forwards' })
  move('.lzg-claw', [up(14), up(14 - H + 60)], { ms: 260, at: ALARM, easing: 'ease-in', fill: 'forwards' })
  // A slow pulse, well under three a second.
  move('.lzg-red', [{ opacity: 0.12 }, { opacity: 0.42 }], { ms: 400, at: ALARM, repeat: 4, alternate: true, easing: 'ease-in-out', fill: 'forwards' })
  move('.lzg-name', [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'none' }], { ms: 190, at: ALARM + 60 })
  move('.lzg-crime', [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'none' }], { ms: 190, at: ALARM + 230 })

  later(() => playWhoosh(0.35), 300)
  later(playClink, GRAB)
  later(() => {
    playZap()
    playSiren(1.3)
    screenShake(container, { duration: 200 })
  }, ALARM)
}
