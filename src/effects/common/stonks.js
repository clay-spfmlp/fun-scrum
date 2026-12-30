// Stonks: a trading room where the only thing that goes up more than the meetings is the winner.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChaChing, playRisingSweep } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#061230'

const [DRAW, TOP] = [120, 900]
const TICKERS = [
  ['MTG', '+400%'], ['SLEEP', '-73%'], ['SCOPE', '+999%'], ['FOCUS', '-88%'], ['COFFEE', '+61%'], ['TODO', '+214%'], ['DONE', '-0.1%'], ['BUGS', '+37%'], ['LUNCH', '-12%'],
]
const [UP, DOWN] = ['#4dff9a', '#ff6b6b']
const colorOf = (change) => (change[0] === '+' ? UP : DOWN)

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const picks = [...TICKERS].sort(() => Math.random() - 0.5)
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const strip = wide ? 110 : 120

  // The wall of numbers nobody in the room can explain.
  const [colW, rowH] = [172, 50]
  const numbers = Array.from({ length: Math.ceil(W / colW) * Math.ceil(H / rowH) }, (_, i) => {
    const across = Math.ceil(W / colW)
    const rise = Math.random() < 0.6
    return `<text x="${(i % across) * colW + 18}" y="${Math.floor(i / across) * rowH + 38}" font-size="32" style="fill:${rise ? UP : DOWN};font-family:Consolas,Menlo,monospace;font-weight:400">${rise ? '▲' : '▼'}${(Math.random() * 900 + 10).toFixed(2)}</text>`
  }).join('')

  const base = H - strip - (wide ? 30 : 190)
  const points = (wide
    ? [[60, 0.86], [330, 0.62], [520, 0.75], [850, 0.42], [1020, 0.55], [1400, 0.17]]
    : [[40, 0.7], [210, 0.57], [330, 0.63], [500, 0.45], [600, 0.51], [745, 0.31]]
  ).map(([x, y]) => [x, y * H])
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]))
  const total = lengths.reduce((sum, length) => sum + length, 0)
  const line = `M${points.map((point) => point.join(' ')).join('L')}`
  const stroke = (color, width, dy) => `<path class="stk-line" pathLength="1" transform="translate(0 ${dy})" d="${line}" stroke="${color}" stroke-width="${width}"/>`
  const count = wide ? 15 : 8
  const bars = Array.from({ length: count }, (_, i) => {
    const h = H * (0.1 + 0.42 * (i / count) + (i % 3) * 0.035)
    return `<rect class="stk-bar" x="${(i + 0.2) * (W / count)}" y="${base - h}" width="${(W / count) * 0.6}" height="${h}" rx="8" fill="url(#stk-bar)"/>`
  }).join('')

  // Two copies make the strip long enough to keep moving.
  const slot = wide ? 420 : 400
  const ticker = [...picks, ...picks].map(([label, change], i) => `<text x="${i * slot + 40}" y="${H - strip * 0.32}" font-size="54">${label} <tspan style="fill:${colorOf(change)}">${change}</tspan></text>`).join('')
  const own = { size: fitSize(name, wide ? 72 : 76, wide ? 860 : 780), x: wide ? 80 : W / 2, y: wide ? 330 : H * 0.76, anchor: wide ? 'start' : 'middle' }

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <radialGradient id="stk-room" cx=".6" cy=".35" r=".85"><stop stop-color="#1f6bd6" stop-opacity=".55"/><stop offset="1" stop-color="#030918" stop-opacity=".85"/></radialGradient>
        <linearGradient id="stk-bar" x2="0" y2="1"><stop stop-color="#58b7ff" stop-opacity=".75"/><stop offset="1" stop-color="#1b4fb0" stop-opacity=".25"/></linearGradient>
        <linearGradient id="stk-arrow" gradientUnits="userSpaceOnUse" x1="0" y1="${H * 0.15}" x2="0" y2="${H * 0.85}"><stop stop-color="#ffd35c"/><stop offset=".5" stop-color="#ff9320"/><stop offset="1" stop-color="#f0560c"/></linearGradient>
      </defs>
      <style>.stk-line{fill:none;stroke-linejoin:round;stroke-dasharray:1 2}.stk-bar{transform-box:fill-box;transform-origin:50% 100%}.stk-word,.stk-own{transform-box:fill-box;transform-origin:center}</style>
      <g class="stk-numbers" opacity=".85">${numbers}</g>
      <path d="M0 0H${W}V${H}H0Z" fill="url(#stk-room)"/>
      ${bars}
      ${stroke('#04102b', 84, 26)}${stroke('#a33605', 62, 14)}${stroke('url(#stk-arrow)', 58, 0)}${stroke('#fff3c4', 9, -16)}
      <g class="stk-head"><path d="M-70-104 132 0-70 104-34 0Z" transform="translate(-8 16)" fill="#a33605" stroke="#a33605" stroke-width="20" stroke-linejoin="round"/><path d="M-70-104 132 0-70 104-34 0Z" fill="#ffc044" stroke="#ffc044" stroke-width="20" stroke-linejoin="round"/><path d="M-52-84 96-6" stroke="#fff3c4" stroke-width="10" stroke-linecap="round"/></g>
      <text class="stk-word" x="${wide ? 70 : W / 2}" y="${wide ? 220 : H * 0.17}" text-anchor="${wide ? 'start' : 'middle'}" font-size="${wide ? 210 : 190}" style="stroke:#04102b;stroke-width:26px;paint-order:stroke">STONKS</text>
      <g class="stk-own" style="stroke:#04102b;stroke-width:18px;paint-order:stroke;stroke-linejoin:round"><text class="stk-name" x="${own.x}" y="${own.y}" text-anchor="${own.anchor}" font-size="${own.size}"></text><text x="${own.x}" y="${own.y + 112}" text-anchor="${own.anchor}" font-size="120" style="fill:${UP}">+9,001%</text></g>
      <path d="M0 ${H - strip}H${W}V${H}H0Z" fill="#02060f"/><path d="M0 ${H - strip}H${W}v6H0Z" fill="#ff9320"/>
      <g class="stk-tape">${ticker}</g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.stk-name', name)

  // The head rides on the end of the line, and turns at every corner.
  const ride = []
  let gone = 0
  lengths.forEach((length, i) => {
    const [[x1, y1], [x2, y2]] = [points[i], points[i + 1]]
    const turn = `rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI}deg)`
    ride.push({ offset: gone / total, transform: `translate(${x1}px,${y1}px) ${turn}` })
    gone += length
    ride.push({ offset: Math.min(1, gone / total), transform: `translate(${x2}px,${y2}px) ${turn}` })
  })
  const ms = TOP - DRAW
  move('.stk-line', [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { ms, at: DRAW, easing: 'linear' })
  move('.stk-head', ride, { ms, at: DRAW, easing: 'linear' })
  move('.stk-bar', [{ transform: 'scaleY(0)' }, { transform: 'none' }], { ms, at: DRAW })
  move('.stk-numbers', [{ transform: 'none' }, { transform: `translateY(${-rowH}px)` }], { ms: duration, easing: 'linear' })
  move('.stk-tape', [{ transform: 'none' }, { transform: `translateX(${-slot * 1.6}px)` }], { ms: duration, easing: 'linear' })
  const pop = [{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(.95)', offset: 0.7 }, { opacity: 1, transform: 'none' }]
  move('.stk-word', pop, { ms: 220, at: TOP - 60 })
  move('.stk-own', pop, { ms: 220, at: TOP + 280 })
  later(playRisingSweep, DRAW + 100)
  later(playChaChing, TOP)
  later(playChaChing, TOP + 300)
}
