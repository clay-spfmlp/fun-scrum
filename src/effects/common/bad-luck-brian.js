// Bad Luck Build: a laptop sits for its school photo, and something goes wrong at once.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playSadTrombone } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#24476b'

const TURN = 720
const say = (y, size, text, fill = '#fff') => `<text x="360" y="${y}" text-anchor="middle" font-size="${size}" style="fill:${fill}">${text}</text>`
const dots = Array.from({ length: 8 }, (_, i) => `<circle cx="${360 + 62 * Math.cos((i * Math.PI) / 4)}" cy="${128 + 62 * Math.sin((i * Math.PI) / 4)}" r="13" fill="#fff" opacity="${0.2 + i * 0.11}"/>`).join('')

// [what the winner does, what happens, the 720x440 screen]. Two parts each, for two lines on a phone.
const LUCK = [
  ['SHARES SCREEN', ['INSTALLING UPDATE', '1 OF 214'], `<path d="M0 0H720V440H0Z" fill="#0a63c9"/><g class="blb-spin">${dots}</g>${say(280, 60, 'Update 1 of 214')}${say(350, 42, 'Do not turn off your meeting')}`],
  ['FIXES A TYPO', ['412 TESTS', 'FAIL'], `<path d="M0 0H720V440H0Z" fill="#1a0d12"/>${say(82, 48, 'README.md: 1 letter', '#c8d0e4')}${Array.from({ length: 48 }, (_, i) => `<path d="M${78 + (i % 12) * 49} ${128 + Math.floor(i / 12) * 48}l26 26m0-26-26 26" stroke="#ff4d4d" stroke-width="9" stroke-linecap="round"/>`).join('')}${say(390, 62, '412 failed', '#ff7a7a')}`],
  ['TESTS IN STAGING', ['IT WAS', 'PRODUCTION'], `<path d="M0 0H720V440H0Z" fill="#0c0f16"/><path d="M0 0H720V100H0Z" fill="#d3122a"/>${say(72, 62, 'PRODUCTION')}${say(200, 50, '&gt; delete all users', '#8dffb5')}${say(290, 58, '3,204,118 deleted', '#ffd166')}${say(370, 44, 'Have a nice day!', '#c8d0e4')}`],
  ['STARTS THE DEMO', ['BATTERY', 'AT 1%'], `<path d="M0 0H720V440H0Z" fill="#08090d"/><rect x="190" y="90" width="320" height="160" rx="26" fill="none" stroke="#e8ecf5" stroke-width="14"/><rect x="518" y="136" width="24" height="68" rx="9" fill="#e8ecf5"/><rect class="blb-low" x="208" y="108" width="24" height="124" rx="8" fill="#ff3b3b"/>${say(355, 84, '1%', '#ff6b6b')}`],
]

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const [does, happens, screen] = LUCK[Math.floor(Math.random() * LUCK.length)]
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // One line each on a wide screen, unless the name is too long to share one.
  const joined = `${name} ${does}`
  const above = wide && joined.length < 28 ? [joined] : [name, does]
  const below = wide ? [happens.join(' ')] : happens
  const [big, room] = wide ? [above.length > 1 ? 98 : 136, 1800] : [138, 1000]
  const scale = wide ? (above.length > 1 ? 0.9 : 1.02) : 1.04
  const lap = { x: W / 2, y: wide ? (above.length > 1 ? 252 : 186) : H * 0.31 }
  const meme = (lines, cls, y) => `<g class="${cls}">${lines.map((text, i) => `<text class="${cls}${i}" x="${W / 2}" y="${y + i * big * 1.04}" text-anchor="middle" font-size="${fitSize(text, big, room)}"></text>`).join('')}</g>`
  const desk = lap.y + 500 * scale

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <radialGradient id="blb-back" cx=".5" cy=".42" r=".75"><stop stop-color="#8fc4e6"/><stop offset=".5" stop-color="#3f79a8"/><stop offset="1" stop-color="#162c4a"/></radialGradient>
        <linearGradient id="blb-desk" x2="0" y2="1"><stop stop-color="#9a5f38"/><stop offset="1" stop-color="#3a1c10"/></linearGradient>
        <linearGradient id="blb-metal" x2="0" y2="1"><stop stop-color="#eef1f7"/><stop offset="1" stop-color="#8d95a8"/></linearGradient>
        <filter id="blb-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="45"/></filter>
        <clipPath id="blb-glass"><rect width="720" height="440" rx="8"/></clipPath>
      </defs>
      <style>.blb-top text,.blb-end text{font-family:Impact,Haettenschweiler,'Arial Black',sans-serif;font-weight:400;stroke:#000;stroke-width:18px;stroke-linejoin:round;paint-order:stroke;letter-spacing:2px}.blb-end{transform-box:fill-box;transform-origin:center}.blb-spin{transform-origin:360px 128px}</style>
      <path d="M0 0H${W}V${H}H0Z" fill="url(#blb-back)"/>
      <g filter="url(#blb-blur)" opacity=".35"><ellipse cx="${W * 0.15}" cy="${H * 0.3}" rx="170" ry="90" fill="#cfeaff"/><ellipse cx="${W * 0.86}" cy="${H * 0.2}" rx="190" ry="110" fill="#0d2440"/><ellipse cx="${W * 0.8}" cy="${H * 0.52}" rx="150" ry="80" fill="#cfeaff"/><ellipse cx="${W * 0.12}" cy="${H * 0.6}" rx="180" ry="90" fill="#0d2440"/></g>
      <path d="M0 ${desk - 30}H${W}V${H}H0Z" fill="url(#blb-desk)"/><path d="M0 ${desk - 30}H${W}v8H0Z" fill="#d99a63"/>
      <g transform="translate(${lap.x} ${lap.y}) scale(${scale})">
        <ellipse cy="545" rx="470" ry="30" fill="#000" opacity=".4"/>
        <rect x="-388" y="-26" width="776" height="496" rx="30" fill="#8d95a8"/><rect x="-382" y="-22" width="764" height="488" rx="26" fill="#14161c"/>
        <g transform="translate(-360 0)"><g clip-path="url(#blb-glass)">${screen}
          <g class="blb-fine"><path d="M0 0H720V440H0Z" fill="#dff6e6"/><circle cx="360" cy="160" r="96" fill="#23b45c"/><path d="M314 164l32 34 62-74" fill="none" stroke="#fff" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>${say(350, 74, 'All good!', '#12502b')}</g>
          <path d="M0 0H300L120 440H0Z" fill="#fff" opacity=".07"/></g></g>
        <path d="M-388 470H388L460 528Q462 544 440 544H-440Q-462 544-460 528Z" fill="url(#blb-metal)"/><path d="M-344 480H344L372 506H-372Z" fill="#3a4152"/><path d="M-90 512H90L98 528H-98Z" fill="#b8bfce"/>
      </g>
      ${meme(above, 'blb-top', wide ? (above.length > 1 ? 112 : 136) : H * 0.12)}
      ${meme(below, 'blb-end', wide ? H - 44 : H * 0.79)}`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  above.forEach((text, i) => write(`.blb-top${i}`, text))
  below.forEach((text, i) => write(`.blb-end${i}`, text))

  move('.blb-fine', [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: TURN })
  move('.blb-spin', [{ transform: 'none' }, { transform: 'rotate(360deg)' }], { ms: 1100, repeat: 3, easing: 'linear' })
  move('.blb-low', [{ opacity: 1 }, { opacity: 0.25 }], { ms: 380, at: TURN, repeat: 6, alternate: true })
  move('.blb-end', [{ opacity: 0, transform: 'scale(1.3)' }, { opacity: 1, transform: 'none' }], { ms: 130, at: TURN + 120 })
  playChime([523.25, 784], 0.16)
  later(playSadTrombone, TURN)
}
