// Portal: a bug ticket falls through the floor and out of the ceiling, reopened every time, until somebody closes it.
import { confettiBurst } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playPowerUp, playRiser, playThump, playWhoosh, playZap } from '../sound'

export const duration = 3800
export const assets = []
export const stage = '#dfe6ec'

const [DROP, LAND] = [300, 2450]
const LOOPS = 14
const BOX = 170

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const reduced = prefersReducedMotion()
  // The room: a back wall, and the other four sides opening towards us.
  const [wallX, wallTop, wallBottom] = [W * 0.34, -H * 0.3, H * 0.22]
  const [ceiling, floor] = [-H * 0.4, H * 0.36]
  const button = floor - 46
  const corner = (x, y) => `${(x * W) / 2} ${(y * H) / 2}`
  const inner = (x, y) => `${x * wallX} ${y < 0 ? wallTop : wallBottom}`
  const plane = (a, b, fill) => `<path d="M${corner(...a)}L${corner(...b)}L${inner(...b)}L${inner(...a)}Z" fill="${fill}"/>`
  const seams = [-1, -0.6, -0.2, 0.2, 0.6, 1]
    .map((x) => `M${x * W * 0.5} ${-H / 2}L${x * wallX} ${wallTop}V${wallBottom}L${x * W * 0.5} ${H / 2}`)
    .concat([0.25, 0.5, 0.75].map((y) => {
      const [back, front] = [wallTop + (wallBottom - wallTop) * y, H * (y - 0.5)]
      return `M${-W / 2} ${front}L${-wallX} ${back}H${wallX}L${W / 2} ${front}`
    }))
    .join('')
  const hole = (id, y, color, light) => `
    <g transform="translate(0 ${y})"><g class="${id}">
      <ellipse rx="215" ry="52" fill="${color}" opacity=".35"/><ellipse rx="185" ry="40" fill="#10131f"/>
      <ellipse rx="185" ry="40" fill="none" stroke="${color}" stroke-width="20"/><ellipse class="ptl-swirl" rx="185" ry="40" fill="none" stroke="${light}" stroke-width="8" stroke-dasharray="70 45"/>
    </g></g>`
  const crate = (id) => `
    <g class="${id}"><path class="ptl-streak" d="M${-BOX / 2 + 8} 0H${BOX / 2 - 8}V-420H${-BOX / 2 + 8}Z" fill="url(#ptl-trail)"/>
      <rect x="${-BOX / 2}" y="0" width="${BOX}" height="${BOX}" rx="20" fill="#5e6a80"/><rect x="${-BOX / 2 + 8}" y="8" width="${BOX - 16}" height="${BOX - 16}" rx="14" fill="url(#ptl-metal)"/>
      <rect x="${-BOX / 2 + 24}" y="24" width="${BOX - 48}" height="${BOX - 48}" rx="8" fill="#fff"/><path d="M${-BOX / 2 + 24} 32q0-8 8-8h${BOX - 64}q8 0 8 8v22h${48 - BOX}Z" fill="#e5383b"/>
      <text y="100" text-anchor="middle" font-size="48" style="fill:#1d2333">BUG</text><text y="132" text-anchor="middle" font-size="22" style="fill:#5e6a80">WON'T FIX</text></g>`

  const nameSize = fitSize(name, 130, W * 0.84)
  const signX = wide ? -W * 0.23 : -W * 0.33
  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="ptl-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2f5fa"/><stop offset="1" stop-color="#9aa6bb"/></linearGradient>
        <linearGradient id="ptl-trail" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".75"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></linearGradient>
        <radialGradient id="ptl-shade" cx=".5" cy=".45" r=".75"><stop offset=".5" stop-color="#1c2a44" stop-opacity="0"/><stop offset="1" stop-color="#1c2a44" stop-opacity=".45"/></radialGradient>
        <clipPath id="ptl-air"><path d="M-185 ${ceiling}A185 40 0 0 1 185 ${ceiling}V${floor}A185 40 0 0 1-185 ${floor}Z"/></clipPath>
      </defs>
      <path d="M${-W / 2} ${-H / 2}H${W / 2}V${H / 2}H${-W / 2}Z" fill="#eef2f6"/>
      ${plane([-1, -1], [1, -1], '#cfd8e1')}${plane([-1, 1], [1, 1], '#b9c4d0')}${plane([-1, -1], [-1, 1], '#dbe2e9')}${plane([1, -1], [1, 1], '#dbe2e9')}
      <path d="${seams}" fill="none" stroke="#9fadbd" stroke-width="4"/>
      <path d="M${-W / 2} ${-H / 2}H${W / 2}V${H / 2}H${-W / 2}Z" fill="url(#ptl-shade)"/>
      <g class="ptl-sign" transform="translate(${signX} ${-H * 0.06})"><rect x="-128" y="-130" width="256" height="260" rx="14" fill="#fff" stroke="#1d2333" stroke-width="8"/>
        <path d="M-124-68V-118q0-8 8-8H116q8 0 8 8v50Z" fill="#1d2333"/><text y="-80" text-anchor="middle" font-size="40">REOPENED</text>
        <text class="ptl-count" y="62" text-anchor="middle" font-size="130" style="fill:#e5383b">0</text><text y="110" text-anchor="middle" font-size="36" style="fill:#1d2333">TIMES</text></g>
      ${hole('ptl-in', floor, '#1e8fff', '#bfe4ff')}${hole('ptl-out', ceiling, '#ff8a1e', '#ffe0b0')}
      <g transform="translate(0 ${floor})"><g class="ptl-button"><ellipse cy="22" rx="230" ry="50" fill="#47536b"/><path d="M-230 2V22H230V2Z" fill="#47536b"/><ellipse rx="230" ry="50" fill="#74819b"/>
        <g class="ptl-press"><path d="M-165-34V0A165 34 0 0 0 165 0V-34Z" fill="#a3161b"/><ellipse cy="-34" rx="165" ry="34" fill="#f0383d"/></g><text y="54" text-anchor="middle" font-size="38">DONE</text></g></g>
      <g clip-path="url(#ptl-air)">${crate('ptl-a')}${crate('ptl-b')}</g>
      <g transform="translate(0 ${-H * 0.12})"><g class="ptl-end"><path d="M${-W} -150H${W}V150H${-W}Z" fill="#12203a"/><path d="M${-W} -150H${W}v10H${-W}ZM${-W} 140H${W}v10H${-W}Z" fill="#ff8a1e"/>
        <text y="-78" text-anchor="middle" font-size="54" style="fill:#9fd4ff">TICKET CLOSED BY</text><text class="ptl-name" y="${32 + nameSize * 0.05}" text-anchor="middle" font-size="${nameSize}" style="fill:#ffd166"></text>
        <text y="112" text-anchor="middle" font-size="54">FOR REAL THIS TIME</text></g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${-H / 2} ${W} ${H}`)
  write('.ptl-name', name)

  // Two copies of the crate, one drop apart, so it leaves by the floor as it comes in by the ceiling.
  const drop = floor - ceiling + 60
  const total = LOOPS * drop + (button - BOX - ceiling + 15)
  const [a, b, count] = ['.ptl-a', '.ptl-b', '.ptl-count'].map((s) => root.querySelector(s))
  const streaks = root.querySelectorAll('.ptl-streak')
  const place = (t) => {
    const fallen = Math.max(0, Math.min(1, (t - DROP) / (LAND - DROP)))
    const speed = fallen < 1 ? fallen : 0
    const y = total * (0.03 * fallen + 0.97 * fallen ** 2)
    const down = ceiling - 15 - BOX * (fallen ? 0 : 1) + (y % drop)
    a.setAttribute('transform', `translate(0 ${down})`)
    b.setAttribute('transform', `translate(0 ${down < floor - BOX ? -9999 : down - drop})`)
    streaks.forEach((s) => s.setAttribute('opacity', speed))
    count.textContent = Math.floor(y / drop)
  }
  const began = performance.now()
  const frame = (now) => {
    if (!root.isConnected) return
    place(now - began)
    if (now - began < LAND + 100) requestAnimationFrame(frame)
  }
  place(reduced ? LAND : 0)
  if (!reduced) requestAnimationFrame(frame)

  move('.ptl-swirl', [{ strokeDashoffset: 0 }, { strokeDashoffset: -460 }], { ms: 700, repeat: 6, easing: 'linear' })
  for (const id of ['.ptl-in', '.ptl-out']) move(id, [{ transform: 'scale(0)' }, { transform: 'none' }], { ms: 220, at: 60 })
  // The way down shuts just before the last trip, and there is the button.
  move('.ptl-in', [{ transform: 'none' }, { transform: 'scale(0)' }], { ms: 110, at: LAND - 120, fill: 'forwards' })
  move('.ptl-button', [{ transform: 'scale(0)' }, { transform: 'none' }], { ms: 110, at: LAND - 110 })
  move('.ptl-out', [{ transform: 'none' }, { transform: 'scale(0)' }], { ms: 200, at: LAND + 150, fill: 'forwards' })
  move('.ptl-press', [{ transform: 'none' }, { transform: 'translateY(16px)' }, { transform: 'none' }], { ms: 260, at: LAND, fill: 'none' })
  move('.ptl-sign', [{ opacity: 1 }, { opacity: 0 }], { ms: 150, at: LAND + 200 })
  move('.ptl-end', [{ opacity: 0, transform: 'scaleY(0)' }, { opacity: 1, transform: 'none' }], { ms: 240, at: LAND + 200 })

  playZap()
  later(() => playRiser((LAND - DROP) / 1000), DROP)
  for (const at of [900, 1400, 1800, 2100]) later(() => playWhoosh(0.25), at)
  later(playThump, LAND)
  later(playPowerUp, LAND + 200)
  later(() => {
    playChime()
    confettiBurst({ colors: ['#ff8a1e', '#1e8fff', '#ffffff'], origin: { y: 0.75 }, particleCount: 140 })
  }, LAND + 420)
}
