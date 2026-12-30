// 1-UP: a run through a classic platform level, then the screen that counts the lives.
import { later } from '../runtime'
import { scene, stageWidth } from '../scenes'
import { playArpeggio, playCoin, playSample, playThump } from '../sound'

export const duration = 4700
export const assets = ['/images/mario.gif', '/sounds/mario-1-up.mp3']
export const stage = '#6ba4ff'

const [COIN_AT, BUMP, CATCH, LIVES] = [820, 1400, 2150, 2700]
const COINS = 4
const SPEED = 0.62 // stage units a millisecond, for the ground

const COLORS = { k: '#1b1b1b', w: '#ffffff', g: '#1fae3c', d: '#0d7a2b', s: '#ffd9a8', n: '#e0a870', y: '#ffd23f', o: '#f08a1c', b: '#a34e12' }
// One character per pixel, a space for nothing.
const pixels = (rows, cell) =>
  rows
    .map((row, y) => [...row].map((c, x) => (c === ' ' ? '' : `<rect x="${x * cell}" y="${y * cell}" width="${cell}" height="${cell}" fill="${COLORS[c]}"/>`)).join(''))
    .join('')

const MUSHROOM = ['     kkkk     ', '   kkggwwkk   ', '  kgggwwwwgk  ', ' kgggggwwgggk ', ' kwwggggggwwk ', 'kwwwwggggwwwwk', 'kwwwwggggwwwwk', 'kgwwggggggwwgk', 'kggkkkkkkkkggk', ' kkssksskssdk ', '  kssksskssk  ', '  kssssssssk  ', '   kssssnnk   ', '    kkkkkk    ']
const COIN = ['  kkkk  ', ' kyyyyk ', 'kywyyook', 'kywyyook', 'kywyyook', 'kywyyook', 'kywyyook', 'kywyyook', 'kywyyook', ' kyyook ', '  kkkk  ']
const MARK = ['  kkkk  ', ' kk  kk ', '     kk ', '    kk  ', '   kk   ', '        ', '   kk   ']

const block = (x, kind) =>
  `<g transform="translate(${x} -480)"><path d="M0 0H112V112H0Z" fill="#1b1b1b"/>${
    kind === 'ask'
      ? `<path d="M7 7H105V105H7Z" fill="#ffb02e"/><path d="M7 7H105V14H14V105H7Z" fill="#ffe08a"/><path d="M18 18h9v9h-9ZM85 18h9v9h-9ZM18 85h9v9h-9ZM85 85h9v9h-9Z" fill="#a34e12"/><g transform="translate(20 21)">${pixels(MARK, 9)}</g>`
      : `<path d="M7 7H105V32H7ZM7 39H52V66H7ZM59 39H105V66H59ZM7 73H28V105H7ZM35 73H78V105H35ZM85 73H105V105H85Z" fill="#c8602a"/><path d="M7 7H105V13H7ZM7 39H52V45H7ZM59 39H105V45H59ZM7 73H28V79H7ZM35 73H78V79H35ZM85 73H105V79H85Z" fill="#f2a06c"/>`
  }</g>`
const pipe = (x, h) =>
  `<g transform="translate(${x} ${-h})"><path d="M12 60H168V${h}H12Z" fill="#1b1b1b"/><path d="M20 60H160V${h}H20Z" fill="#1fae3c"/><path d="M34 60H58V${h}H34Z" fill="#a6f08a"/><path d="M132 60H160V${h}H132Z" fill="#0d7a2b"/><path d="M0 0H180V68H0Z" fill="#1b1b1b"/><path d="M8 8H172V60H8Z" fill="#1fae3c"/><path d="M24 8H54V60H24Z" fill="#a6f08a"/><path d="M144 8H172V60H144Z" fill="#0d7a2b"/></g>`
// A half circle, or part of one, in steps of a pixel.
const dome = (x, y, r, color, cell = 16) =>
  Array.from({ length: Math.floor(r / cell) }, (_, i) => {
    const half = Math.round(Math.sqrt(r * r - (i * cell) ** 2) / cell) * cell
    return `<rect x="${x - half}" y="${y - (i + 1) * cell}" width="${half * 2}" height="${cell}" fill="${color}"/>`
  }).join('')
const hill = (x, r, light, dark) =>
  dome(x, 0, r + 16, '#1b1b1b') + dome(x, 0, r, light) + [-0.35, 0.05, 0.42].map((dx, i) => `<path d="M${Math.round(x + dx * r)} ${-r * (0.45 + (i % 2) * 0.2)}h16v48h-16Z" fill="${dark}"/>`).join('')
const puffs = (x, y, color) => dome(x, y, 48, color) + dome(x + 64, y, 80, color) + dome(x + 136, y, 56, color)

// Letters with hard pixel edges, for any name: drawn tiny, with every half-covered pixel
// made whole or dropped. Returns a picture and its size.
function pixelText(text, color) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const font = '900 15px Verdana, sans-serif'
  ctx.font = font
  canvas.width = Math.ceil(ctx.measureText(text).width) + 3
  canvas.height = 19
  ctx.font = font
  // A hard shadow, so that white words still show on a white cloud.
  ctx.fillStyle = '#1b1b1b'
  ctx.fillText(text, 2, 15)
  ctx.fillStyle = color
  ctx.fillText(text, 1, 14)
  const letters = ctx.getImageData(0, 0, canvas.width, canvas.height)
  for (let i = 3; i < letters.data.length; i += 4) letters.data[i] = letters.data[i] > 120 ? 255 : 0
  ctx.putImageData(letters, 0, 0)
  return { href: canvas.toDataURL(), width: canvas.width, height: canvas.height }
}

export function run(container, { winner } = {}) {
  const name = (winner ?? 'Player 1').toUpperCase()
  // The stage takes the shape of the window: x 0 is the middle, y 0 is the ground.
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth()
  const H = (W * window.innerHeight) / window.innerWidth
  const top = -H * 0.8
  const middle = top + H / 2
  // A wide screen stands further back, to show a good stretch of the level. The words don't shrink
  // with it. `span` and `sky` are how wide the level is, and how high, in its own units.
  const zoom = wide ? 0.58 : 1
  const [span, sky] = [W / zoom, top / zoom]
  const reach = span / 2 + SPEED * duration + 400
  const hitX = SPEED * BUMP
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const hud = wide ? 74 : 50

  const { root, move } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs><pattern id="m1up-ground" width="112" height="112" patternUnits="userSpaceOnUse"><path d="M0 0H112V112H0Z" fill="#1b1b1b"/><path d="M7 7H105V105H7Z" fill="#c8602a"/><path d="M7 7H105V21H21V105H7Z" fill="#f7b98a"/><path d="M91 28H105V105H28V91H91Z" fill="#8a3a12"/></pattern></defs>
      <g transform="scale(${zoom})">
      <g shape-rendering="crispEdges">
        <path d="M${-span} ${sky}H${span}V20H${-span}Z" fill="#6ba4ff"/>
        <g class="m1up-far">${every(Math.ceil(span / 430) + 2, (i) => puffs(-span / 2 + i * 430, Math.round(sky * (0.56 + ((i * 2) % 5) * 0.07)), '#fff'))}</g>
        <g class="m1up-mid">${every(Math.ceil(span / 470) + 4, (i) => hill(-span / 2 + 120 + i * 470, i % 2 ? 176 : 288, i % 2 ? '#5fd35a' : '#2fb344', i % 2 ? '#2fb344' : '#0d7a2b'))}</g>
        <g class="m1up-near">
          ${every(Math.ceil((span / 2 + reach) / 760), (i) => puffs(-span / 2 + 200 + i * 760, 0, '#5fd35a'))}
          ${pipe(-W / 2 + 60, 200)}${wide ? pipe(-span / 2 + 90, 280) + pipe(hitX + 1900, 280) + pipe(hitX + 2450, 200) : ''}${pipe(hitX + 620, 250)}${pipe(hitX + 1250, 180)}
          <path d="M${-span} 0H${reach}V${Math.ceil(H / zoom / 112) * 112}H${-span}Z" fill="url(#m1up-ground)"/>
          ${every(COINS, (i) => `<g class="m1up-coin${i}"><g transform="translate(${SPEED * (COIN_AT + i * 110) - 32} -190)">${pixels(COIN, 8)}</g></g>`)}
          ${block(hitX - 280, 'ask')}${block(hitX - 168, 'brick')}${block(hitX + 56, 'brick')}${block(hitX + 168, 'ask')}
          <g class="m1up-hit">${block(hitX - 56, 'ask')}</g>
          <g class="m1up-used"><path transform="translate(${hitX - 56} -480)" d="M0 0H112V112H0Z" fill="#1b1b1b"/><path transform="translate(${hitX - 56} -480)" d="M7 7H105V105H7Z" fill="#a9683a"/></g>
        </g>
        <g class="m1up-mushroom"><g transform="translate(-63 -606)">${pixels(MUSHROOM, 9)}</g></g>
      </g>
      <g class="m1up-runner"><image href="/images/mario.gif" x="-140" y="-276" width="280" height="280" style="image-rendering:pixelated"/></g>
      <g class="m1up-float"><image class="m1up-1up"/></g>
      </g>
      <g class="m1up-hud"><image class="m1up-who"/><image class="m1up-coins"/><image class="m1up-world"/></g>
      <g class="m1up-lives"><path d="M${-W} ${top - 50}H${W}V${H}H${-W}Z" fill="#000"/>
        <image class="m1up-name"/><image class="m1up-count"/><image class="m1up-terms"/>
        <image href="/images/mario.gif" x="${wide ? -400 : -370}" y="${middle - 190}" width="280" height="280" style="image-rendering:pixelated"/></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${top} ${W} ${H}`)

  // x is the middle of the words, or their left or right edge.
  const words = (selector, text, { x = 0, y, size, room = W * 0.9, color = '#fff', align = 0.5 }) => {
    const { href, width, height } = pixelText(text, color)
    const unit = Math.min(size / height, room / width)
    const el = root.querySelector(selector)
    const box = { href, x: x - width * unit * align, y: y - (height * unit) / 2, width: width * unit, height: height * unit }
    for (const key of Object.keys(box)) el.setAttribute(key, box[key])
    el.style.imageRendering = 'pixelated'
  }
  const edge = W / 2 - 40
  const coins = (n) => words('.m1up-coins', `COINS ${n}`, { x: wide ? 100 : edge, y: top + 60, size: hud, room: W * 0.3, align: wide ? 0.5 : 1 })
  words('.m1up-who', name, { x: -edge, y: top + 60, size: hud, room: wide ? W * 0.42 : W * 0.55, align: 0 })
  if (wide) words('.m1up-world', 'WORLD 9-00', { x: edge, y: top + 60, size: hud, room: W * 0.3, align: 1 })
  coins(0)
  words('.m1up-1up', '1-UP', { y: -350, size: wide ? 170 : 130 })
  words('.m1up-name', name, { y: middle - 260, size: 150, color: '#ffd23f' })
  words('.m1up-terms', 'GOOD FOR ONE MORE STAND-UP', { y: middle + 200, size: 90, color: '#7dff9b' })
  const lives = (n) => words('.m1up-count', `× ${n}`, { x: wide ? -60 : -90, y: middle - 30, size: 230, room: W * 0.55, align: 0 })
  lives(1)

  const scroll = (selector, speed) => move(selector, [{ transform: 'none' }, { transform: `translateX(${-speed * duration}px)` }], { ms: duration, easing: 'linear' })
  scroll('.m1up-far', 0.06)
  scroll('.m1up-mid', 0.22)
  scroll('.m1up-near', SPEED)

  move('.m1up-runner', [{ transform: `translateX(${-span / 2 - 200}px)` }, { transform: 'none' }], { ms: 750 })
  move('.m1up-runner', [{ transform: 'none', easing: 'ease-out' }, { transform: 'translateY(-146px)', offset: 0.5, easing: 'ease-in' }, { transform: 'none' }], { ms: 600, at: BUMP - 300, fill: 'none' })
  for (let i = 0; i < COINS; i++) {
    const at = COIN_AT + i * 110
    move(`.m1up-coin${i}`, [{ opacity: 1 }, { opacity: 0 }], { ms: 1, at })
    later(() => {
      coins(i + 1)
      if (i % 2 === 0) playCoin()
    }, at)
  }
  move('.m1up-used', [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: BUMP })
  for (const part of ['.m1up-hit', '.m1up-used']) move(part, [{ transform: 'none' }, { transform: 'translateY(-46px)', offset: 0.4 }, { transform: 'none' }], { ms: 240, at: BUMP, fill: 'none' })
  // The mushroom rises out of the block, hangs there long enough to be seen, then is caught.
  move('.m1up-mushroom', [{ opacity: 0, transform: 'translateY(126px)' }, { opacity: 1, transform: 'translateY(110px)', offset: 0.02 }, { opacity: 1, transform: 'translateY(-30px)', offset: 0.45, easing: 'ease-in' }, { opacity: 1, transform: 'translateY(340px)', offset: 0.98 }, { opacity: 0, transform: 'translateY(340px)' }], { ms: CATCH - BUMP, at: BUMP })
  move('.m1up-float', [{ opacity: 0, transform: 'translateY(70px)' }, { opacity: 1, transform: 'none', offset: 0.25 }, { opacity: 1, transform: 'translateY(-60px)' }], { ms: 550, at: CATCH })
  move('.m1up-lives', [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: LIVES })
  move('.m1up-terms', [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: LIVES + 950 })

  later(playThump, BUMP)
  later(() => playSample('/sounds/mario-1-up.mp3'), CATCH)
  // One life, then far more than anybody asked for.
  for (let i = 1; i <= 14; i++) later(() => lives(1 + i * 7), LIVES + 350 + i * 38)
  later(() => playArpeggio(), LIVES + 950)
}
