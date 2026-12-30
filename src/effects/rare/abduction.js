// A saucer visits an open-plan office in an open field. The cow has nothing to report, so they
// take the winner instead: desk, coffee, and the name, one letter at a time.
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playBeepBoop, playErrorChord, playPop, playRisingSweep, playRumble, playThump, playWhoosh } from '../sound'

export const duration = 4800
export const assets = ['/images/ufo.svg']
export const stage = '#060b22'

const [COW, REJECT, DESK, LIFT, GONE, NOTE] = [500, 1150, 1500, 1750, 3050, 3250]

const clamp = (n) => Math.max(0, Math.min(1, n))
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
const mix = (a, b, n) => a + (b - a) * n
// The same "random" number every time for the same i.
const noise = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const FONT = '"Arial Black", Inter, system-ui, sans-serif'

function fitFont(ctx, text, size, room) {
  ctx.font = `900 ${size}px ${FONT}`
  const wide = ctx.measureText(text).width
  if (wide > room) ctx.font = `900 ${(size * room) / wide}px ${FONT}`
}

// A long name goes on two lines, split at the space nearest the middle.
function nameLines(name) {
  if (name.length < 14 || !name.includes(' ')) return [name]
  const spaces = [...name].flatMap((c, i) => (c === ' ' ? [i] : []))
  const at = spaces.reduce((best, i) => (Math.abs(i - name.length / 2) < Math.abs(best - name.length / 2) ? i : best))
  return [name.slice(0, at), name.slice(at + 1)]
}

function shape(ctx, fill, path) {
  ctx.fillStyle = fill
  ctx.fill(new Path2D(path))
}

// Everything that never moves, painted once.
function paintField(ctx, W, H, u, horizon) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, '#060b22')
  sky.addColorStop(0.6, '#17275c')
  sky.addColorStop(1, '#4a5fa0')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#fff'
  for (let i = 0; i < 130; i++) {
    ctx.globalAlpha = 0.2 + noise(i, 3) * 0.7
    const size = 1 + noise(i, 4) * 1.6
    ctx.fillRect(noise(i) * W, noise(i, 2) * horizon * 0.85, size, size)
  }
  ctx.globalAlpha = 1

  const [mx, my, mr] = [W * 0.86, H * 0.17, u * 0.75]
  const halo = ctx.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 5)
  halo.addColorStop(0, '#dfe8ff66')
  halo.addColorStop(1, '#dfe8ff00')
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#f4f1dc'
  ctx.beginPath()
  ctx.arc(mx, my, mr, 0, 7)
  ctx.fill()
  ctx.fillStyle = '#d9d5bd'
  for (const [x, y, r] of [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.28], [0.35, -0.35, 0.13], [-0.25, 0.45, 0.12]]) {
    ctx.beginPath()
    ctx.arc(mx + x * mr, my + y * mr, r * mr, 0, 7)
    ctx.fill()
  }

  const hill = (color, base, height, wave) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, H)
    for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, base - height * (0.5 + 0.5 * Math.sin((x / u) * wave + wave * 9)))
    ctx.lineTo(W, H)
    ctx.fill()
  }
  hill('#22346e', horizon, u * 0.9, 0.42)
  hill('#16234f', horizon + u * 0.1, u * 0.45, 0.7)

  // The barn and its silo, with somebody still up.
  ctx.save()
  ctx.translate(W * 0.84, horizon + u * 0.12)
  ctx.scale(u, u)
  shape(ctx, '#0c1433', 'M-.9 0V-.8L-.65-1.25 0-1.5 .65-1.25 .9-.8V0ZM1.05 0V-1.6A.27 .27 0 0 1 1.59-1.6V0Z')
  shape(ctx, '#ffc65c', 'M-.15-1.12h.3v.24h-.3Z')
  ctx.restore()

  const grass = ctx.createLinearGradient(0, horizon, 0, H)
  grass.addColorStop(0, '#24523f')
  grass.addColorStop(1, '#0a2119')
  ctx.fillStyle = grass
  ctx.fillRect(0, horizon, W, H)
  ctx.lineCap = 'round'
  for (let i = 0; i < 900; i++) {
    const near = noise(i) ** 1.4
    const [x, y, tall] = [noise(i, 2) * W, horizon + near * (H - horizon), u * (0.05 + near * 0.22)]
    ctx.strokeStyle = noise(i, 3) > 0.5 ? '#3a7a5566' : '#08181277'
    ctx.lineWidth = 1 + near * 2
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (noise(i, 4) - 0.5) * tall, y - tall)
    ctx.stroke()
  }
}

// Drawn about 2.6 wide, with its hooves at 0, looking right.
function drawCow(ctx, scared) {
  shape(ctx, '#c9cfe0', 'M-.62-.7h.2V0h-.2ZM.5-.7h.2V0H.5Z')
  shape(ctx, '#f3a6b5', 'M-.4-.6Q-.2-.34 0-.6Z')
  const body = 'M-.95-1.2Q-.95-1.5-.6-1.5H.55Q.95-1.5 .95-1.1V-.85Q.9-.55 .5-.55H-.6Q-.95-.55-.95-.9Z'
  shape(ctx, '#f6f7fb', 'M-.88-.8h.24V0h-.24ZM.68-.8h.24V0H.68Z')
  shape(ctx, '#2a2c3d', 'M-.88-.12h.24V0h-.24ZM.68-.12h.24V0H.68ZM-.62-.12h.2V0h-.2ZM.5-.12h.2V0H.5Z')
  shape(ctx, '#f6f7fb', body)
  ctx.save()
  ctx.clip(new Path2D(body))
  shape(ctx, '#2a2c3d', 'M-1-1.6H-.45Q-.35-1.1-.7-1.05T-1-1.1ZM-.15-1.6H.4Q.5-1.25 .2-1.2 .1-.9-.15-1-.35-1.25-.15-1.6ZM.3-.7Q.55-1 .8-.8L.8-.5H.3Z')
  ctx.restore()
  ctx.strokeStyle = '#f6f7fb'
  ctx.lineWidth = 0.07
  ctx.stroke(new Path2D(scared ? 'M-.9-1.35Q-1.2-1.5-1.15-1.95' : 'M-.9-1.35Q-1.2-1.2-1.12-.7'))
  shape(ctx, '#2a2c3d', scared ? 'M-1.25-1.9h.2l-.1-.25Z' : 'M-1.22-.75h.2l-.1.28Z')

  ctx.save()
  ctx.translate(1.08, -1.5)
  // It looks up at the light.
  ctx.rotate(scared ? -0.45 : 0.08)
  shape(ctx, '#e8dcb8', 'M-.24-.3Q-.36-.45-.24-.6-.2-.42-.1-.36ZM.24-.3Q.36-.45 .24-.6 .2-.42 .1-.36Z')
  shape(ctx, '#2a2c3d', 'M-.24-.24Q-.55-.36-.6-.14-.42-.02-.24-.1ZM.24-.24Q.55-.36 .6-.14 .42-.02 .24-.1Z')
  shape(ctx, '#f6f7fb', 'M-.27-.2Q-.25-.4 0-.4T.27-.2L.2.25H-.2Z')
  shape(ctx, '#2a2c3d', 'M-.27-.2Q-.25-.4-.05-.4L-.06.02Q-.2.05-.24 0Z')
  shape(ctx, '#f3a6b5', 'M-.27.22Q-.27.05 0 .05T.27.22 0 .42-.27.22Z')
  const eye = scared ? 0.085 : 0.055
  for (const x of [-0.13, 0.13]) {
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(x, -0.12, eye, 0, 7)
    ctx.fill()
    ctx.fillStyle = '#10142b'
    ctx.beginPath()
    ctx.arc(x, -0.12, 0.04, 0, 7)
    ctx.fill()
  }
  shape(ctx, '#a8566a', scared ? 'M-.09.24a.09.1 0 1 0 .18 0 .09.1 0 1 0-.18 0Z' : 'M-.12.18h.06v.07h-.06ZM.06.18h.06v.07H.06Z')
  ctx.restore()
}

const DESK_PARTS = [
  { x: 0, y: 0, draw: (c) => {
    shape(c, '#6b4630', 'M-1.1-.95h.14V0h-.14ZM.96-.95h.14V0H.96Z')
    shape(c, '#8a5c3d', 'M.3-.95h.7v.55H.3Z')
    shape(c, '#c98d5c', 'M-1.25-1.08h2.5v.16h-2.5Z')
    shape(c, '#e8b98a', 'M.55-.72h.2v.06h-.2Z')
  } },
  { x: -0.15, y: -1.08, draw: (c) => {
    shape(c, '#39415e', 'M-.5-.68h1v.64h-1Z')
    shape(c, '#8fe3ff', 'M-.45-.63h.9v.52h-.9Z')
    shape(c, '#1d6f8f', 'M-.38-.54h.4v.06h-.4ZM-.28-.42h.55v.06h-.55ZM-.28-.3h.3v.06h-.3Z')
    shape(c, '#aab4d0', 'M-.6-.06H.6L.54.0H-.54Z')
  } },
  { x: 0.8, y: -1.08, draw: (c) => {
    shape(c, '#ff5d5d', 'M-.14-.3h.28V0h-.28ZM.14-.25h.13v.2H.14v-.06h.07v-.08H.14Z')
    shape(c, '#ffffff88', 'M-.05-.38q.1-.1 0-.2 .12.08.06.2Z')
  } },
]

export function run(container, { winner } = {}) {
  const name = (winner ?? 'YOU').toUpperCase()
  const [W, H] = [window.innerWidth, window.innerHeight]
  // One unit is about half a person, whatever the shape of the screen.
  const u = Math.min(W / 8.4, H / 9)
  const horizon = H * (H > W ? 0.68 : 0.62)
  const ground = horizon + u * 1.15
  const [cowX, deskX] = [Math.max(W * 0.17, u * 1.45), Math.max(W / 2, u * 4.9)]
  const nameY = Math.min(H * 0.93, ground + u * 1.35)
  const hoverY = Math.max(u * 1.75, ground - u * 5.2)
  const ratio = Math.min(2, window.devicePixelRatio || 1)

  const root = document.createElement('div')
  root.setAttribute('aria-hidden', 'true')
  root.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:42'
  const makeCanvas = () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: W * ratio, height: H * ratio })
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
    const ctx = canvas.getContext('2d')
    ctx.scale(ratio, ratio)
    root.appendChild(canvas)
    return ctx
  }
  paintField(makeCanvas(), W, H, u, horizon)
  const ctx = makeCanvas()
  const saucer = Object.assign(new Image(), { src: '/images/ufo.svg', alt: '' })
  const saucerWidth = u * 4
  saucer.style.cssText = `position:absolute;left:0;top:0;width:${saucerWidth}px;margin:${-saucerWidth * 0.34}px 0 0 ${-saucerWidth / 2}px`
  root.appendChild(saucer)

  const note = document.createElement('div')
  note.style.cssText = `position:absolute;left:50%;top:44%;width:${Math.min(W * 0.84, H * 0.86)}px;padding:1.1em .8em 1em;box-sizing:border-box;
    translate:-50% -50%;background:linear-gradient(#ffe56b,#ffd23d);color:#2b2410;text-align:center;line-height:1.08;opacity:0;
    font:900 ${Math.min(W * 0.088, H * 0.082)}px ${FONT};box-shadow:0 .5em 1em #0009`
  const signed = document.createElement('div')
  signed.style.cssText = 'font-size:.56em;margin-top:.8em;overflow-wrap:anywhere;white-space:pre-line'
  note.append('THEY WANTED A STATUS UPDATE.', signed)
  signed.textContent = `Back in 2 minutes.\n${winner ?? 'You'}`
  root.appendChild(note)
  root.animate([{ opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, root, duration)

  const lines = H > W ? nameLines(name) : [name]
  fitFont(ctx, lines.reduce((a, b) => (b.length > a.length ? b : a)), u * 1.05, W * 0.92)
  const nameFont = ctx.font
  const letters = lines.flatMap((line, row) => {
    const left = (W - ctx.measureText(line).width) / 2
    return [...line].map((char, i) => ({
      char,
      x: left + ctx.measureText(line.slice(0, i)).width + ctx.measureText(char).width / 2,
      y: nameY + row * u * 1.1,
      at: LIFT + 350 + ((row + i / line.length) / lines.length) * 600,
    }))
  })

  const saucerAt = (t) => {
    const arrive = smooth(t / COW)
    const across = smooth((t - REJECT) / (DESK - REJECT))
    const leave = clamp((t - GONE) / 330) ** 2
    const x = mix(mix(mix(W + saucerWidth, cowX, arrive), deskX, across), W * 0.72, leave)
    const y = mix(hoverY + Math.sin(t / 170) * u * 0.08, H * 0.05, leave)
    return { x, y, size: 1 - leave, tilt: (1 - arrive) * -14 + Math.sin(across * Math.PI) * 12 }
  }

  const drawBeam = (x, y, strength) => {
    if (strength <= 0) return
    const [top, wide] = [u * 0.7, u * 2.5]
    const beam = ctx.createLinearGradient(0, y, 0, ground + u)
    beam.addColorStop(0, '#d5ffc4')
    beam.addColorStop(1, '#39ff1455')
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = strength * 0.62
    ctx.fillStyle = beam
    ctx.beginPath()
    ctx.moveTo(x - top, y)
    ctx.lineTo(x + top, y)
    ctx.lineTo(x + wide, ground + u * 0.1)
    ctx.ellipse(x, ground + u * 0.1, wide, u * 0.55, 0, 0, Math.PI)
    ctx.fill()
    ctx.restore()
  }

  // Up the beam to the saucer, shrinking and turning on the way.
  const lifted = (x, y, at, t, ms, saucerPos, draw) => {
    const up = clamp((t - at) / ms) ** 1.8
    if (up >= 1) return
    ctx.save()
    ctx.translate(mix(x, saucerPos.x, up), mix(y, saucerPos.y + u * 0.5, up))
    ctx.rotate(up * 2.2 * (x < saucerPos.x ? 1 : -1))
    ctx.scale(1 - up * 0.8, 1 - up * 0.8)
    draw()
    ctx.restore()
  }

  // What the saucer thinks of whatever is under it.
  const verdict = (text, color, ship, side) => {
    ctx.font = `900 ${u * 0.52}px ${FONT}`
    const half = ctx.measureText(text).width / 2 + u * 0.25
    // Beside the saucer, or above it on a phone.
    const x = H > W ? ship.x : ship.x + side * (saucerWidth / 2 + half + u * 0.2)
    const y = H > W ? ship.y - u * 1.9 : ship.y
    const middle = Math.max(half + 8, Math.min(W - half - 8, x))
    ctx.fillStyle = '#04110ae6'
    ctx.strokeStyle = color
    ctx.lineWidth = u * 0.05
    ctx.beginPath()
    ctx.roundRect(middle - half, y - u * 0.42, half * 2, u * 0.84, u * 0.12)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = color
    ctx.fillText(text, middle, y)
  }

  const reduced = prefersReducedMotion()
  const draw = (t) => {
    ctx.clearRect(0, 0, W, H)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const ship = saucerAt(t)
    saucer.style.transform = `translate(${ship.x}px,${ship.y}px) rotate(${ship.tilt}deg) scale(${ship.size})`

    // The sign that explains the desk.
    ctx.save()
    ctx.translate(deskX + u * 2.35, ground - u * 0.1)
    ctx.scale(u, u)
    shape(ctx, '#5c3d29', 'M-.07-1.5h.14V0h-.14Z')
    shape(ctx, '#e9dcc0', 'M-1-1.95H1v.85H-1Z')
    ctx.restore()
    ctx.fillStyle = '#3a2718'
    ctx.font = `900 ${u * 0.29}px ${FONT}`
    ctx.fillText('OPEN-PLAN', deskX + u * 2.35, ground - u * 1.8)
    ctx.fillText('OFFICE', deskX + u * 2.35, ground - u * 1.46)

    const onCow = clamp((t - COW + 80) / 120) * clamp((REJECT + 120 - t) / 120)
    const onDesk = clamp((t - DESK + 100) / 120) * clamp((GONE - t) / 100)
    drawBeam(ship.x, ship.y + u * 0.6, onCow + onDesk)

    // Up a little, then dropped.
    const hop = Math.sin(clamp((t - COW) / (REJECT + 200 - COW)) * Math.PI) * u * 0.75
    ctx.save()
    ctx.translate(cowX, ground - hop)
    ctx.scale(u * 0.98, u * 0.98)
    drawCow(ctx, t > COW)
    ctx.restore()

    DESK_PARTS.forEach((part, i) => {
      const at = LIFT + (DESK_PARTS.length - 1 - i) * 130
      lifted(deskX + part.x * u, ground + part.y * u, at, t, 650, ship, () => {
        ctx.scale(u, u)
        part.draw(ctx)
      })
    })
    for (const letter of letters) {
      lifted(letter.x, letter.y, letter.at, t, 420, ship, () => {
        ctx.font = nameFont
        ctx.lineJoin = 'round'
        ctx.lineWidth = u * 0.16
        ctx.strokeStyle = '#04120c'
        ctx.strokeText(letter.char, 0, 0)
        ctx.fillStyle = '#ffd166'
        ctx.fillText(letter.char, 0, 0)
      })
    }

    if (t > COW + 150 && t < REJECT + 100) verdict('COW: NO UPDATES', '#ff8a8a', { x: cowX, y: ship.y }, 1)
    if (t > DESK + 50 && t < GONE) verdict('DEVELOPER: TAKE', '#7dff5e', ship, -1)

    // A last twinkle where the saucer went.
    const twinkle = Math.sin(clamp((t - GONE - 300) / 350) * Math.PI) * u * 0.7
    ctx.save()
    ctx.translate(W * 0.72, H * 0.05)
    ctx.scale(twinkle, twinkle)
    shape(ctx, '#f2ffe9', 'M0-1 .1-.1 1 0 .1.1 0 1-.1.1-1 0-.1-.1Z')
    ctx.restore()

    const fall = clamp((t - NOTE) / 550)
    note.style.opacity = clamp(fall * 6)
    const sway = Math.sin(fall * Math.PI * 2) * (1 - fall)
    note.style.transform = `translate(${sway * u * 1.5}px,${(1 - smooth(fall)) * -H * 0.75}px) rotate(${-3 + sway * 16}deg)`
  }

  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!root.isConnected) return
    const t = Math.max(0, now - began)
    // Reduced motion gets three still pictures: the cow, the desk, the note.
    draw(reduced ? (t < DESK ? COW + 350 : t < NOTE ? LIFT : duration) : t)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  playRumble(0.9)
  later(playBeepBoop, COW)
  later(playErrorChord, REJECT - 150)
  later(playThump, REJECT + 200)
  later(playRisingSweep, LIFT)
  later(playRisingSweep, LIFT + 600)
  later(() => playWhoosh(0.5), GONE)
  later(playPop, NOTE + 500)
}
