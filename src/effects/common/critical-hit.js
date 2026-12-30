// Critical Hit: a twenty on the big die, and for once the plan simply works.
import { screenShake } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playFanfare, playThump } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#4a2a16'

const [ROLL, SHOUT] = [1150, 1300]
const BOUNCES = [330, 650, 890]
const DEEDS = ['PERSUADES THE CLIENT', 'CHARMS THE STAKEHOLDERS', 'DISARMS THE DEADLINE', 'SEES THROUGH THE ESTIMATE']

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const minus = (a, b) => a.map((v, i) => v - b[i])
const unit = (a) => a.map((v) => v / Math.hypot(...a))

// The die: 12 corners, and every three of them that are neighbours make a face.
const G = (1 + Math.sqrt(5)) / 2
const CORNERS = [-1, 1].flatMap((a) => [-G, G].flatMap((b) => [[0, a, b], [a, b, 0], [b, 0, a]])).map(unit)
const near = (a, b) => Math.hypot(...minus(a, b)) < 1.1
const FACES = []
CORNERS.forEach((a, i) => CORNERS.forEach((b, j) => CORNERS.forEach((c, k) => {
  if (i < j && j < k && near(a, b) && near(b, c) && near(a, c)) FACES.push(dot(cross(minus(b, a), minus(c, a)), a) > 0 ? [a, b, c] : [a, c, b])
})))
const NUMBERS = [20, 8, 14, 2, 17, 5, 11, 19, 3, 13, 7, 16, 1, 10, 6, 18, 4, 12, 9, 15]
// Turned so that the first face looks straight at us with a corner up. Here y points down.
const Z = unit(FACES[0].reduce((sum, p) => sum.map((v, i) => v + p[i]), [0, 0, 0]))
const Y = unit(minus(Z.map((v) => v * dot(FACES[0][0], Z)), FACES[0][0]))
const X = cross(Y, Z)
const DIE = FACES.map((face) => face.map((p) => [dot(p, X), dot(p, Y), dot(p, Z)]))
const LIGHT = unit([-0.5, -0.75, 0.75])

function drawDie(ctx, size, angle) {
  const [s, c] = [Math.sin(angle), Math.cos(angle)]
  const [s2, c2] = [Math.sin(angle * 0.35), Math.cos(angle * 0.35)]
  // Over its side as it travels, with a slower turn on top.
  const turn = ([x, y, z]) => {
    const [x1, z1] = [x * c + z * s, z * c - x * s]
    return [x1 * c2 - y * s2, x1 * s2 + y * c2, z1]
  }
  ctx.lineJoin = 'round'
  DIE.forEach((face, i) => {
    const [a, b, d] = face.map(turn)
    const middle = [0, 1, 2].map((n) => (a[n] + b[n] + d[n]) / 3)
    if (middle[2] <= 0) return
    const light = Math.max(0, dot(unit(middle), LIGHT))
    const path = new Path2D(`M${[a, b, d].map((p) => `${p[0] * size} ${p[1] * size}`).join('L')}Z`)
    const shade = ctx.createLinearGradient(a[0] * size, a[1] * size, ((b[0] + d[0]) / 2) * size, ((b[1] + d[1]) / 2) * size)
    shade.addColorStop(0, `hsl(352 85% ${20 + light * 42}%)`)
    shade.addColorStop(1, `hsl(345 90% ${11 + light * 30}%)`)
    ctx.fillStyle = shade
    ctx.fill(path)
    ctx.strokeStyle = `hsl(40 85% ${42 + light * 32}%)`
    ctx.lineWidth = size * 0.022
    ctx.stroke(path)
    // The number lies in the face: its own right and down, as we see them from here.
    const down = unit(minus(middle, a))
    const right = cross(down, unit(middle))
    ctx.save()
    ctx.transform(right[0], right[1], down[0], down[1], middle[0] * size, middle[1] * size)
    ctx.fillStyle = '#ffe9a8'
    ctx.font = `900 ${size * (i ? 0.3 : 0.4)}px Georgia, serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(NUMBERS[i] === 6 || NUMBERS[i] === 9 ? `${NUMBERS[i]}.` : NUMBERS[i], 0, size * 0.05)
    ctx.restore()
  })
}

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const [left, top] = [-W / 2, -H / 2]
  const name = (winner || 'The Hero').toUpperCase()
  const deed = DEEDS[Math.floor(Math.random() * DEEDS.length)]
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const R = wide ? 225 : 270
  const dieY = wide ? -95 : -H * 0.06
  const textY = wide ? -top - 170 : H * 0.29
  const plank = 150
  const INK = '#6b3f1d'

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <radialGradient id="crit-lamp"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".4"/><stop offset=".55" stop-color="#2a1206" stop-opacity=".1"/><stop offset="1" stop-color="#120600" stop-opacity=".85"/></radialGradient>
        <radialGradient id="crit-paper"><stop offset="0" stop-color="#f7e6b8"/><stop offset=".75" stop-color="#e6c988"/><stop offset="1" stop-color="#b98d4c"/></radialGradient>
        <radialGradient id="crit-burst"><stop offset="0" stop-color="#fff6c8"/><stop offset=".5" stop-color="#ffc928" stop-opacity=".75"/><stop offset="1" stop-color="#ff9a00" stop-opacity="0"/></radialGradient>
      </defs>
      ${every(Math.ceil(H / plank), (i) => `<g transform="translate(${left} ${top + i * plank})"><path d="M0 0H${W}V${plank}H0Z" fill="${['#8a5128', '#7a4520', '#94592e'][i % 3]}"/>${every(5, (n) => `<path d="M0 ${18 + n * 27}q${W * 0.2} ${((i * 7 + n * 5) % 5) * 6 - 12} ${W * 0.45} 0t${W * 0.55} ${(n % 3) * 5 - 5}" fill="none" stroke="#4f2a10" stroke-width="${2 + (n % 3)}" opacity=".45"/>`)}<ellipse cx="${W * ((i * 0.37 + 0.12) % 1)}" cy="75" rx="30" ry="11" fill="none" stroke="#4f2a10" stroke-width="5" opacity=".6"/><path d="M0 2H${W}" stroke="#2f1606" stroke-width="6"/></g>`)}
      <g transform="translate(0 ${wide ? -30 : -H * 0.06}) rotate(-4) scale(${wide ? '1 1' : '.62 1.25'})">
        <path d="M-640 -340Q-300 -372 0 -345T640 -352Q668 -100 645 60T650 350Q300 330 20 354T-645 342Q-622 100 -648 -40T-640 -340Z" fill="#0006" transform="translate(14 20)"/>
        <path d="M-640 -340Q-300 -372 0 -345T640 -352Q668 -100 645 60T650 350Q300 330 20 354T-645 342Q-622 100 -648 -40T-640 -340Z" fill="url(#crit-paper)"/>
        <g fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
          <path d="M-590 120Q-500 60 -470 130T-350 190T-300 300M610 -120Q520 -90 500 -170T390 -230T350 -320" fill="#9cc3b544"/>
          ${[[-520, -190], [-455, -160], [-390, -205], [430, 130], [500, 165], [560, 120]].map(([x, y]) => `<path d="M${x - 44} ${y + 50}L${x} ${y - 26}L${x + 44} ${y + 50}M${x} ${y - 26}L${x + 10} ${y + 10}L${x - 2} ${y + 30}"/>`).join('')}
          <path d="M-420 20Q-250 -120 -80 -40T260 60T470 -40" stroke="#b3202c" stroke-width="8" stroke-dasharray="24 20"/><path d="M450 -65L495 -15M495 -65L450 -15" stroke="#b3202c" stroke-width="13"/>
          <circle cx="-530" cy="-20" r="46"/><path d="M-530 -82L-518 -20L-530 42L-542 -20ZM-592 -20L-530 -32L-468 -20L-530 -8Z" fill="${INK}"/>
        </g>
        <g style="font-family:Georgia,serif;font-style:italic"><text x="-455" y="-74" text-anchor="middle" font-size="34" style="fill:${INK}">Mt. Legacy</text><text x="495" y="262" text-anchor="middle" font-size="34" style="fill:${INK}">Scope Creek</text></g>
      </g>
      <path d="M${-W} ${-H}H${W}V${H}H${-W}Z" fill="url(#crit-lamp)"/>
      <g transform="translate(0 ${dieY})"><g class="crit-burst"><circle r="${R * 1.9}" fill="url(#crit-burst)"/>${every(16, (i) => `<path d="M-16 ${-R * 1.12}L0 ${-R * (i % 2 ? 1.5 : 1.85)}L16 ${-R * 1.12}Z" transform="rotate(${i * 22.5})" fill="#fff0a8"/>`)}</g></g>`,
  })
  const svg = root.querySelector('svg')
  svg.setAttribute('viewBox', `${left} ${top} ${W} ${H}`)

  // The die is a canvas over the table, and the words are a second drawing over the die.
  const canvas = document.createElement('canvas')
  const scale = window.innerWidth / W
  const sharp = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = window.innerWidth * sharp
  canvas.height = window.innerHeight * sharp
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  const words = svg.cloneNode(false)
  const deedSize = fitSize(deed, wide ? 84 : 72, W * 0.9)
  words.innerHTML = `<g transform="translate(0 ${textY})" text-anchor="middle"><g class="crit-words">
    <path d="M${-W * 0.49} -84L${-W * 0.46} 10L${-W * 0.49} 150H${W * 0.49}L${W * 0.46} 10L${W * 0.49} -84Z" fill="#8f1022" stroke="#ffd23f" stroke-width="8"/>
    <text y="-100" font-size="${wide ? 120 : 112}" style="fill:#ffd23f;stroke:#2a0a05;stroke-width:22px;paint-order:stroke;stroke-linejoin:round">NATURAL 20!</text>
    <text class="crit-name" y="${wide ? 30 : 28}" font-size="${fitSize(name, wide ? 88 : 80, W * 0.86)}"></text><text y="${wide ? 118 : 112}" font-size="${deedSize}" style="fill:#ffe9a8">${deed}</text></g></g>`
  root.append(canvas, words)
  write('.crit-name', name)

  const ctx = canvas.getContext('2d')
  const start = performance.now()
  const still = prefersReducedMotion()
  const frame = () => {
    if (!canvas.isConnected) return
    const t = still ? ROLL : Math.min(ROLL, performance.now() - start)
    const rest = (1 - t / ROLL) ** 1.7
    // Each hop is lower than the one before it.
    const hop = [0, ...BOUNCES, ROLL].findLastIndex((at) => at <= t)
    const [from, to] = [[0, ...BOUNCES, ROLL][hop], [...BOUNCES, ROLL, ROLL + 1][hop]]
    const along = (t - from) / (to - from)
    const lift = 4 * along * (1 - along) * [230, 130, 60, 18, 0][hop]
    ctx.setTransform(scale * sharp, 0, 0, scale * sharp, canvas.width / 2, canvas.height / 2)
    ctx.clearRect(left, top, W, H)
    ctx.translate(-rest * (W / 2 + R * 1.6), dieY + rest * 60)
    ctx.fillStyle = `rgba(20,6,0,${0.5 - lift / 700})`
    ctx.beginPath()
    ctx.ellipse(26 + lift * 0.3, R * 0.72 + lift * 0.1, R * 0.95, R * 0.42, 0, 0, 7)
    ctx.fill()
    ctx.translate(0, -lift)
    drawDie(ctx, R, -rest * 13)
    if (t < ROLL) requestAnimationFrame(frame)
  }
  frame()

  move('.crit-burst', [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1.1) rotate(6deg)', offset: 0.2 }, { opacity: 0.9, transform: 'rotate(16deg)' }], { ms: duration - ROLL, at: ROLL })
  move('.crit-words', [{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(.96)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 240, at: SHOUT })

  for (const at of BOUNCES) later(playThump, at)
  later(() => {
    playFanfare()
    screenShake(container, { duration: 220 })
  }, SHOUT)
}
