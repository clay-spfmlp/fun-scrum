// Coin Rush: two coffees and a calendar is not a win, but the machine pays out anyway.
import { screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChaChing, playCoin, playSample, playThump } from '../sound'

export const duration = 2800
export const assets = ['/sounds/arcade-insert-coin.mp3']
export const stage = '#2b0716'

const STOPS = [480, 780, 1130]
const PAYOUT = 1560
const CELL = 230
const PRIZES = ['WINS A TURN TO TALK', 'WINS THE MICROPHONE', 'WINS TWO WHOLE MINUTES', 'WINS OUR ATTENTION']

// Each about 160 across, around 0 0.
const ICONS = {
  mug: `<path d="M52 -28h22a30 30 0 0 1 0 74H48" fill="none" stroke="#1d5fae" stroke-width="17"/><path d="M-68 -44H60V36Q60 76 20 76H-28Q-68 76 -68 36Z" fill="url(#coin-mug)"/><ellipse cx="-4" cy="-44" rx="64" ry="17" fill="#dcecff"/><ellipse cx="-4" cy="-42" rx="53" ry="11" fill="#5a2c12"/><path d="M-50 -14V34Q-50 52 -38 60" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".6"/><path d="M-30 -66q-14 -13 0 -26M2 -66q-14 -13 0 -26M32 -66q-14 -13 0 -26" fill="none" stroke="#a9a3ae" stroke-width="8" stroke-linecap="round"/>`,
  calendar: `<rect x="-76" y="-64" width="152" height="146" rx="16" fill="#b9bcc9"/><rect x="-76" y="-70" width="152" height="146" rx="16" fill="#fff"/><path d="M-76 -26V-54Q-76 -70 -60 -70H60Q76 -70 76 -54V-26Z" fill="#e0263c"/>${[-40, 40].map((x) => `<rect x="${x - 7}" y="-88" width="14" height="34" rx="7" fill="#4b4e5c"/>`).join('')}${Array.from({ length: 12 }, (_, i) => `<rect x="${-62 + (i % 4) * 33}" y="${-14 + Math.floor(i / 4) * 29}" width="25" height="21" rx="4" fill="${i % 5 === 1 ? '#c9ccd8' : '#e0263c'}"/>`).join('')}`,
  cherry: `<path d="M-34 30Q-20 -40 34 -78Q30 -20 40 26" fill="none" stroke="#2f7d32" stroke-width="10"/><path d="M34 -78Q-10 -100 -40 -66Q0 -48 34 -78Z" fill="#4caf50"/>${[-36, 42].map((x) => `<circle cx="${x}" cy="42" r="37" fill="url(#coin-red)"/>`).join('')}`,
  bell: `<path d="M-72 50Q-44 30 -44 -14Q-44 -72 0 -76Q44 -72 44 -14Q44 30 72 50Z" fill="url(#coin-gold)"/><rect x="-78" y="44" width="156" height="17" rx="8" fill="#b36b00"/><circle cy="72" r="14" fill="#8a4d00"/>`,
}
const REELS = [['mug', 'bell', 'cherry', 'calendar', 'bell', 'cherry'], ['mug', 'cherry', 'calendar', 'bell', 'cherry', 'mug', 'bell', 'calendar', 'cherry'], ['calendar', 'mug', 'bell', 'cherry', 'mug', 'calendar', 'cherry', 'bell', 'mug', 'cherry', 'bell', 'mug', 'cherry']]

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const name = (winner || 'You').toUpperCase()
  const prize = PRIZES[Math.floor(Math.random() * PRIZES.length)]
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const bulbs = (n, y) => every(n, (i) => `<circle class="coin-bulb${i % 2}" cx="${-368 + (i * 736) / (n - 1)}" cy="${y}" r="11" fill="#fff2b0"/>`)
  const coins = wide ? 54 : 44

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <radialGradient id="coin-room"><stop offset="0" stop-color="#b3264a"/><stop offset=".6" stop-color="#5a0f2a"/><stop offset="1" stop-color="#230511"/></radialGradient>
        <linearGradient id="coin-body"><stop offset="0" stop-color="#7a0a1c"/><stop offset=".12" stop-color="#ff5a63"/><stop offset=".3" stop-color="#d3142d"/><stop offset=".8" stop-color="#b00d24"/><stop offset="1" stop-color="#5e0614"/></linearGradient>
        <linearGradient id="coin-gold" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".45" stop-color="#ffc928"/><stop offset="1" stop-color="#b87400"/></linearGradient>
        <linearGradient id="coin-mug"><stop offset="0" stop-color="#5aa9ff"/><stop offset="1" stop-color="#1d5fae"/></linearGradient>
        <radialGradient id="coin-red" cx=".35" cy=".3"><stop offset="0" stop-color="#ff8a8f"/><stop offset="1" stop-color="#c00d24"/></radialGradient>
        <linearGradient id="coin-drum" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".65"/><stop offset=".28" stop-color="#000" stop-opacity="0"/><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".65"/></linearGradient>
        ${every(3, (i) => `<clipPath id="coin-reel${i}"><rect x="${-352 + i * 240}" y="-120" width="224" height="290" rx="14"/></clipPath>`)}
      </defs>
      <path d="M${-W} ${-H}H${W}V${H}H${-W}Z" fill="url(#coin-room)"/>
      ${every(18, (i) => `<path d="M0 0L-70 -1500H70Z" transform="rotate(${i * 20})" fill="#ffd23f" opacity=".07"/>`)}
      <g transform="scale(${wide ? 1 : 1.02})">
        <g><path d="M400 -10H452V60H400Z" fill="#8b8e9c"/><g class="coin-lever" style="transform-origin:452px 25px"><path d="M440 25L462 -190" stroke="#d9dbe3" stroke-width="20" stroke-linecap="round"/><circle cx="463" cy="-205" r="${wide ? 40 : 30}" fill="url(#coin-red)"/></g><circle cx="446" cy="25" r="34" fill="#6d7080"/></g>
        <path d="M-420 700V-330Q-420 -440 -310 -440H310Q420 -440 420 -330V700Z" fill="url(#coin-body)" stroke="url(#coin-gold)" stroke-width="12"/>
        <rect x="-385" y="-412" width="770" height="240" rx="50" fill="url(#coin-gold)"/>${bulbs(16, -396)}${bulbs(16, -188)}
        <rect x="-370" y="-378" width="740" height="172" rx="24" fill="#1a0a2e"/>
        <g text-anchor="middle">
          <text class="coin-spin" y="-264" font-size="84" style="fill:#4de3ff">GOOD LUCK</text>
          <text class="coin-close" y="-262" font-size="100" style="fill:#ff6b6b">SO CLOSE</text>
          <g class="coin-win"><text class="coin-name" y="-296" font-size="${fitSize(name, 82, 700)}" style="fill:#ffd23f"></text><text y="-230" font-size="${fitSize(prize, 56, 700)}">${prize}</text></g>
        </g>
        <rect x="-378" y="-146" width="756" height="342" rx="30" fill="url(#coin-gold)"/><rect x="-364" y="-132" width="728" height="314" rx="22" fill="#2a0710"/>
        ${REELS.map((reel, i) => `<g clip-path="url(#coin-reel${i})"><rect x="${-352 + i * 240}" y="-120" width="224" height="290" fill="#fffaf0"/><g class="coin-strip${i}">${[...reel, reel[1]].map((icon, n) => `<g transform="translate(${-240 + i * 240} ${25 + (n === reel.length ? 1 : -n) * CELL})">${ICONS[icon]}</g>`).join('')}</g><rect x="${-352 + i * 240}" y="-120" width="224" height="290" fill="url(#coin-drum)"/></g>`).join('')}
        <path d="M-364 25H-340M340 25H364" stroke="#ffd23f" stroke-width="14"/>
        <rect x="-300" y="238" width="600" height="130" rx="34" fill="url(#coin-gold)"/><rect x="-280" y="256" width="560" height="96" rx="24" fill="#12030a"/>
        <path d="M-420 420H420" stroke="#ffd23f" stroke-width="8"/>
      </g>
      ${every(coins, (i) => `<g class="coin-x${i}"><g class="coin-y${i}" opacity="0"><g class="coin-flip${i % 3}"><circle r="40" fill="#9a5b00"/><circle r="36" fill="url(#coin-gold)"/><circle r="26" fill="none" stroke="#b87400" stroke-width="5"/><path d="M-5 -15H7V16H-5Z" fill="#b87400"/></g></g></g>`)}`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${-H / 2} ${W} ${H}`)
  write('.coin-name', name)

  move('.coin-lever', [{ transform: 'none' }, { transform: 'rotate(75deg)', offset: 0.4 }, { transform: 'none' }], { ms: 420 })
  STOPS.forEach((at, i) => {
    // Past the stop and back a little, like a reel with some weight.
    move(`.coin-strip${i}`, [{ transform: `translateY(${(REELS[i].length - 1) * CELL}px)`, easing: 'linear' }, { transform: 'translateY(-26px)', offset: 0.88 }, { transform: 'none' }], { ms: at * 1.12 })
    later(playThump, at)
  })
  const [spun, paid] = [STOPS[2] + 90, PAYOUT]
  move('.coin-spin', [{ opacity: 1 }, { opacity: 0 }], { ms: 1, at: spun })
  move('.coin-close', [{ opacity: 0 }, { opacity: 1, offset: 0.01 }, { opacity: 1, offset: 0.99 }, { opacity: 0 }], { ms: paid - spun, at: spun })
  move('.coin-win', [{ opacity: 0 }, { opacity: 1 }], { ms: 60, at: paid })
  move('.coin-bulb0', [{ opacity: 1 }, { opacity: 0.25 }], { ms: 260, repeat: Infinity, alternate: true })
  move('.coin-bulb1', [{ opacity: 0.25 }, { opacity: 1 }], { ms: 260, repeat: Infinity, alternate: true })

  // Out of the tray, up a little, and down onto a heap that grows. Sideways and down are two
  // parts, so that each coin flies a curve.
  for (let i = 0; i < coins; i++) {
    const at = PAYOUT + i * 13
    const spread = ((i * 0.618) % 1) * 2 - 1
    const x = spread * W * 0.5
    const land = H / 2 - 20 - (i / coins) * 130 * (1 - Math.abs(spread) * 0.7)
    const up = 190 - (i % 5) * 34
    move(`.coin-x${i}`, [{ transform: `translateX(${spread * 200}px)` }, { transform: `translateX(${x}px)` }], { ms: 620, at, easing: 'linear' })
    move(`.coin-y${i}`, [{ opacity: 1, transform: 'translateY(305px)', easing: 'ease-out' }, { opacity: 1, transform: `translateY(${up}px)`, offset: 0.35, easing: 'ease-in' }, { opacity: 1, transform: `translateY(${land}px)` }], { ms: 620, at, fill: 'forwards' })
  }
  for (let i = 0; i < 3; i++) move(`.coin-flip${i}`, [{ transform: `rotate(${i * 25 - 25}deg) scaleX(1)` }, { transform: `rotate(${i * 25 - 25}deg) scaleX(.2)` }], { ms: 90 + i * 20, at: PAYOUT, repeat: 8, alternate: true, fill: 'none' })

  playSample('/sounds/arcade-insert-coin.mp3', { maxDuration: 450 })
  later(() => {
    playChaChing()
    screenShake(container, { duration: 180 })
  }, PAYOUT)
  for (let i = 1; i < 5; i++) later(playCoin, PAYOUT + i * 150)
}
