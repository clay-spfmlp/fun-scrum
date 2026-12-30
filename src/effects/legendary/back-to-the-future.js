// 88 Miles Per Hour: the car gets up to speed and vanishes. What stays behind is two burning tire
// tracks, a spinning license plate with the winner's name, and the time circuits.
import { flash, ringPulse, screenShake, starfield } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playClink, playRiser, playRumble, playSample, playThump, playWhoosh, playZap } from '../sound'

const CLIP = '/images/back-to-the-future.webp'
const MUSIC = '/sounds/1-1985-back-to-the-future.mp3'

export const duration = 7500
export const assets = [CLIP, MUSIC]
export const stage = '#04060f'

// The clip runs 3800 ms: the dashboard, the car from 600, the wide shot from 3000, and the bang at 3500.
const SPEED_UP = 2700
const GONE = 4000
const LANDS = 750

const FLAMES = 300 // on each track

const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
// Looks random, but is the same every time.
const scatter = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1

// --- Digits like the ones on the dashboard: fourteen bars each, in a 60 x 100 box. ---------------
const BARS = {
  a: 'M9 4H51', b: 'M56 9V45', c: 'M56 55V91', d: 'M9 96H51', e: 'M4 55V91', f: 'M4 9V45', g: 'M9 50H26', h: 'M34 50H51',
  i: 'M12 14L24 42', j: 'M30 12V42', k: 'M48 14L36 42', l: 'M12 86L24 58', m: 'M30 58V88', n: 'M48 86L36 58',
}
const GLYPHS = {
  0: 'abcdef', 1: 'bc', 2: 'abdegh', 3: 'abcdgh', 4: 'bcfgh', 5: 'acdfgh', 6: 'acdefgh', 7: 'abc', 8: 'abcdefgh', 9: 'abcdfgh',
  A: 'abcefgh', B: 'abcdhjm', C: 'adef', D: 'abcdjm', E: 'adefgh', F: 'aefgh', G: 'acdefh', J: 'bcde', L: 'def', M: 'bcefik',
  N: 'bcefin', O: 'abcdef', P: 'abefgh', R: 'abefghn', S: 'acdfgh', T: 'ajm', U: 'bcdef', V: 'efkl', Y: 'ikm',
}
const bars = (names) => [...names].map((bar) => BARS[bar]).join('')
const digits = (text, color, pitch = 76) =>
  [...text].map((c, i) => `<g transform="translate(${i * pitch} 0)" fill="none" stroke-linecap="round"><path d="${bars(Object.keys(BARS).join(''))}" stroke="${color}" stroke-opacity=".09" stroke-width="8"/><path d="${bars(GLYPHS[c] ?? '')}" stroke="${color}" stroke-opacity=".3" stroke-width="17"/><path d="${bars(GLYPHS[c] ?? '')}" stroke="${color}" stroke-width="8.5"/></g>`).join('')

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const two = (n) => String(n).padStart(2, '0')
const circuits = () => {
  const now = new Date()
  return [
    ['DESTINATION TIME', 'WHEN THIS STAND-UP ENDS', ['OCT', '21', '2085', '09', '00'], '#ff3b30'],
    ['PRESENT TIME', 'STILL ON THE FIRST UPDATE', [MONTHS[now.getMonth()], two(now.getDate()), String(now.getFullYear()), two(now.getHours()), two(now.getMinutes())], '#3dff6e'],
    ['LAST TIME DEPARTED', 'LAST STAND-UP THAT ENDED ON TIME', ['OCT', '26', '1985', '01', '21'], '#ffb52e'],
  ]
}

// One line of the time display. On a wide screen the words stand beside the digits, on a phone around them.
const circuit = ([label, joke, groups, color], i, wide) => {
  const size = wide ? 0.6 : 0.68
  const gap = wide ? 28 : 31
  let x = wide ? 0 : 27
  const cells = groups.map((text, n) => {
    const width = (text.length * 76 - 16) * size
    const cell = `<rect x="${x - 9}" y="-9" width="${width + 18}" height="${100 * size + 18}" rx="5" fill="#050203"/><g class="bf-digits${i}"><g transform="translate(${x} 0) scale(${size})">${digits(text, color)}</g></g>${n === 3 ? `<g class="bf-colon" fill="${color}"><circle cx="${x + width + gap / 2 + 1}" cy="${30 * size}" r="5"/><circle cx="${x + width + gap / 2 + 1}" cy="${72 * size}" r="5"/></g>` : ''}`
    x += width + gap
    return cell
  }).join('')
  const tape = (at, y, text, height, fill, ink, anchor) => {
    const width = text.length * height * 0.47 + 26
    return `<rect x="${anchor === 'middle' ? at - width / 2 : at}" y="${y}" width="${width}" height="${height}" rx="4" fill="${fill}"/><text x="${anchor === 'middle' ? at : at + width / 2}" y="${y + height * 0.76}" text-anchor="middle" font-size="${height * 0.72}" style="fill:${ink}" textLength="${width - 24}" lengthAdjust="spacingAndGlyphs">${text}</text>`
  }
  const words = (y) => `<text class="bf-joke" x="${wide ? x + 10 : 397}" y="${y}" text-anchor="${wide ? 'start' : 'middle'}" font-size="${wide ? 30 : 41}" textLength="${joke.length * (wide ? 17.4 : 24)}" lengthAdjust="spacingAndGlyphs" style="fill:${color}">${joke}</text>`
  return wide
    ? `<g transform="translate(-625 ${36 + i * 104})">${cells}${tape(x + 8, -10, label, 36, '#b3261e', '#fff')}${words(66)}</g>`
    : `<g transform="translate(-397 ${84 + i * 198})">${tape(397, -58, label, 40, '#b3261e', '#fff', 'middle')}${cells}${words(121)}</g>`
}

// The parking lot at night. x 0 is the middle, y 0 the top of the screen.
const lot = (W, H, horizon, wide) => `<defs>
    <linearGradient id="bf-sky" x2="0" y2="1"><stop stop-color="#04060f"/><stop offset=".7" stop-color="#14204a"/><stop offset="1" stop-color="#41406f"/></linearGradient>
    <linearGradient id="bf-road" x2="0" y2="1"><stop stop-color="#2b2c49"/><stop offset=".25" stop-color="#15182b"/><stop offset="1" stop-color="#080a14"/></linearGradient>
    <radialGradient id="bf-heat"><stop stop-color="#ff9a3d" stop-opacity=".75"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient>
    <radialGradient id="bf-bulb"><stop stop-color="#eaf4ff"/><stop offset=".25" stop-color="#9cc4ff" stop-opacity=".55"/><stop offset="1" stop-color="#9cc4ff" stop-opacity="0"/></radialGradient></defs>
  <rect x="${-W}" y="-50" width="${W * 2}" height="${horizon + 50}" fill="url(#bf-sky)"/>
  ${times(70, (i) => `<circle cx="${(scatter(i) - 0.5) * W}" cy="${scatter(i + 99) * horizon * 0.85}" r="${1 + scatter(i + 7) * 2.2}" fill="#dfe8ff" opacity="${0.3 + scatter(i + 31) * 0.6}"/>`)}
  <path d="M${-W} ${horizon}${times(44, (i) => `L${-W / 2 - 40 + (i * (W + 80)) / 43} ${horizon - 16 - scatter(i + 5) * 34}`)}L${W} ${horizon}z" fill="#0c0f22"/>
  <rect x="${-W}" y="${horizon}" width="${W * 2}" height="${H}" fill="url(#bf-road)"/>
  <ellipse cy="${horizon}" rx="${W * 0.42}" ry="80" fill="url(#bf-heat)"/>
  ${times(9, (i) => `<path d="M${(i - 4) * 62} ${horizon + 14}L${(i - 4) * 620} ${H + 80}" stroke="#aeb9dd" stroke-opacity=".2" stroke-width="5"/>`)}
  ${(wide ? [-690, -420, 420, 690] : [-370, -210, 210, 370]).map((x) => {
    const tall = Math.abs(x) * (wide ? 0.27 : 0.45)
    return `<path d="M${x} ${horizon + 6}v${-tall}" stroke="#0a0d1c" stroke-width="7"/><circle cx="${x}" cy="${horizon - tall}" r="${tall * 0.42}" fill="url(#bf-bulb)"/><path d="M${x} ${horizon + 12}v${tall * 1.1}" stroke="#9cc4ff" stroke-opacity=".16" stroke-width="16"/>`
  }).join('')}
  <g transform="translate(${wide ? 560 : 285} ${horizon + 4}) scale(${wide ? 0.78 : 0.92})"><path d="M-48 0V-66M48 0V-66" stroke="#0a0d1c" stroke-width="9"/><rect x="-92" y="-138" width="184" height="78" rx="6" fill="#f2ead2" stroke="#0a0d1c" stroke-width="6"/><path d="M-66-72l18-54 18 54z" fill="#1f7a45"/><text x="28" y="-103" text-anchor="middle" font-size="20" style="fill:#1f7a45">LONE PINE</text><text x="28" y="-76" text-anchor="middle" font-size="22" style="fill:#c4372b">MALL</text></g>`

// Two lines for a long name, cut at the space nearest the middle.
function nameLines(name) {
  const spaces = [...name.matchAll(/ /g)].map((m) => m.index)
  if (name.length < 15 || !spaces.length) return [name]
  const cut = spaces.reduce((a, b) => (Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a))
  return [name.slice(0, cut), name.slice(cut + 1)]
}

const plate = (lines) => {
  const size = Math.min(lines.length > 1 ? 112 : 190, ...lines.map((line) => fitSize(line, 190, 535)))
  const bolt = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="#6b7282"/><circle cx="${x - 3}" cy="${y - 3}" r="4" fill="#e9edf5"/>`
  return `<defs><linearGradient id="bf-metal" x2="1" y2="1"><stop stop-color="#fffdf2"/><stop offset=".45" stop-color="#f3ecd2"/><stop offset=".55" stop-color="#fffef8"/><stop offset="1" stop-color="#d8cda9"/></linearGradient></defs>
    <rect x="-330" y="-165" width="660" height="330" rx="28" fill="#8f97a8"/><rect x="-322" y="-159" width="644" height="318" rx="24" fill="url(#bf-metal)"/><rect x="-306" y="-143" width="612" height="286" rx="16" fill="none" stroke="#20389a" stroke-width="6"/>
    <text y="-92" text-anchor="middle" font-size="54" style="fill:#d23a2e;font-style:italic">Stand-uppia</text>
    ${lines.map((_, i) => {
      const y = lines.length > 1 ? 4 + i * 92 : 22 + size * 0.36
      return `<text class="bf-name" y="${y + 4}" text-anchor="middle" font-size="${size}" style="fill:#0d1a55"></text><text class="bf-name" y="${y}" text-anchor="middle" font-size="${size}" style="fill:#2747bd"></text>`
    }).join('')}
    ${lines.length > 1 ? '' : '<text y="132" text-anchor="middle" font-size="27" style="fill:#d23a2e;letter-spacing:7px">OUT OF TIME</text>'}
    ${bolt(-250, -118)}${bolt(250, -118)}`
}

// A soft ball of light to build flames from. Stretched and added up, many of them look like fire.
function puff(color) {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 64
  const ctx = sprite.getContext('2d')
  const glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  glow.addColorStop(0, `rgba(${color},1)`)
  glow.addColorStop(0.45, `rgba(${color},.5)`)
  glow.addColorStop(1, `rgba(${color},0)`)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 64, 64)
  return sprite
}

// Two lines of fire from the camera to the horizon, lit one after the other as the car leaves.
function burn(root, { W, H, horizon, wide }) {
  const canvas = document.createElement('canvas')
  // Half size is plenty for something this soft, and keeps a phone at full speed.
  const scale = Math.min(1, 800 / Math.max(W, H))
  canvas.width = Math.round(W * scale)
  canvas.height = Math.round(H * scale)
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  root.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  const heat = ['255,236,170', '255,176,60', '255,104,22', '214,40,10'].map(puff)
  const smoke = puff('92,90,116')
  const spread = wide ? 640 : 400
  const depth = H + 40 - horizon
  const flames = [-1, 1].flatMap((side) => Array.from({ length: FLAMES }, (_, i) => {
    // More of them far away, where they are small.
    const near = 0.022 + (i / FLAMES) ** 1.9 * 1.05
    return { side, near, seed: scatter(i + side * 40), pace: 420 + scatter(i * 3 + side) * 420, lit: (1 - near) * 420 }
  }))
  const draw = (age) => {
    ctx.setTransform(scale, 0, 0, scale, (W / 2) * scale, 0)
    ctx.clearRect(-W / 2, 0, W, H)
    ctx.globalCompositeOperation = 'source-over'
    for (const f of flames) {
      if (f.seed > 0.2 || age < f.lit + 250) continue
      const t = ((age + f.seed * 9000) % 2300) / 2300
      const r = (70 + 200 * t) * (0.25 + f.near)
      ctx.globalAlpha = 0.24 * Math.sin(t * Math.PI)
      ctx.drawImage(smoke, f.side * spread * f.near + t * 90 * f.near - r, horizon + depth * f.near - (120 + 520 * t) * f.near - 60 * t - r, r * 2, r * 2)
    }
    ctx.globalCompositeOperation = 'lighter'
    for (const f of flames) {
      if (age < f.lit) continue
      const strength = Math.min(1, (age - f.lit) / 240)
      const t = ((age + f.seed * 5000) % f.pace) / f.pace
      const x = f.side * spread * f.near + (f.seed - 0.5) * 110 * f.near
      const y = horizon + depth * f.near
      const sway = Math.sin(age / 130 + f.seed * 30 + t * 4) * 26 * t * f.near
      const w = (12 + 50 * (1 - t)) * f.near * strength + 1.5
      const h = w * (1.7 + t * 2)
      const rise = 360 * t * f.near * (0.5 + f.seed) * strength
      ctx.globalAlpha = (1 - t) ** 0.7 * 0.5
      ctx.drawImage(heat[t < 0.1 ? 0 : t < 0.28 ? 1 : t < 0.68 ? 2 : 3], x + sway - w, y - rise - h, w * 2, h * 2)
      // The road is wet.
      ctx.globalAlpha = (1 - t) * 0.06
      ctx.drawImage(heat[2], x - w * 1.3, y, w * 2.6, h * 3.4)
    }
  }
  if (prefersReducedMotion()) {
    draw(1600)
    return
  }
  const began = performance.now()
  const frame = (now) => {
    if (!canvas.isConnected) return
    draw(now - began)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth()
  const unit = window.innerWidth / W
  const H = window.innerHeight / unit

  drive()
  later(aftermath, GONE)

  function drive() {
    const { root, move } = scene(container, { duration: GONE + 200, background: '#000' })
    // On a wide screen the whole clip. On a phone a window onto it, that follows the action: each shot is
    // [ms, part of the clip's width that shows, where its middle is].
    const boxW = window.innerWidth
    const boxH = wide ? window.innerHeight : Math.min(window.innerHeight * 0.5, boxW)
    const top = wide ? 0 : window.innerHeight * 0.06
    const shots = wide ? [[0, Math.min(1, (boxW * 250) / (480 * boxH)), 0.5]] : [[0, 0.7, 0.375], [600, 0.52, 0.6], [1500, 0.52, 0.57], [2300, 0.52, 0.52], [2990, 0.52, 0.52], [3000, 0.52, 0.73], [3450, 0.52, 0.66], [3600, 0.52, 0.5]]
    root.insertAdjacentHTML('beforeend', `<img src="${CLIP}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(26px) brightness(.5);scale:1.15">
      <div style="position:absolute;left:0;top:${top}px;width:100%;height:${boxH}px;overflow:hidden"><img class="bf-clip" src="${CLIP}" alt="" style="position:absolute;left:0;top:0;width:${boxW}px;transform-origin:0 0"></div>`)
    const natural = (boxW * 250) / 480
    const framing = ([at, part, middle]) => {
      const zoom = 1 / part
      return { at, transform: `translate(${boxW / 2 - middle * boxW * zoom}px, ${(boxH - natural * zoom) / 2}px) scale(${zoom})` }
    }
    const frames = shots.map(framing)
    // Shots start with a cut; within a shot the window slides.
    move('.bf-clip', [...frames, { ...frames.at(-1), at: GONE }].map(({ at, transform }) => ({ transform, offset: at / GONE, easing: at === 0 || at === 2990 ? 'steps(1)' : 'linear' })), { ms: GONE, easing: 'linear' })

    // The speed, in the same digits as the dashboard.
    const dial = document.createElement('div')
    dial.style.cssText = `position:absolute;background:rgba(10,4,0,.86);border-radius:${16 * unit}px;border:${4 * unit}px solid #4a2a10;${wide ? `right:${56 * unit}px;bottom:${44 * unit}px;width:${350 * unit}px;height:${196 * unit}px` : `left:${70 * unit}px;top:${top + boxH + 44 * unit}px;width:${720 * unit}px;height:${window.innerHeight - top - boxH - 120 * unit}px`}`
    root.appendChild(dial)
    const show = (speed) => {
      dial.innerHTML = `<svg viewBox="${wide ? '-18 -14 280 128' : '-14 -16 164 170'}">${digits(two(speed), '#ffab2e', wide ? 80 : 76)}<text x="${wide ? 158 : 68}" y="${wide ? 98 : 142}" ${wide ? '' : 'text-anchor="middle"'} font-size="36" style="fill:#ffab2e">MPH</text></svg>`
    }
    const steps = 30
    for (let i = 0; i <= steps; i++) later(() => show(Math.round(88 * (i / steps) ** 1.4)), (SPEED_UP * i) / steps)

    playSample(MUSIC, { maxDuration: 4300 })
    playRiser(2.6)
    ;[600, 1500, 2200].forEach((at) => later(() => {
      screenShake(container, { duration: 220 })
      playZap()
    }, at))
    later(() => {
      flash(container, { color: '#ffffff', duration: 220 })
      screenShake(container, { duration: 700 })
      starfield(container, { count: 90, duration: 1200, color: '#ffca3a' })
      ringPulse(container, { color: '#7bdff2', rings: 3 })
      playThump()
    }, SPEED_UP)
  }

  function aftermath() {
    const left = duration - GONE
    const horizon = wide ? 470 : 880
    const { root, move } = scene(container, { duration: left, background: stage, svg: lot(W, H, horizon, wide) })
    const box = `${-W / 2} 0 ${W} ${H}`
    root.firstElementChild.setAttribute('viewBox', box)
    burn(root, { W, H, horizon, wide })
    playWhoosh(0.9)
    playRumble(1.2)
    later(() => playRumble(2), 1300)

    // The time circuits.
    const [panelW, panelH] = wide ? [1310, 330] : [844, 640]
    root.insertAdjacentHTML('beforeend', `<svg class="bf-panel" viewBox="${box}"><g transform="translate(0 ${wide ? 18 : 34})"><rect x="${-panelW / 2}" width="${panelW}" height="${panelH}" rx="16" fill="#3a3f4b"/><rect x="${-panelW / 2 + 7}" y="7" width="${panelW - 14}" height="${panelH - 14}" rx="11" fill="#1a1c24"/>
      ${circuits().map((line, i) => circuit(line, i, wide)).join('')}</g></svg>`)
    move('.bf-panel', [{ transform: 'translateY(-60%)' }, { transform: 'translateY(1.5%)', offset: 0.75 }, { transform: 'none' }], { ms: 380, at: 180 })
    ;[0, 1, 2].forEach((i) => move(`.bf-digits${i}`, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0.2, offset: 0.4 }, { opacity: 1 }], { ms: 260, at: 480 + i * 130 }))
    move('.bf-colon', [{ opacity: 1, easing: 'steps(1)' }, { opacity: 0.15, offset: 0.5, easing: 'steps(1)' }, { opacity: 1 }], { ms: 1000, repeat: 4 })

    // The plate drops in spinning on its corner, wobbles like a coin, and lies still.
    const lines = nameLines((winner ?? 'OUTATIME').toUpperCase())
    const [plateW, plateY] = wide ? [590, 700] : [720, Math.min(H - 270, 1330)]
    const plateH = plateW / 2
    root.insertAdjacentHTML('beforeend', `<div style="position:absolute;left:${(W - plateW) / 2 * unit}px;top:${(plateY - plateH / 2) * unit}px;width:${plateW * unit}px;height:${plateH * unit}px;perspective:${1500 * unit}px">
      <div class="bf-shadow" style="position:absolute;inset:12% -4% -14%;background:radial-gradient(closest-side,rgba(4,5,12,.9),rgba(4,5,12,.6) 55%,transparent)"></div>
      <div class="bf-plate" style="position:absolute;inset:0;will-change:transform"><svg viewBox="-330 -165 660 330">${plate(lines)}</svg></div></div>`)
    root.querySelectorAll('.bf-name').forEach((el, i) => {
      el.textContent = lines[i >> 1]
    })
    const pose = (y, x, turn, spin, size = 1) => ({ transform: `translateY(${y * unit}px) rotateX(${x}deg) rotateZ(${turn}deg) rotateY(${spin}deg) scale(${size})` })
    move('.bf-plate', [
      { ...pose(-560, 0, -50, -1080, 0.2), opacity: 0 },
      { ...pose(-330, 10, -30, -720, 0.55), opacity: 1, offset: 0.2 },
      { ...pose(0, 30, 14, -180, 1), offset: 0.5, easing: 'ease-out' },
      { ...pose(-46, 10, -11, -40, 1.03), offset: 0.62, easing: 'ease-in' },
      { ...pose(0, 30, 2, 14, 1), offset: 0.74 },
      { ...pose(-8, 16, -6, -8, 1), offset: 0.84 },
      { ...pose(0, 24, -3, 4, 1), offset: 0.92 },
      { ...pose(0, 20, -4, 0, 1), opacity: 1 },
    ], { ms: LANDS * 2, easing: 'linear' })
    move('.bf-shadow', [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'none' }], { ms: LANDS })
    later(() => {
      playClink()
      screenShake(container, { duration: 160 })
    }, LANDS)
    later(playClink, LANDS * 1.48)
  }
}
