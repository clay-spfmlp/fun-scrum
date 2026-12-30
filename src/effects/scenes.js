// Drawn scenes for the Legendary celebrations. Where primitives.js holds small effects that
// get combined, each function here is one whole scene, with its own art and its own story.
//
// Most of the art is original: these nod to famous movie and game moments without using
// anyone's footage. Real footage comes from NASA (the shuttle) and the Library of Congress (the
// boxing cats), both free to use, and The Magic Word and the toast use pictures the team supplied.
import { prefersReducedMotion, spawn } from './runtime'

// A full-screen stage drawn on a 1600x900 canvas that scales to fit. `move` animates parts of
// it. Under reduced motion every move jumps straight to its end, so the story still reads.
export function scene(container, { duration, background, svg = '', className = '' }) {
  const root = document.createElement('div')
  root.className = `wheel-fx-scene ${className}`
  root.setAttribute('aria-hidden', 'true')
  root.style.background = background
  root.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">${svg}</svg>`
  root.animate([{ opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 1, offset: 0.94 }, { opacity: 0 }], {
    duration,
    fill: 'both',
  })
  spawn(container, root, duration)

  const reduced = prefersReducedMotion()
  const move = (selector, keyframes, { ms = 600, at = 0, easing = 'ease-out', repeat = 1, alternate = false, fill = 'both' } = {}) => {
    root.querySelectorAll(selector).forEach((el) =>
      el.animate(keyframes, {
        duration: reduced ? 1 : ms,
        delay: at,
        easing,
        iterations: reduced ? 1 : repeat,
        direction: alternate && !reduced ? 'alternate' : 'normal',
        fill,
      }),
    )
  }
  // Names are typed in by people, so they go in as text and never through innerHTML.
  const write = (selector, text) => {
    root.querySelectorAll(selector).forEach((el) => {
      el.textContent = text
    })
  }
  return { root, move, write }
}

// How many units wide a full-screen drawing should be. An upright phone gets 860. Anything wider
// than it is tall gets at least 1600, and enough more that it is never under 900 tall: a browser
// window with its tabs and address bar is wider than 16:9, and would lose the bottom otherwise.
// `least` asks for more height than that, which stands the camera further back.
export function stageWidth(least = 900) {
  const shape = window.innerWidth / window.innerHeight
  return shape > 1 ? Math.max((1600 * least) / 900, Math.round(least * shape)) : 860
}

// SVG text can't shrink to fit by itself, and names vary from "Jo" to a full signature.
export function fitSize(text, size, width) {
  return Math.min(size, Math.floor(width / (Math.max(1, text.length) * 0.64)))
}

// A clip at full height, with a blurred copy of itself filling the rest of the screen.
export function cinema(container, { src, duration = 5000 } = {}) {
  const root = document.createElement('div')
  root.className = 'wheel-fx-cinema'
  root.style.animationDuration = `${duration}ms`
  for (const className of ['wheel-fx-cinema-back', 'wheel-fx-cinema-front']) {
    const img = document.createElement('img')
    img.className = className
    img.src = src
    img.alt = ''
    root.appendChild(img)
  }
  spawn(container, root, duration)
}

// Fireworks that behave like fireworks: a shell climbs, bursts, and the sparks fall and
// trail. canvas-confetti can only throw paper. `shots` are [ms, x, y] with x and y as 0-1.
export function realFireworks(container, { shots = [], colors = ['#ffd166', '#ffffff'], duration = 5000 } = {}) {
  const canvas = document.createElement('canvas')
  canvas.className = 'wheel-fx-fireworks'
  const width = (canvas.width = window.innerWidth)
  const height = (canvas.height = window.innerHeight)
  const ctx = canvas.getContext('2d')
  spawn(container, canvas, duration)

  const reach = Math.min(width, height) * 0.36
  const makeBurst = (x, y, color) => {
    // Every other shell is a clean ring; the rest fill in.
    const ring = Math.random() < 0.4
    return Array.from({ length: 150 }, () => {
      const angle = Math.random() * Math.PI * 2
      const speed = ring ? 0.92 + Math.random() * 0.08 : Math.sqrt(Math.random())
      return { x, y, color: Math.random() < 0.2 ? '#ffffff' : color, dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed }
    })
  }
  const drawBurst = (sparks, age) => {
    const life = age / 1500
    if (life >= 1) return
    const spread = (t) => reach * (1 - (1 - Math.min(1, t)) ** 3)
    const from = spread(Math.max(0, life - 0.07))
    const to = spread(life)
    const drop = (t) => height * 0.14 * t * t
    ctx.globalAlpha = (1 - life) ** 0.8
    for (const s of sparks) {
      ctx.strokeStyle = s.color
      ctx.beginPath()
      ctx.moveTo(s.x + s.dx * from, s.y + s.dy * from + drop(Math.max(0, life - 0.07)))
      ctx.lineTo(s.x + s.dx * to, s.y + s.dy * to + drop(life))
      ctx.stroke()
    }
  }

  const RISE_MS = 480
  const shells = shots.map(([at, x, y], i) => ({
    at,
    x: x * width,
    y: y * height,
    color: colors[i % colors.length],
    sparks: makeBurst(x * width, y * height, colors[i % colors.length]),
  }))
  ctx.lineCap = 'round'
  ctx.lineWidth = Math.max(2, Math.min(width, height) / 170)
  ctx.globalCompositeOperation = 'lighter'

  if (prefersReducedMotion()) {
    // One still picture of the sky at its best.
    shells.slice(0, 5).forEach((s) => drawBurst(s.sparks, 420))
    return
  }

  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    ctx.clearRect(0, 0, width, height)
    for (const shell of shells) {
      const age = now - began - shell.at
      if (age < 0) continue
      if (age < RISE_MS) {
        const t = 1 - (1 - age / RISE_MS) ** 2
        const y = height + (shell.y - height) * t
        ctx.globalAlpha = 1
        ctx.strokeStyle = '#ffe9b0'
        ctx.beginPath()
        ctx.moveTo(shell.x, y + 40 * (1 - t) + 6)
        ctx.lineTo(shell.x, y)
        ctx.stroke()
      } else drawBurst(shell.sparks, age - RISE_MS)
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

// The toast: a still picture brought to life. It opens a little close, then the camera eases
// back. Only the camera, the lights, the bubbles and the sky move; the
// person in the picture is never altered. The picture is used twice, whole and as a cut-out of
// the foreground, so fireworks can go off in between.
export function toastScene(container, { name = 'YOU', duration = 6300, fireworks } = {}) {
  // The picture is 1280x960, drawn at 1.25 times that on the 1600x900 stage.
  const at = (x, y) => [x * 1.25, y * 1.25 - 110]
  // An upright phone moves in on the face and the glass, with sky above and the name below.
  const tall = window.innerHeight > window.innerWidth
  const wide = tall ? 880 : stageWidth()
  const left = tall ? 205 : 800 - wide / 2
  const high = tall ? (wide * window.innerHeight) / window.innerWidth : 900
  const top = tall ? Math.max(-110 - (high - 1200) * 0.45, -500) : 0
  const middle = left + wide / 2
  const words = tall ? Math.min(top + high - 260, 1150) : 716
  const reframe = ({ root }) => {
    root.querySelector('svg').setAttribute('viewBox', `${left} ${top} ${wide} ${high}`)
    // On a wide screen the picture grows from the middle to reach both sides.
    if (!tall) root.querySelector('.camera').style.transformOrigin = '800px 380px'
  }
  const fill = tall ? 1 : wide / 1600
  const photo = (src) => `<image href="${src}" x="0" y="-110" width="1600" height="1200"/>`
  const lights = [[97, 330], [25, 190], [183, 82], [183, 128], [247, 57], [341, 30], [283, 170], [896, 220], [1030, 222], [1100, 268], [1135, 125], [887, 360], [867, 455], [1002, 460], [1113, 515], [1226, 500], [1207, 648], [1135, 846], [15, 625]]
  const fan = (x, flip) =>
    `<g transform="translate(${x} ${top}) scale(${flip} 1)" fill="none" stroke="#e8b84a" stroke-width="4">
      ${[60, 100, 140, 180].map((r) => `<path d="M0 ${r}A${r} ${r} 0 0 0 ${r} 0"/>`).join('')}
      <path d="M0 0 127 127M0 0 69 166M0 0 166 69"/><path d="M26 900V240M44 900V260"/></g>`
  const camera = ({ move }) =>
    move(
      '.camera',
      [
        { transform: `scale(${1.35 * fill})`, easing: 'linear' },
        { transform: `scale(${1.28 * fill})`, offset: 0.26, easing: 'cubic-bezier(.6,0,.2,1)' },
        { transform: `scale(${fill})`, offset: 0.41, easing: 'linear' },
        { transform: `scale(${1.08 * fill})` },
      ],
      { ms: duration, easing: 'linear' },
    )

  const back = scene(container, {
    duration,
    background: '#04070d',
    svg: `
      <defs><radialGradient id="fx-bokeh"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#ffeec2" stop-opacity=".7"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
        <linearGradient id="fx-sky" x1="0" y1="0" x2="0" y2="1"><stop offset=".52" stop-color="#04070d"/><stop offset="1" stop-color="#04070d" stop-opacity="0"/></linearGradient></defs>
      <g class="camera">${photo('/images/toast.webp')}
        ${lights.map(([x, y], i) => `<circle class="light l${i % 5}" cx="${at(x, y)[0]}" cy="${at(x, y)[1]}" r="${44 + (i % 3) * 14}" fill="url(#fx-bokeh)"/>`).join('')}</g>
      ${tall ? '<path d="M-1500-600H3100V160H-1500Z" fill="url(#fx-sky)"/>' : ''}`,
  })
  reframe(back)
  camera(back)
  for (let i = 0; i < 5; i++)
    back.move(`.l${i}`, [{ opacity: 0 }, { opacity: 0.85 }], { ms: 620 + i * 130, at: i * 170, repeat: Math.ceil(duration / 620), alternate: true, easing: 'ease-in-out' })

  fireworks?.()

  const front = scene(container, {
    duration,
    background: 'transparent',
    svg: `
      <defs><linearGradient id="fx-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04070d" stop-opacity="0"/><stop offset=".6" stop-color="#04070d" stop-opacity=".8"/><stop offset="1" stop-color="#04070d" stop-opacity="${tall ? 1 : 0.95}"/></linearGradient></defs>
      <g class="camera">${photo('/images/toast-front.webp')}
        ${Array.from({ length: 14 }, (_, i) => `<circle class="fizz f${i}" cx="${at(326 + ((i * 47) % 112), 0)[0]}" cy="${at(0, 588)[1]}" r="${2 + (i % 3)}" fill="#fffbe8"/>`).join('')}
        <path class="glint" d="M538 400 549 444 593 455 549 466 538 510 527 466 483 455 527 444Z" fill="#fff"/></g>
      <g class="frame">${fan(left, 1)}${fan(left + wide, -1)}</g>
      <g text-anchor="middle" class="words">
        <path d="M-1500 ${tall ? 760 : 560}H3100V${tall ? 1080 : 1000}H-1500Z" fill="url(#fx-floor)"/>${tall ? '<path d="M-1500 1079H3100V3000H-1500Z" fill="#04070d"/>' : ''}
        <text class="small" x="${middle}" y="${words}">HERE’S TO</text>
        <text class="name" x="${middle}" y="${words + 124}" font-size="${fitSize(name, 140, wide * 0.85)}"></text>
      </g>`,
  })
  reframe(front)
  camera(front)
  front.write('.name', name)
  for (let i = 0; i < 14; i++)
    front.move(`.f${i}`, [{ transform: 'none', opacity: 0 }, { opacity: 0.95, offset: 0.2 }, { transform: 'translateY(-105px)', opacity: 0 }], { ms: 800 + (i % 4) * 170, at: (i * 230) % 1000, repeat: 6, easing: 'linear' })
  front.move('.glint', [{ transform: 'scale(0) rotate(0deg)' }, { transform: 'scale(1.7) rotate(60deg)' }, { transform: 'scale(0) rotate(120deg)' }], { ms: 750, at: 2550 })
  front.move('.frame', [{ opacity: 0 }, { opacity: 1 }], { ms: 500, at: 2300 })
  front.move('.words', [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { ms: 450, at: 2750 })
}

// How a training montage always ends: the freeze-frame, at the top of the steps, at sunrise.
export function championFreeze(container, { src, name = 'THE CHAMP', duration = 3200 } = {}) {
  const ray = (i) => `<path d="M800 420 ${800 + 1700 * Math.cos(i)} ${420 + 1700 * Math.sin(i)} ${800 + 1700 * Math.cos(i + 0.2)} ${420 + 1700 * Math.sin(i + 0.2)}Z"/>`
  const column = (x) => `<path d="M${x - 26} 90H${x + 126}V118H${x - 26}ZM${x - 12} 118H${x + 112}V142H${x - 12}ZM${x} 142H${x + 100}V590H${x}ZM${x - 16} 590H${x + 116}V640H${x - 16}Z"/>
    <path d="M${x + 22} 142V590M${x + 50} 142V590M${x + 78} 142V590" stroke="#74365a" stroke-width="7"/>`
  // An upright phone moves in on the photograph, with the steps running on down to the bottom.
  const tall = window.innerHeight > window.innerWidth
  const high = tall ? (1040 * window.innerHeight) / window.innerWidth : 900
  const { root, move, write } = scene(container, {
    duration,
    background: 'linear-gradient(#3b1c5a, #c2436b 38%, #ff8a4c 66%, #ffd07a)',
    svg: `
      <g class="rays" fill="#ffe9a8" opacity=".3">${Array.from({ length: 16 }, (_, i) => ray((i * Math.PI) / 8)).join('')}</g>
      ${tall ? '' : `<path d="M-1500 40H3100V90H-1500Z" fill="#4a1f3d"/><g fill="#4a1f3d">${[-440, -190, 60, 1440, 1690, 1940].map(column).join('')}</g>`}
      ${Array.from({ length: tall ? 34 : 7 }, (_, i) => i).map((i) => `<path d="M${-700 - i * 60} ${630 + i * 52}H${2300 + i * 60}V${682 + i * 52}H${-700 - i * 60}Z" fill="${i % 2 ? '#7d3b4e' : '#6b3044'}"/><path d="M${-700 - i * 60} ${630 + i * 52}H${2300 + i * 60}v7H${-700 - i * 60}Z" fill="#ffc48f"/>`).join('')}
      <g class="photo"><g transform="rotate(-3 800 330)">
        <rect x="318" y="28" width="964" height="600" fill="#fffaf0"/><image x="338" y="48" width="924" height="539" preserveAspectRatio="xMidYMid slice"/>
      </g></g>
      <text class="shout champ" x="800" y="745" text-anchor="middle" font-size="${fitSize(name, 170, tall ? 980 : 1450)}"></text>
      <text class="shout champ" x="800" y="850" text-anchor="middle" font-size="84" style="fill:#fff">GOES THE DISTANCE</text>`,
  })
  if (tall) root.querySelector('svg').setAttribute('viewBox', `280 ${430 - high / 2} 1040 ${high}`)
  write('.champ:first-of-type', name)
  root.querySelector('.photo image').setAttribute('href', src)
  move('.rays', [{ transform: 'rotate(0deg)' }, { transform: 'rotate(40deg)' }], { ms: duration, easing: 'linear' })
  move('.photo', [{ transform: 'scale(1.9)' }, { transform: 'scale(1)' }], { ms: 260, easing: 'cubic-bezier(.2,1.5,.4,1)' })
  move('.champ', [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'scale(1)' }], { ms: 300, at: 380 })
}

