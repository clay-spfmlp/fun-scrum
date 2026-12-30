// Compile Success: zero errors. The 847 warnings go under the rug, where the build can't see them.
import { confettiBurst } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playFanfare, playThump, playTypewriter, playWhoosh } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#0d1117'

const [SUMMARY, FALL, SWEEP, TUCKED, SHIP] = [480, 830, 1060, 1560, 1650]
const WARNINGS = ['x is never used', 'x might be null', 'x is null', 'please look at x', 'this is not a joke', 'hello?', 'fine, be like that']
const SIGNS = ['Do not lift the rug.', 'The rug passes all tests.', 'Nobody look at the rug.', 'That lump is a feature.']
const MONO = "font-family:Consolas,Menlo,'DejaVu Sans Mono',monospace"

const BROOM = `
  <path d="M8-60 150-560" stroke="#7b4a22" stroke-width="26" stroke-linecap="round"/><path d="M4-64 146-560" stroke="#d99a55" stroke-width="10" stroke-linecap="round"/>
  <path d="M-34-104 52-80 36-36-52-60Z" fill="#c8102e"/>
  <path d="M-52-62 38-36C44 0 34 26 20 44L-112 44C-88 14-66-20-52-62Z" fill="#f0bf55"/>
  <path d="M-34-50-78 40M-14-46-46 40M6-40-14 40M24-36 12 40" stroke="#a8741d" stroke-width="6"/>`

export function run(container, { winner } = {}) {
  const name = (winner || 'you').toUpperCase()
  const sign = SIGNS[Math.floor(Math.random() * SIGNS.length)]
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // The things on a wide screen are laid out 1600 across, and this puts them in the middle.
  const side = wide ? (W - 1600) / 2 : 0
  const floor = H * (wide ? 0.6 : 0.62)
  const size = wide ? 104 : 108
  // Fixed widths, so that the broom knows where the words end whatever the font.
  const width = wide ? 700 : 690
  const from = wide ? { x: 640, y: floor - 60 } : { x: 70, y: floor - 60 }
  const landed = { x: wide ? side + 700 : 150, y: H * (wide ? 0.88 : 0.82) }
  const rug = { x: wide ? side + 350 : 300, y: landed.y + 10, w: wide ? 560 : 470 }
  const small = 0.3
  const hidden = rug.x - (width * small) / 2

  const line = wide ? 58 : 66
  const rows = Math.ceil((floor * 2) / line)
  const log = Array.from({ length: rows }, (_, i) => `<text x="${wide ? 90 : 60}" y="${i * line}" font-size="${wide ? 42 : 44}" style="${MONO};fill:#e3b341;font-weight:700">warning: ${WARNINGS[i % WARNINGS.length]}</text>`).join('')
  const half = rug.w / 2
  const fringe = Array.from({ length: 11 }, (_, i) => `M${-half - 20 + i * 3} ${-60 + i * 13}h-26M${half + 20 - i * 3} ${-60 + i * 13}h26`).join('')
  const badge = wide ? { x: side + 270, y: floor / 2, r: 170 } : { x: W / 2, y: floor * 0.3, r: 200 }
  const text = wide ? { x: side + 1020, y: floor / 2 - 20, room: 1050 } : { x: W / 2, y: floor * 0.67, room: 780 }

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <clipPath id="csx-term"><path d="M0 0H${W}V${floor}H0Z"/></clipPath>
        <linearGradient id="csx-floor" x2="0" y2="1"><stop stop-color="#8c5630"/><stop offset="1" stop-color="#c98750"/></linearGradient>
        <radialGradient id="csx-win" r=".8"><stop stop-color="#2fbf5f"/><stop offset="1" stop-color="#0a5a2a"/></radialGradient>
        <linearGradient id="csx-badge" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#c9f5d6"/></linearGradient>
        <radialGradient id="csx-lump" cx=".45" cy=".2" r=".9"><stop stop-color="#e8536a"/><stop offset="1" stop-color="#8c1730"/></radialGradient>
      </defs>
      <style>.csx-lump{transform-box:fill-box;transform-origin:50% 100%}.csx-badge,.csx-ship{transform-box:fill-box;transform-origin:center}.csx-warn{transform-origin:0 0}</style>
      <path d="M0 ${floor}H${W}V${H}H0Z" fill="url(#csx-floor)"/>
      <path d="${[0.18, 0.42, 0.72].map((f) => `M0 ${floor + (H - floor) * f}H${W}`).join('')}" stroke="#6b3d1f" stroke-width="5" opacity=".6"/>
      <path d="M0 ${floor}H${W}v22H0Z" fill="#e9e2d2"/>
      <g clip-path="url(#csx-term)"><g class="csx-log">${log}</g>
        <path class="csx-sum" d="M0 ${floor - (wide ? 190 : 330)}H${W}V${floor}H0Z" fill="#0d1117"/>
        <text class="csx-sum" x="${wide ? 90 : 70}" y="${wide ? floor - 60 : floor - 190}" font-size="${size}" style="${MONO};fill:#3fdc6f">0 errors,</text></g>
      <g class="csx-win"><path d="M0 0H${W}V${floor}H0Z" fill="url(#csx-win)"/>
        <g class="csx-badge"><circle cx="${badge.x}" cy="${badge.y}" r="${badge.r}" fill="url(#csx-badge)"/><path d="M${badge.x - badge.r * 0.48} ${badge.y + 6}l${badge.r * 0.34} ${badge.r * 0.36} ${badge.r * 0.62}-${badge.r * 0.76}" fill="none" stroke="#12853c" stroke-width="${badge.r * 0.24}" stroke-linecap="round" stroke-linejoin="round"/></g>
        <g class="csx-ship"><text x="${text.x}" y="${text.y}" text-anchor="middle" font-size="${wide ? 190 : 170}">SHIP IT,</text><text class="csx-name" x="${text.x}" y="${text.y + (wide ? 170 : 160)}" text-anchor="middle" font-size="${fitSize(name, 140, text.room)}" style="fill:#ffe27a"></text></g></g>
      <g class="csx-warn"><text class="csx-sum" font-size="${size}" textLength="${width}" lengthAdjust="spacingAndGlyphs" style="${MONO};fill:#ffd23f;stroke:#4a2a10;stroke-width:10px;paint-order:stroke">847 warnings</text></g>
      <g transform="translate(${rug.x} ${rug.y})">
        <path d="${fringe}" stroke="#f4dfb0" stroke-width="7" stroke-linecap="round"/>
        <path d="M${-half - 20}-66H${half + 20}L${half - 16} 78H${-half + 16}Z" fill="#a51f3b"/>
        <path d="M${-half + 14}-46H${half - 14}L${half - 40} 58H${-half + 40}Z" fill="none" stroke="#f3c04b" stroke-width="10"/>
        <path d="M${-half + 60}-26H${half - 60}L${half - 76} 38H${-half + 76}Z" fill="#7c1430"/>
        <g class="csx-lump"><path d="M-190 34C-140 20-128-104-60-116C-30-142 34-140 62-108C124-100 140 18 190 34C100 50-100 50-190 34Z" fill="url(#csx-lump)"/><path d="M-120-6C-70-24 70-24 122-6" fill="none" stroke="#f3c04b" stroke-width="10"/><path d="M-46-92C-20-112 14-112 34-96" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".4"/></g>
      </g>
      <g class="csx-broom">${BROOM}</g>
      <text class="csx-sign" x="${wide ? side + 1110 : W / 2}" y="${wide ? H * 0.84 : H * 0.94}" text-anchor="middle" font-size="${wide ? 66 : 58}" style="stroke:#4a2a10;stroke-width:14px;paint-order:stroke">${sign}</text>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.csx-name', name)

  const at = (x, y, rest = '') => ({ transform: `translate(${x}px,${y}px) ${rest}` })
  move('.csx-log', [at(0, 40), at(0, floor - rows * line)], { ms: SUMMARY, easing: 'linear' })
  move('.csx-sum', [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: SUMMARY })
  move('.csx-warn', [at(from.x, from.y), at(landed.x, landed.y)], { ms: 200, at: FALL, easing: 'ease-in' })
  move('.csx-warn', [at(landed.x, landed.y), at(hidden, landed.y, `scale(${small})`)], { ms: TUCKED - SWEEP, at: SWEEP, easing: 'linear', fill: 'forwards' })
  move('.csx-warn', [{ opacity: 1 }, { opacity: 0 }], { ms: 1, at: TUCKED, fill: 'forwards' })
  // The broom stays at the last letter: both move in a straight line at the same speed.
  move('.csx-broom', [at(W + 200, landed.y - 30), at(landed.x + width + 70, landed.y - 30)], { ms: SWEEP - FALL, at: FALL })
  move('.csx-broom', [at(landed.x + width + 70, landed.y - 30), at(hidden + width * small + 90, landed.y - 30)], { ms: TUCKED - SWEEP, at: SWEEP, easing: 'linear', fill: 'forwards' })
  move('.csx-broom', [at(hidden + width * small + 90, landed.y - 30), at(W + 300, landed.y - 30)], { ms: 260, at: TUCKED + 40, easing: 'ease-in', fill: 'forwards' })
  move('.csx-lump', [{ transform: 'scale(.6,0)' }, { transform: 'scale(1,1.25)', offset: 0.6 }, { transform: 'none' }], { ms: 260, at: TUCKED - 110 })
  // It is not happy in there.
  move('.csx-lump', [{ transform: 'none' }, { transform: 'scale(1.05,.86) skewX(6deg)' }, { transform: 'scale(.97,1.1) skewX(-6deg)' }, { transform: 'none' }], { ms: 360, at: 2150, fill: 'none' })
  move('.csx-win', [{ opacity: 0 }, { opacity: 1 }], { ms: 90, at: SHIP })
  move('.csx-badge', [{ transform: 'scale(0) rotate(-40deg)' }, { transform: 'scale(1.15)', offset: 0.65 }, { transform: 'none' }], { ms: 280, at: SHIP })
  move('.csx-ship', [{ transform: 'scale(1.5)' }, { transform: 'none' }], { ms: 200, at: SHIP })
  move('.csx-sign', [{ opacity: 0 }, { opacity: 1 }], { ms: 120, at: SHIP + 250 })

  playTypewriter(SUMMARY / 1000)
  later(playThump, FALL + 190)
  later(() => playWhoosh((TUCKED - SWEEP) / 1000), SWEEP)
  later(() => {
    playFanfare()
    confettiBurst({ colors: ['#3fdc6f', '#ffe27a', '#ffffff'], particleCount: 90 })
  }, SHIP)
}
