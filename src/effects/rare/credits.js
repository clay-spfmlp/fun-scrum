// The stand-up as an 80s blockbuster: title, stars and crew over a neon sunset, a cut to black,
// and then the scene after the credits that everybody stays for.
import { flash } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playRumble, playSample, playThump } from '../sound'

export const duration = 6500
export const assets = ['/sounds/stranger-things-5-end-credits-netflix-3.mp3']
export const stage = '#0b0320'

const CARDS_AT = [1350, 2300, 3200, 4050]
const [BLACK, RETURN, TOMORROW] = [4850, 5050, 5450]

const CAST_ROLES = [
  'THE MERGE CONFLICT',
  'THE ONE STILL ON MUTE',
  'LORD OF THE BACKLOG',
  'THE YAK SHAVER',
  'SCRUM MASTER OF DISGUISE',
  'KEEPER OF THE FLAKY TEST',
  '“QUICK QUESTION”',
  'SENIOR VIBE ARCHITECT',
  'HERO OF THE HOTFIX',
  'THE RUBBER DUCK',
]
const CREW = [
  ['CATERING', 'COLD COFFEE'],
  ['CASTING BY', 'A SPINNING WHEEL'],
  ['CINEMATOGRAPHY', 'ONE UNWASHED WEBCAM'],
  ['EDITED BY', 'RUTHLESS SCOPE CUTS'],
  ['STUNTS', 'WHOEVER DEPLOYED ON FRIDAY'],
  ['FILMED ON LOCATION', 'IN MEETING ROOM B'],
]

const clamp = (n) => Math.max(0, Math.min(1, n))
const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n))
// The same "random" number every time for the same i.
const noise = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const shuffled = (list) => [...list].sort(() => Math.random() - 0.5)
const FONT = '"Arial Black", Inter, system-ui, sans-serif'

function fitFont(ctx, text, size, room) {
  ctx.font = `900 ${size}px ${FONT}`
  const wide = ctx.measureText(text).width
  const fitted = wide > room ? (size * room) / wide : size
  ctx.font = `900 ${fitted}px ${FONT}`
  return fitted
}

// Breaks text at its spaces into lines of about `most` characters.
function wrap(text, most) {
  return text.split(' ').reduce((lines, word) => {
    const last = lines.at(-1)
    if (last && last.length + word.length < most) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
    return lines
  }, [])
}

function layer(width, height, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(width), height: Math.ceil(height) })
  draw(canvas.getContext('2d'))
  return canvas
}

// The winner first, then two teammates, then the crew, who fill in for a small team.
function billing(winner, names = []) {
  const roles = shuffled(CAST_ROLES)
  const others = names.map((entry) => entry.name).filter((name) => name && name !== winner)
  const cast = shuffled(others).slice(0, 2).map((name, i) => [[name, 'name'], ['AS', 'small'], [roles[i], 'role']])
  const crew = shuffled(CREW).map(([job, who]) => [[job, 'small'], [who, 'name']])
  const star = [['STARRING', 'small'], [winner ?? 'YOU', 'name'], ['AS THE MAIN CHARACTER', 'role']]
  return [star, ...cast, ...crew].slice(0, CARDS_AT.length)
}

function drawPalm(c, x, base, tall, lean) {
  const [topX, topY] = [x + lean * tall * 0.22, base - tall]
  c.strokeStyle = c.fillStyle = '#0d0221'
  c.lineCap = 'round'
  c.lineWidth = tall * 0.035
  c.beginPath()
  c.moveTo(x, base)
  c.quadraticCurveTo(x - lean * tall * 0.04, base - tall * 0.55, topX, topY)
  c.stroke()
  for (const [dx, dy] of [[-0.42, 0.14], [-0.4, -0.06], [-0.24, -0.2], [0.02, -0.25], [0.26, -0.19], [0.42, -0.04], [0.4, 0.16], [-0.22, 0.27], [0.2, 0.28]]) {
    const [endX, endY] = [topX + dx * tall, topY + dy * tall]
    c.beginPath()
    c.moveTo(topX, topY)
    c.quadraticCurveTo(topX + dx * tall * 0.5, topY + dy * tall * 0.5 - tall * 0.17, endX, endY)
    c.quadraticCurveTo(topX + dx * tall * 0.5, topY + dy * tall * 0.5 - tall * 0.05, topX, topY)
    c.fill()
  }
}

export function run(container, { winner, names } = {}) {
  const [W, H] = [window.innerWidth, window.innerHeight]
  const tall = H > W
  const ratio = Math.min(2, window.devicePixelRatio || 1)
  const reduced = prefersReducedMotion()
  const canvas = Object.assign(document.createElement('canvas'), { width: W * ratio, height: H * ratio })
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:42'
  const ctx = canvas.getContext('2d')
  canvas.animate([{ opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, canvas, duration)

  const horizon = H * 0.68
  const bar = H * 0.085
  const sunSize = Math.min(W * 0.4, H * 0.3)
  // Stripes are cut out of the sun, so the sky shows through.
  const sun = layer(sunSize * 2, sunSize * 2, (c) => {
    const fire = c.createLinearGradient(0, 0, 0, sunSize * 2)
    fire.addColorStop(0, '#ffe66d')
    fire.addColorStop(0.5, '#ff7b54')
    fire.addColorStop(1, '#ff2e88')
    c.fillStyle = fire
    c.beginPath()
    c.arc(sunSize, sunSize, sunSize, 0, 7)
    c.fill()
    for (let i = 0; i < 8; i++) c.clearRect(0, sunSize * (0.8 + i * 0.155), sunSize * 2, sunSize * (0.02 + i * 0.012))
  })
  const front = layer(W * ratio, H * ratio, (c) => {
    c.scale(ratio, ratio)
    // Mountains, each with a lit side.
    const peaks = Math.ceil(W / (H * 0.16)) + 1
    for (let i = 0; i <= peaks; i++) {
      const x = (i / peaks) * W
      const middle = Math.abs(x / W - 0.5) * 2
      const [high, wide] = [H * (0.03 + 0.13 * middle * (0.6 + noise(i, 4) * 0.6)), H * 0.17]
      c.fillStyle = '#2b0a57'
      c.beginPath()
      c.moveTo(x - wide, horizon)
      c.lineTo(x, horizon - high)
      c.lineTo(x + wide, horizon)
      c.fill()
      c.fillStyle = '#4c1583'
      c.beginPath()
      c.moveTo(x, horizon - high)
      c.lineTo(x + wide * (x < W / 2 ? 1 : -1), horizon)
      c.lineTo(x + wide * 0.15, horizon)
      c.fill()
    }
  })
  const palms = layer(W * ratio, H * ratio, (c) => {
    c.scale(ratio, ratio)
    const size = Math.min(H * 0.62, W * (tall ? 0.62 : 0.4))
    drawPalm(c, W * 0.05, H * 0.95, size, 0.5)
    drawPalm(c, W * 0.95, H * 0.95, size * 0.9, -0.5)
  })
  const grain = layer(256, 256, (c) => {
    const dots = c.createImageData(256, 256)
    for (let i = 0; i < dots.data.length; i += 4) {
      dots.data.fill(Math.random() * 255, i, i + 3)
      dots.data[i + 3] = 15
    }
    c.putImageData(dots, 0, 0)
  })

  const drawSunset = (t) => {
    const late = reduced ? 0.4 : clamp(t / BLACK)
    const sky = ctx.createLinearGradient(0, 0, 0, horizon)
    sky.addColorStop(0, '#0b0320')
    sky.addColorStop(0.45, '#3a0d6e')
    sky.addColorStop(0.8, '#c22f8e')
    sky.addColorStop(1, '#ff9a5a')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#fff'
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = noise(i, 3) * (0.3 + late * 0.7)
      ctx.fillRect(noise(i) * W, noise(i, 2) * horizon * 0.6, 1.8, 1.8)
    }
    ctx.globalAlpha = 1
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, W, horizon)
    ctx.clip()
    const sunY = horizon - sunSize * 0.75 + late * sunSize * 1.35
    const glow = ctx.createRadialGradient(W / 2, sunY, 0, W / 2, sunY, sunSize * 2.4)
    glow.addColorStop(0, '#ff8f6b99')
    glow.addColorStop(1, '#ff2e8800')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, horizon)
    ctx.drawImage(sun, W / 2 - sunSize, sunY - sunSize)
    ctx.restore()
    // Night comes down as the sun goes.
    ctx.fillStyle = `rgba(11,3,32,${late * 0.3})`
    ctx.fillRect(0, 0, W, horizon)
    ctx.drawImage(front, 0, 0, W, H)

    const floor = ctx.createLinearGradient(0, horizon, 0, H)
    floor.addColorStop(0, '#5d1590')
    floor.addColorStop(1, '#0b0320')
    ctx.fillStyle = floor
    ctx.fillRect(0, horizon, W, H - horizon)
    ctx.strokeStyle = '#ff4fd8'
    ctx.lineWidth = Math.max(1.2, H / 500)
    ctx.beginPath()
    for (let i = -24; i <= 24; i++) {
      ctx.moveTo(W / 2 + i * H * 0.05, horizon)
      ctx.lineTo(W / 2 + i * H * 0.42, H)
    }
    const roll = reduced ? 0 : (t / 420) % 1
    for (let i = 0; i < 11; i++) {
      const y = horizon + (H - horizon) * ((i + roll) / 11) ** 2.3
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
    }
    ctx.moveTo(0, horizon)
    ctx.lineTo(W, horizon)
    ctx.stroke()
    ctx.drawImage(palms, 0, 0, W, H)
  }

  // Lines of text, stacked round one middle. Each is [text, size, fill].
  const drawLines = (lines, middle, room) => {
    const sized = lines.map(([text, size, fill]) => ({ text, fill, size: fitFont(ctx, text, size, room) }))
    let y = middle - sized.reduce((sum, line) => sum + line.size * 1.16, 0) / 2
    ctx.lineJoin = 'round'
    for (const { text, size, fill } of sized) {
      ctx.font = `900 ${size}px ${FONT}`
      ctx.strokeStyle = '#12022b'
      ctx.lineWidth = size * 0.2
      ctx.strokeText(text, W / 2, y + size * 0.6)
      if (fill === 'chrome') {
        const chrome = ctx.createLinearGradient(0, y, 0, y + size)
        for (const [at, color] of [[0.1, '#ffffff'], [0.5, '#8fe8ff'], [0.56, '#7a1fd1'], [0.95, '#ff9ef0']]) chrome.addColorStop(at, color)
        ctx.fillStyle = chrome
      } else ctx.fillStyle = fill
      ctx.fillText(text, W / 2, y + size * 0.6)
      y += size * 1.16
    }
  }

  const big = Math.min(W * 0.17, H * 0.15)
  const middle = tall ? H * 0.36 : H * 0.42
  const cards = billing(winner, names).map((card) =>
    card.flatMap(([text, kind]) => {
      if (kind === 'small') return [[text, big * 0.46, '#7ee8ff']]
      const size = kind === 'name' ? big : big * 0.72
      return wrap(text.toUpperCase(), tall ? 12 : 22).map((line) => [line, size, kind === 'name' ? '#ffffff' : '#ffd166'])
    }),
  )
  const title = [
    ...(tall ? ['THE DAILY', 'STAND-UP'] : ['THE DAILY STAND-UP']).map((line) => [line, big * 1.2, 'chrome']),
    ...(tall ? ['IT COULD HAVE', 'BEEN AN EMAIL'] : ['IT COULD HAVE BEEN AN EMAIL']).map((line) => [line, big * 0.52, '#ffd166']),
  ]
  const shots = [{ at: 0, lines: title }, ...cards.map((lines, i) => ({ at: CARDS_AT[i], lines }))]

  const drawCard = (t) => {
    const index = shots.findLastIndex((shot) => t >= shot.at)
    const { at, lines } = shots[index]
    const until = shots[index + 1]?.at ?? BLACK
    ctx.save()
    ctx.globalAlpha = clamp((t - at) / 130) * clamp((until - t) / 90)
    // A slow push in, as film titles do.
    const push = reduced ? 1 : 0.96 + ((t - at) / (until - at)) * 0.06
    ctx.translate(W / 2, middle)
    ctx.scale(push, push)
    ctx.translate(-W / 2, -middle)
    drawLines(lines, middle, W * (tall ? 0.92 : 0.86))
    ctx.restore()
  }

  const returning = [
    ...wrap((winner ?? 'YOU').toUpperCase(), tall ? 14 : 34).map((line) => [line, big * 0.95, '#ffffff']),
    ['WILL RETURN IN', big * 0.5, '#b9b3c9'],
  ]
  const tomorrow = (tall ? ['TOMORROW’S', 'STAND-UP'] : ['TOMORROW’S STAND-UP']).map((line) => [line, big * 1.2, '#ffd166'])
  const drawStinger = (t) => {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, W, H)
    const lit = smooth((t - TOMORROW) / 180)
    const y = H * (tall ? 0.6 : 0.65)
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    glow.addColorStop(0, '#ff9d2e88')
    glow.addColorStop(0.4, '#a3380f44')
    glow.addColorStop(1, '#0000')
    ctx.save()
    ctx.globalAlpha = lit
    ctx.translate(W / 2, y)
    ctx.scale(W * 0.62, H * 0.36)
    ctx.fillStyle = glow
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
    ctx.globalAlpha = smooth((t - RETURN) / 150)
    drawLines(returning, H * 0.35, W * 0.88)
    ctx.globalAlpha = lit
    ctx.save()
    ctx.translate(W / 2, y)
    ctx.scale(1.25 - lit * 0.25, 1.25 - lit * 0.25)
    ctx.translate(-W / 2, -y)
    drawLines(tomorrow, y, W * 0.9)
    ctx.restore()
    ctx.globalAlpha = 1
  }

  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    const t = Math.max(0, now - began)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (t < BLACK) {
      drawSunset(t)
      drawCard(t)
    } else drawStinger(t)
    // The grain jumps 12 times a second, slower than the screen, like film does.
    const jump = reduced ? 0 : Math.floor(t / 83)
    for (let x = -noise(jump) * 256; x < W; x += 256) for (let y = -noise(jump, 2) * 256; y < H; y += 256) ctx.drawImage(grain, x, y)
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, W, bar)
    ctx.fillRect(0, H - bar, W, bar)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  // The music stops with the picture, so the last scene lands in silence.
  playSample(assets[0], { maxDuration: BLACK })
  later(playThump, RETURN)
  later(() => {
    flash(container, { color: '#ffb34766', duration: 300 })
    playThump()
    playRumble(0.9)
  }, TOMORROW)
}
