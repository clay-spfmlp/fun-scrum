// Searchlight: everybody hides from the next turn. The box in the middle is just a box.
import { screenShake } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playDunDunDun, playSqueak, playWhoosh, playZap } from '../sound'

export const duration = 3800
export const assets = []
export const stage = '#05060f'

const FOUND = 2150

const eyes = (id, x, y, size = 1) =>
  `<g transform="translate(${x} ${y}) scale(${size})"><g class="spz-eyes spz-eyes-${id}" style="transform-box:fill-box;transform-origin:center"><ellipse cx="-24" rx="19" ry="23" fill="#fffbe0"/><ellipse cx="24" rx="19" ry="23" fill="#fffbe0"/><circle cx="-20" cy="3" r="9" fill="#111"/><circle cx="28" cy="3" r="9" fill="#111"/></g></g>`
const bubble = (id, x, y, text) => {
  const width = text.length * 31 + 56
  return `<g class="spz-say-${id}" opacity="0"><g transform="translate(${x} ${y})"><path d="M-22 34 0 78 26 34Z" fill="#fff"/><rect x="${-width / 2}" y="-44" width="${width}" height="84" rx="30" fill="#fff"/><text y="15" font-size="46" text-anchor="middle" style="fill:#15182b">${text}</text></g></g>`
}

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // x 0 is the middle and y 0 is the floor line.
  const top = -H * 0.76
  const side = wide ? 540 : 280
  const vent = { x: wide ? 330 : 170, y: top + H * (wide ? 0.29 : 0.3) }
  const name = (winner || 'You').toUpperCase()
  const title = wide ? 150 : 124

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <pattern id="spz-brick" width="160" height="96" patternUnits="userSpaceOnUse"><path d="M0 0H160V96H0Z" fill="#5d2f2b"/><path d="M4 4H156V44H4Z" fill="#b8604c"/><path d="M0 52H76V92H0ZM84 52H160V92H84Z" fill="#a85443"/><path d="M4 4H156V11H4ZM0 52H76V59H0ZM84 52H160V59H84Z" fill="#d98a70"/></pattern>
        <radialGradient id="spz-dark" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="240"><stop offset=".72" stop-color="#05060f" stop-opacity="0"/><stop offset="1" stop-color="#05060f" stop-opacity=".87"/></radialGradient>
        <linearGradient id="spz-beam" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="0"><stop offset="0" stop-color="#fff6c8" stop-opacity=".5"/><stop offset="1" stop-color="#fff6c8" stop-opacity=".1"/></linearGradient>
      </defs>
      <path d="M${-W} ${top - 50}H${W}V0H${-W}Z" fill="url(#spz-brick)"/>
      <path d="M${-W} 0H${W}V${H}H${-W}Z" fill="#6f7488"/><path d="M${-W}-26H${W}V8H${-W}Z" fill="#3d4256"/>
      <g transform="translate(${vent.x} ${vent.y})"><rect x="-125" y="-78" width="250" height="156" rx="10" fill="#aab2c8"/><rect x="-106" y="-60" width="212" height="120" fill="#10121f"/></g>
      ${eyes('vent', vent.x, vent.y)}
      <g transform="translate(${vent.x} ${vent.y})" fill="#8d96b0">${[-52, -20, 12, 44].map((y) => `<path d="M-106 ${y}H106v9H-106Z"/>`).join('')}</g>
      <g transform="translate(${side} 60)"><rect x="-115" y="-400" width="230" height="400" rx="8" fill="#6d7d8f"/><path d="M-98-262H98V-142H-98ZM-98-128H98V-14H-98Z" fill="#8a9bad"/><path d="M-30-212H30v14H-30ZM-30-82H30v14H-30Z" fill="#46525f"/><path d="M-98-384H98V-290H-98Z" fill="#10121f"/></g>
      ${eyes('drawer', side, -278)}
      <g transform="translate(${side} 60)"><path d="M-112-306H112V-216H-112Z" fill="#9fb0c2"/><path d="M-34-276H34v16H-34Z" fill="#46525f"/></g>
      ${eyes('plant', -side, -190)}
      <g transform="translate(${-side} 60)"><g fill="#2f9e55" stroke="#1c6b39" stroke-width="5">${[-78, -48, -20, 14, 42, 74].map((a) => `<path d="M0-120Q-52-240 0-390Q52-240 0-120Z" transform="rotate(${a} 0 -120)"/>`).join('')}</g><path d="M-86-140H86L62 0H-62Z" fill="#d9743c"/><path d="M-98-168H98V-126H-98Z" fill="#ef8d52"/></g>
      <g transform="translate(0 90)">
        <g class="spz-box"><path d="M-160-230H160V0H-160Z" fill="#c99556"/><path d="M-160-230H160V-196H-160Z" fill="#e3b577"/><path d="M-26-230H26V-150H-26Z" fill="#f2d9a4"/><rect x="-78" y="-142" width="156" height="66" rx="30" fill="#1a120a"/>${eyes('box', 0, -109, 0.95)}<text y="-26" font-size="38" text-anchor="middle" style="fill:#6b4218">JUST A BOX</text></g>
      </g>
      <path class="spz-dark" d="M-4000-4000H4000V4000H-4000Z" fill="url(#spz-dark)"/>
      <path class="spz-beam" fill="url(#spz-beam)"/>
      <g class="spz-glow">${eyes('plant', -side, -190)}${eyes('drawer', side, -278)}</g>
      ${bubble('plant', -side + (wide ? 0 : 20), -330, 'NOT ME')}
      ${bubble('vent', vent.x + (wide ? 0 : 20), vent.y - 140, 'ON MUTE')}
      ${bubble('drawer', side - (wide ? 0 : 60), -420, 'CAMERA OFF')}
      <g class="spz-alert" style="transform-box:fill-box;transform-origin:50% 100%"><path d="M-20-292H20L12-196H-12ZM-14-184H14V-158H-14Z" fill="#ff2e2e" stroke="#fff" stroke-width="8" paint-order="stroke"/></g>
      <g text-anchor="middle" stroke="#05060f" stroke-width="22" stroke-linejoin="round" paint-order="stroke">
        <text class="spz-found" y="${top + H * (wide ? 0.21 : 0.2)}" font-size="${title}" style="transform-box:fill-box;transform-origin:center">FOUND YOU</text>
        <text class="spz-name" y="${top + H * (wide ? 0.21 : 0.2) + title * 0.95}" font-size="${fitSize(name, title * 0.95, W * 0.9)}" style="fill:#ffd166"></text>
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${top} ${W} ${H}`)
  write('.spz-name', name)

  // Where the light points: [ms, x, y]. It passes the box twice before it thinks again.
  const path = [
    [0, -side - 420, -330], [330, -side, -220], [700, -side, -220], [900, vent.x, vent.y], [1200, vent.x, vent.y],
    [1360, side, -260], [1660, side, -260], [1900, -side * 0.62, -90], [2020, -side * 0.62, -90], [FOUND, 0, -20], [duration, 0, -20],
  ]
  const [dark, beam] = [root.querySelector('.spz-dark'), root.querySelector('.spz-beam')]
  const aim = (t) => {
    const next = Math.max(1, path.findIndex(([at]) => at >= t))
    const [[t0, x0, y0], [t1, x1, y1]] = [path[next - 1], path[next]]
    const part = Math.min(1, (t - t0) / (t1 - t0))
    const ease = part * part * (3 - 2 * part)
    const [x, y] = [x0 + (x1 - x0) * ease, y0 + (y1 - y0) * ease]
    // Once it has its answer the light opens up.
    const size = 1 + 0.35 * Math.min(1, Math.max(0, (t - FOUND) / 200))
    dark.setAttribute('transform', `translate(${x} ${y}) scale(${size})`)
    const lamp = -W * 0.42
    const angle = Math.atan2(y - top + 60, x - lamp)
    const [dx, dy] = [Math.sin(angle) * 195 * size, -Math.cos(angle) * 195 * size]
    beam.setAttribute('d', `M${lamp} ${top - 60}L${x + dx} ${y + dy}A${195 * size} ${195 * size} 0 0 1 ${x - dx} ${y - dy}Z`)
  }

  // Eyes shut the moment the light arrives: if I can't see you, you can't see me.
  for (const [id, from, to] of [['plant', 300, 740], ['vent', 860, 1230], ['drawer', 1330, 1700]]) {
    move(`.spz-eyes-${id}`, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)' }], { ms: 70, at: from })
    move(`.spz-eyes-${id}`, [{ transform: 'scaleY(.08)' }, { transform: 'scaleY(1)' }], { ms: 90, at: to + 60, fill: 'forwards' })
    move(`.spz-say-${id}`, [{ opacity: 0 }, { opacity: 1 }], { ms: 60, at: from + 20, fill: 'forwards' })
    move(`.spz-say-${id}`, [{ opacity: 1 }, { opacity: 0 }], { ms: 80, at: to + 40, fill: 'forwards' })
    later(playSqueak, from + 20)
  }
  move('.spz-eyes-box', [{ transform: 'scaleY(.08)' }, { transform: 'scaleY(1.15)' }], { ms: 90, at: FOUND })
  move('.spz-box', [{ transform: 'none' }, { transform: 'translateY(-46px)', offset: 0.4 }, { transform: 'none' }], { ms: 240, at: FOUND })
  move('.spz-alert', [{ transform: 'scale(0)' }, { transform: 'scale(1.4)', offset: 0.6 }, { transform: 'scale(1)' }], { ms: 200, at: FOUND })
  move('.spz-found', [{ opacity: 0, transform: 'scale(1.8)' }, { opacity: 1, transform: 'none' }], { ms: 200, at: FOUND + 170 })
  move('.spz-name', [{ opacity: 0 }, { opacity: 1 }], { ms: 140, at: FOUND + 330 })
  for (const at of [80, 720, 1210, 1690]) later(() => playWhoosh(0.25), at)
  later(playZap, FOUND)
  later(() => {
    playDunDunDun()
    screenShake(container, { duration: 200 })
  }, FOUND + 170)

  if (prefersReducedMotion()) return aim(duration)
  const start = performance.now()
  const frame = () => {
    if (!root.isConnected) return
    aim(Math.min(duration, performance.now() - start))
    requestAnimationFrame(frame)
  }
  frame()
}
