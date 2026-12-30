// Konami Code: the ten most famous button presses there are, and what they unlock at work.
import { screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playCountdownBlip, playPowerUp } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#1a1040'

const [FIRST, BEAT, UNLOCK] = [220, 112, 1420]
const CODE = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a']
const PRIZES = ['30 EXTRA MINUTES OF FOCUS', '30 EXTRA LIVES THIS SPRINT', 'INFINITE COFFEE', 'ONE SKIPPED MEETING']
const TURN = { up: 0, right: 90, down: 180, left: 270 }
const ARROW = 'M0 -30L30 4H12V30H-12V4H-30Z'

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const [left, top] = [-W / 2, -H / 2]
  const name = `FOR ${(winner || 'Player 1').toUpperCase()}`
  const prize = PRIZES[Math.floor(Math.random() * PRIZES.length)]
  const gap = wide ? 118 : 80
  const codeY = wide ? top + 105 : -H * 0.29
  const textY = wide ? -top - 125 : H * 0.27
  const sign = (key, fill) =>
    TURN[key] === undefined
      ? `<text y="24" text-anchor="middle" font-size="68" style="fill:${fill}">${key.toUpperCase()}</text>`
      : `<path d="${ARROW}" transform="rotate(${TURN[key]})" fill="${fill}"/>`
  const round = (key, x) => `
    <circle cx="${x}" cy="66" r="84" fill="#b9bcc6"/><circle cx="${x}" cy="66" r="68" fill="#2a0710"/>
    <g class="kon-${key}"><circle cx="${x}" cy="60" r="62" fill="url(#kon-red)"/><ellipse cx="${x - 14}" cy="34" rx="34" ry="17" fill="#fff" opacity=".45" transform="rotate(-18 ${x - 14} 34)"/></g>
    <text x="${x + 62}" y="186" text-anchor="middle" font-size="42" style="fill:#e0263c">${key.toUpperCase()}</text>`

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <radialGradient id="kon-sky"><stop offset="0" stop-color="#7a3cff"/><stop offset=".55" stop-color="#3a1a8c"/><stop offset="1" stop-color="#150b38"/></radialGradient>
        <linearGradient id="kon-shell" x2="0" y2="1"><stop offset="0" stop-color="#fbfbfd"/><stop offset=".5" stop-color="#d9dbe3"/><stop offset="1" stop-color="#a9acb9"/></linearGradient>
        <linearGradient id="kon-face" x2=".3" y2="1"><stop offset="0" stop-color="#3b3d49"/><stop offset=".5" stop-color="#1d1e26"/><stop offset="1" stop-color="#101116"/></linearGradient>
        <linearGradient id="kon-cross" x2="0" y2="1"><stop offset="0" stop-color="#565967"/><stop offset="1" stop-color="#23242c"/></linearGradient>
        <radialGradient id="kon-red" cx=".4" cy=".3"><stop offset="0" stop-color="#ff7a7f"/><stop offset=".45" stop-color="#e0162f"/><stop offset="1" stop-color="#8a0518"/></radialGradient>
        <clipPath id="kon-clip"><rect x="-475" y="-140" width="950" height="350" rx="22"/></clipPath>
      </defs>
      <path d="M${-W} ${-H}H${W}V${H}H${-W}Z" fill="url(#kon-sky)"/>
      <g class="kon-rays" fill="#ffd23f">${Array.from({ length: 12 }, (_, i) => `<path d="M0 0L-110 -1400H110Z" transform="rotate(${i * 30})" opacity=".3"/>`).join('')}</g>
      <g transform="translate(0 ${wide ? -38 : 0}) scale(${wide ? 0.98 : 0.79})"><g class="kon-pad">
        <path d="M-60 -230C-60 -330 90 -300 60 -420S200 -700 160 -1500" fill="none" stroke="#0b0720" stroke-width="22"/>
        <rect x="-520" y="-215" width="1040" height="470" rx="44" fill="#00000066" transform="translate(16 30)"/>
        <rect x="-520" y="-200" width="1040" height="470" rx="44" fill="#7d8090"/><rect x="-520" y="-220" width="1040" height="470" rx="44" fill="url(#kon-shell)"/>
        <path d="M-476 -208H476" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
        <rect x="-475" y="-140" width="950" height="350" rx="22" fill="url(#kon-face)"/>
        <text x="300" y="-66" text-anchor="middle" font-size="46" style="fill:#e0263c;font-style:italic">STAND-UP</text>
        ${[-150, -92, 148].map((y) => `<rect x="-110" y="${y === -150 ? -140 : y}" width="225" height="${y === -150 ? 34 : 40}" rx="8" fill="#8b8e9c"/>`).join('')}
        <text x="2" y="-60" text-anchor="middle" font-size="24" style="fill:#e0263c">MUTE&#160;&#160;&#160;UNMUTE</text>
        <rect x="-110" y="-34" width="225" height="150" rx="16" fill="#d9dbe3"/>
        ${[-56, 58].map((x) => `<rect x="${x - 42}" y="24" width="84" height="32" rx="16" fill="#0c0c10"/><rect x="${x - 38}" y="24" width="76" height="24" rx="12" fill="#3f424e"/>`).join('')}
        <g transform="translate(-300 38)">
          <path d="M-56 -148H56V-56H148V56H56V148H-56V56H-148V-56H-56Z" fill="#d9dbe3" stroke="#d9dbe3" stroke-width="12" stroke-linejoin="round"/>
          <g class="kon-cross"><path d="M-46 -138H46V-46H138V46H46V138H-46V46H-138V-46H-46Z" fill="url(#kon-cross)" stroke="#0c0c10" stroke-width="6" stroke-linejoin="round"/>
            <path d="M-40 -132H40M-132 -40H-46M46 -40H132" stroke="#8d91a3" stroke-width="5"/><circle r="30" fill="#1a1b22"/><circle r="30" cy="3" fill="#33353f"/>
            ${Object.keys(TURN).map((key) => `<g transform="rotate(${TURN[key]}) translate(0 -94) scale(.8)"><path d="${ARROW}" fill="#101116"/><path class="kon-${key}" d="${ARROW}" fill="#ffd23f" opacity="0"/></g>`).join('')}</g>
        </g>
        ${round('b', 214)}${round('a', 388)}
        <g clip-path="url(#kon-clip)"><path d="M-475 -140H-120L-330 210H-475Z" fill="#fff" opacity=".06"/><g class="kon-glint"><path d="M-60 -140H60L-90 210H-210Z" fill="#fff" opacity=".35"/></g></g>
      </g></g>
      ${CODE.map((key, i) => `<g transform="translate(${(i - 4.5) * gap} ${codeY}) scale(${wide ? 1.15 : 0.8})"><rect x="-44" y="-44" width="88" height="88" rx="16" fill="#120930" stroke="#6b4fc4" stroke-width="4"/>${sign(key, '#6b4fc4')}
        <g class="kon-lit${i}"><rect x="-44" y="-44" width="88" height="88" rx="16" fill="#ffd23f" stroke="#fff" stroke-width="5"/>${sign(key, '#2a1500')}</g></g>`).join('')}
      <g transform="translate(0 ${textY})" text-anchor="middle"><g class="kon-prize" style="transform-box:fill-box;transform-origin:center">
        <rect x="${-W * 0.47}" y="-92" width="${W * 0.94}" height="206" rx="26" fill="#ffd23f" stroke="#fff" stroke-width="8"/>
        <text y="4" font-size="${fitSize(prize, 92, W * 0.86)}" style="fill:#2a1500">${prize}</text>
        <text class="kon-name" y="84" font-size="${fitSize(name, 64, W * 0.84)}" style="fill:#a3122a"></text>
      </g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${left} ${top} ${W} ${H}`)
  write('.kon-name', name)

  move('.kon-pad', [{ transform: 'translateY(120px) scale(.9)' }, { transform: 'none' }], { ms: 240 })
  move('.kon-rays', [{ opacity: 0, transform: 'rotate(0)' }, { opacity: 1, offset: 0.15 }, { opacity: 1, transform: 'rotate(24deg)' }], { ms: duration - UNLOCK, at: UNLOCK, easing: 'linear' })
  CODE.forEach((key, i) => {
    const at = FIRST + i * BEAT
    move(`.kon-lit${i}`, [{ opacity: 0 }, { opacity: 1 }], { ms: 30, at })
    if (TURN[key] === undefined) move(`.kon-${key}`, [{ transform: 'none' }, { transform: 'translateY(12px)', filter: 'brightness(1.5)', offset: 0.4 }, { transform: 'none' }], { ms: 170, at, fill: 'none' })
    else {
      // The cross tips toward the side that is pressed.
      const [x, y] = { up: [0, -7], down: [0, 7], left: [-7, 0], right: [7, 0] }[key]
      move(`.kon-${key}`, [{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { ms: BEAT, at, fill: 'none' })
      move('.kon-cross', [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { ms: BEAT, at, fill: 'none' })
    }
    later(() => playCountdownBlip({ last: key === 'a' }), at)
  })
  move('.kon-prize', [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1.07)', offset: 0.6 }, { opacity: 1, transform: 'none' }], { ms: 260, at: UNLOCK })
  move('.kon-glint', [{ transform: 'translateX(-500px)' }, { transform: 'translateX(800px)' }], { ms: 700, at: UNLOCK })
  later(() => {
    playPowerUp()
    screenShake(container, { duration: 160 })
  }, UNLOCK)
}
