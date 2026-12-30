// The arcade "CONTINUE?" countdown. Today won, until somebody finds a coin.
import { flash } from '../primitives'
import { later } from '../runtime'
import { scene, stageWidth } from '../scenes'
import { playArpeggio, playCountdownBlip, playPowerUp, playSample, playThump } from '../sound'

const COIN_SOUND = '/sounds/arcade-insert-coin.mp3'

export const duration = 3800
export const assets = [COIN_SOUND]
export const stage = '#0a0420'

const COUNT = [[9, 120], [8, 490], [7, 860]]
const [DROP, PAID, FILL, NAME] = [930, 1350, 1520, 2330]

const COLORS = { k: '#fff', r: '#ff2d55', d: '#b3123a', w: '#ffd5de', y: '#ffd23f', o: '#e8890c', b: '#5a2c00', l: '#fff3b0' }
const HEART = ['  kkk   kkk  ', ' krrrk krrrk ', 'krwwrrkrrrrrk', 'krwrrrrrrrrdk', 'krrrrrrrrrrdk', 'krrrrrrrrrddk', ' krrrrrrrddk ', '  krrrrrddk  ', '   krrrddk   ', '    krddk    ', '     kdk     ', '      k      ']
const COIN = ['   bbbbbb   ', '  byyyyyyb  ', ' bylllyyyob ', 'bylyyyyyyyob', 'bylyyooyyyob', 'bylyyooyyyob', 'bylyyooyyyob', 'bylyyooyyyob', 'byyyyyyyyyob', ' byyyyyyoob ', '  boooooob  ', '   bbbbbb   ']
const row = (cells, y, cell, colors = COLORS) => [...cells].map((c, x) => (c === ' ' ? '' : `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${colors[c]}"/>`)).join('')
const EMPTY = { ...Object.fromEntries([...'rdw'].map((c) => [c, '#2a1650'])), k: '#8f7ac0' }

// Letters with hard pixel edges for any name: drawn tiny, every half-covered pixel made
// whole or dropped, and then scaled up without smoothing.
function pixelText(text, color) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const font = '900 15px Verdana, sans-serif'
  ctx.font = font
  canvas.width = Math.ceil(ctx.measureText(text).width) + 3
  canvas.height = 19
  ctx.font = font
  ctx.fillStyle = '#4b1fa8'
  ctx.fillText(text, 2, 15)
  ctx.fillStyle = color
  ctx.fillText(text, 1, 14)
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] > 120 ? 255 : 0
  ctx.putImageData(image, 0, 0)
  return canvas
}

export function run(container, { winner } = {}) {
  const name = (winner || 'Player 1').toUpperCase()
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase()
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const door = H - (wide ? 190 : 300)
  const floor = H * 0.6
  const cell = wide ? 38 : 52
  const heart = [-6.5 * cell, H * (wide ? 0.07 : 0.17)]
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')

  const { root, move } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="xlf-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0420"/><stop offset="1" stop-color="#5b1a86"/></linearGradient>
        <radialGradient id="xlf-tube" gradientUnits="userSpaceOnUse" cx="0" cy="${H / 2}" r="${Math.hypot(W, H) / 2}"><stop offset=".6" stop-opacity="0"/><stop offset="1" stop-opacity=".75"/></radialGradient>
        <linearGradient id="xlf-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c5266"/><stop offset="1" stop-color="#1c1f2b"/></linearGradient>
        <pattern id="xlf-lines" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0H8V3H0Z" opacity=".28"/></pattern>
      </defs>
      <style>.xlf-pop,.xlf-coin,.xlf-heart{transform-box:fill-box;transform-origin:center}.xlf-pix{image-rendering:pixelated}</style>
      <path d="M${-W / 2} 0H${W / 2}V${H}H${-W / 2}Z" fill="url(#xlf-sky)"/>
      ${every(46, (i) => `<rect x="${Math.round((Math.random() - 0.5) * W)}" y="${Math.round(Math.random() * floor * 0.95)}" width="${i % 5 ? 6 : 10}" height="${i % 5 ? 6 : 10}" fill="${['#fff', '#8fe3ff', '#ff9ad5'][i % 3]}" opacity="${i % 2 ? 0.8 : 0.4}"/>`)}
      <path d="M${-W / 2} ${floor}H${W / 2}V${H}H${-W / 2}Z" fill="#160636"/>
      <g stroke="#ff3fa4" stroke-width="4" opacity=".65">${every(25, (i) => `<path d="M${(i - 12) * 70} ${floor}L${(i - 12) * 420} ${H}"/>`)}${every(9, (i) => `<path d="M${-W / 2} ${floor + (H - floor) * (i / 8) ** 2}H${W / 2}"/>`)}</g>
      <g class="xlf-ask"><image class="xlf-pix xlf-continue"/><image class="xlf-pix xlf-beaten"/>${COUNT.map(([n]) => `<g class="xlf-pop xlf-n${n}"><image class="xlf-pix"/></g>`).join('')}</g>
      <g class="xlf-coin"><g transform="translate(-96 ${door - 200})" shape-rendering="crispEdges">${COIN.map((cells, y) => row(cells, y, 16)).join('')}</g></g>
      <g class="xlf-door"><path d="M${-W / 2 - 10} ${door}H${W / 2 + 10}V${H + 10}H${-W / 2 - 10}Z" fill="url(#xlf-metal)" stroke="#0b0c14" stroke-width="10"/><path d="M${-W / 2} ${door + 12}H${W / 2}" stroke="#8b93ad" stroke-width="5"/>
        <rect x="-140" y="${door + 26}" width="280" height="34" rx="10" fill="#05060b" stroke="#c7cee0" stroke-width="7"/>
        <g class="xlf-insert"><rect x="-250" y="${door + 82}" width="500" height="84" rx="14" fill="#e3122f"/><image class="xlf-pix xlf-slot"/></g></g>
      <g class="xlf-heart"><g transform="translate(${heart})" shape-rendering="crispEdges">${HEART.map((cells, y) => row(cells, y, cell, EMPTY)).join('')}${HEART.map((cells, y) => `<g class="xlf-r${y}">${row(cells, y, cell)}</g>`).join('')}</g></g>
      <g class="xlf-win"><image class="xlf-pix xlf-name"/></g><g class="xlf-goes xlf-pop"><image class="xlf-pix xlf-continues"/></g>
      <path d="M${-W / 2} 0H${W / 2}V${H}H${-W / 2}Z" fill="url(#xlf-lines)"/><path d="M${-W / 2} 0H${W / 2}V${H}H${-W / 2}Z" fill="url(#xlf-tube)"/>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} 0 ${W} ${H}`)

  // Centered on y, as large as `size` and never wider than `room`.
  const words = (selector, text, y, size, color = '#fff', room = W * 0.9) => {
    const canvas = pixelText(text, color)
    const unit = Math.min(size / canvas.height, room / canvas.width)
    const [w, h] = [canvas.width * unit, canvas.height * unit]
    const box = { href: canvas.toDataURL(), x: -w / 2, y: y - h / 2, width: w, height: h }
    for (const key of Object.keys(box)) root.querySelector(selector).setAttribute(key, box[key])
  }
  const y = (onWide, onTall) => H * (wide ? onWide : onTall)
  words('.xlf-continue', 'CONTINUE?', y(0.13, 0.17), 190, '#ffd23f')
  for (const [n] of COUNT) words(`.xlf-n${n} image`, String(n), y(0.43, 0.41), wide ? 440 : 560)
  words('.xlf-beaten', `DEFEATED BY ${today}`, y(0.715, 0.66), 100, '#8fe3ff')
  words('.xlf-slot', 'INSERT COIN', door + 126, 74, '#fff', 460)
  words('.xlf-name', name, y(0.71, 0.63), 190, '#ffd23f')
  words('.xlf-continues', 'CONTINUES', y(0.89, 0.74), wide ? 170 : 190)

  const on = (selector, at) => move(selector, [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at })
  const off = (selector, at) => move(selector, [{ opacity: 1 }, { opacity: 0 }], { ms: 1, at, fill: 'forwards' })
  COUNT.forEach(([n, at], i) => {
    on(`.xlf-n${n}`, at)
    if (COUNT[i + 1]) off(`.xlf-n${n}`, COUNT[i + 1][1])
    move(`.xlf-n${n}`, [{ transform: 'scale(1.5)' }, { transform: 'none' }], { ms: 180, at })
    later(() => playCountdownBlip(), at)
  })
  move('.xlf-insert', [{ opacity: 1 }, { opacity: 0.35 }], { ms: 230, repeat: 5, alternate: true })

  // The coin turns as it falls, and the door in front of it swallows it.
  on('.xlf-coin', DROP)
  move('.xlf-coin', [{ transform: `translateY(${-H}px) scaleX(1)` }, { transform: `translateY(${-H * 0.66}px) scaleX(.1)`, offset: 0.4 }, { transform: 'translateY(-60px) scaleX(1)', offset: 0.8 }, { transform: 'translateY(230px) scaleX(1)' }], { ms: PAID - DROP + 90, at: DROP, easing: 'ease-in' })
  off('.xlf-coin', PAID + 90)
  later(() => playSample(COIN_SOUND, { maxDuration: 1200 }), PAID - 60)
  later(() => flash(container, { color: '#ffd23f', duration: 250 }), PAID + 60)

  off('.xlf-ask', FILL - 60)
  move('.xlf-door', [{ transform: 'none' }, { transform: 'translateY(340px)' }], { ms: 200, at: FILL - 60, easing: 'ease-in' })
  on('.xlf-heart', FILL - 60)
  const step = (NAME - FILL - 80) / HEART.length
  HEART.forEach((_, i) => {
    const at = FILL + (HEART.length - 1 - i) * step
    on(`.xlf-r${i}`, at)
  })
  later(playPowerUp, FILL + 100)
  move('.xlf-heart', [{ transform: 'none' }, { transform: 'scale(1.1)', offset: 0.25 }, { transform: 'none', offset: 0.6 }, { transform: 'none' }], { ms: 480, at: NAME - 40, repeat: 3, fill: 'none' })
  on('.xlf-win', NAME)
  on('.xlf-goes', NAME + 260)
  move('.xlf-goes', [{ transform: 'scale(1.7)' }, { transform: 'none' }], { ms: 200, at: NAME + 260 })
  later(playThump, NAME)
  later(() => playArpeggio(), NAME + 260)
}
