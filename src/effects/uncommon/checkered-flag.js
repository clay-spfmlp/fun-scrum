// Checkered Flag: the finish straight at sunset. One car, gone before you see it, then the times.
import { screenShake } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { scene, stageWidth } from '../scenes'
import { playPop, playSample } from '../sound'

export const duration = 3500
export const assets = ['/images/checkered-flag.webp', '/sounds/f1-engine-pass.mp3']
export const stage = '#2a1540'

// In the recording the car is alongside at 3.2 seconds, so it starts at 2.3 and passes at 900.
const [SKIP, PASS, FLAG, BOARD] = [2.3, 900, 1160, 1450]
const GAPS = [['COFFEE', '+2.4s'], ['JIRA', '+1 LAP'], ['THE BUILD', 'STILL RUNNING']]
const FONT = 'Inter, system-ui, sans-serif'
const clamp = (n) => Math.max(0, Math.min(1, n))
const noise = (i, k = 1) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return n - Math.floor(n)
}

const wheel = (x) => `
  <g transform="translate(${x} -62)"><circle r="62" fill="#0c0d14"/><circle r="62" fill="none" stroke="#2c2f3d" stroke-width="7"/><circle r="50" fill="none" stroke="#ffd23f" stroke-width="5"/>
    <circle r="36" fill="#3b4054"/><g fill="none" stroke="#cfd6ea" stroke-width="7" opacity=".8"><path d="M-27-12A30 30 0 0 1 10-28M27 12A30 30 0 0 1-10 28"/></g><circle r="10" fill="#e8ecf7"/></g>`
// Side on, nose to the right, standing on y 0. Seen for a third of a second, so shape and shine matter most.
const CAR = `
  <ellipse cx="0" cy="4" rx="370" ry="17" fill="#000" opacity=".5"/>
  <path d="M-352-190h112v16l-30 6 14 76h-30l-26-74-40 2Z" fill="#141722"/><path d="M-364-204h124v26h-124Z" fill="#ff4d2e"/>
  <path d="M-300-92C-250-128-190-150-120-172-96-184-62-186-44-172L-22-140H60C150-132 250-92 356-52L360-36H-280Q-306-52-300-92Z" fill="url(#ckf-paint)"/>
  <path d="M-120-172C-96-184-62-186-44-172L-22-140-60-128Q-200-116-292-84-250-128-120-172Z" fill="#fff" opacity=".28"/>
  <path d="M-170-34Q-150-102-60-104H60Q120-94 150-34Z" fill="#10131f"/><path d="M-150-40Q-130-92-56-94H54Q100-86 126-40Z" fill="#ff4d2e"/>
  <path d="M-22-140Q18-124 62-140L74-126H-30Z" fill="#090b12"/>
  <path d="M-14-142C-16-190 44-192 46-142Z" fill="#ffd23f"/><path d="M16-172q28 2 30 24l-28-2Z" fill="#1b2a6b"/>
  <path d="M-34-150Q20-204 84-134" fill="none" stroke="#10131f" stroke-width="10"/>
  <path d="M286-34h96l14-30h12v46H286Z" fill="#141722"/><path d="M300-30h90v12h-90Z" fill="#ff4d2e"/>
  <text x="0" y="-50" text-anchor="middle" font-size="50">1</text>
  ${wheel(-222)}${wheel(224)}`

// A checkered cloth big enough for the whole screen, in slices that ride a wave.
function waveFlag(root, reduced) {
  const canvas = document.createElement('canvas')
  const [w, h] = [(canvas.width = window.innerWidth), (canvas.height = window.innerHeight)]
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
  root.append(canvas)
  const ctx = canvas.getContext('2d')
  const cell = Math.max(w, h) / 9
  const cloth = Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h + cell * 2) })
  const c = cloth.getContext('2d')
  for (let y = 0; y * cell < cloth.height; y++)
    for (let x = 0; x * cell < w; x++) {
      c.fillStyle = (x + y) % 2 ? '#f6f4ee' : '#14151c'
      c.fillRect(x * cell, y * cell, cell + 1, cell + 1)
    }
  const slices = Math.ceil(w / 4)
  const began = performance.now()
  const frame = (now) => {
    if (!canvas.isConnected) return
    const t = reduced ? 1000 : now - began
    const pull = 1 - clamp(t / 300)
    ctx.clearRect(0, 0, w, h)
    for (let i = 0; i < slices; i++) {
      // Whole pixels, or the joins show as thin lines.
      const x = Math.round((i / slices) * w)
      const wide = Math.round(((i + 1) / slices) * w) - x
      const phase = (i / slices) * 9.4 - t / 170
      // Swept across after the car, its left edge last.
      const y = Math.sin(phase) * cell * 0.36 - cell * 0.8 + (pull * (1 + (1 - i / slices)) * h * 1.2)
      ctx.drawImage(cloth, x, 0, wide, cloth.height, x, y, wide, cloth.height)
      const light = Math.cos(phase)
      ctx.fillStyle = light > 0 ? `rgba(255,180,110,${light * 0.15})` : `rgba(15,5,40,${-light * 0.55})`
      ctx.fillRect(x, y, wide, cloth.height)
    }
    if (!reduced) requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

function timingBoard(root, name, tall) {
  const board = document.createElement('div')
  const em = tall ? window.innerWidth / 19 : Math.min(window.innerWidth / 36, window.innerHeight / 17)
  board.style.cssText = `position:absolute;left:50%;top:50%;translate:-50% -50%;width:${tall ? 17.6 : 25}em;font:900 ${em}px/1 ${FONT};color:#fff;background:#0b0d16f2;border-radius:.4em;overflow:hidden;box-shadow:0 .5em 2em #000c;text-align:left`
  const letters = tall ? Math.max(...name.split(' ').map((word) => word.length)) : name.length
  const rows = [['FINAL STAND-UP TIMES', ''], [name, 'WINNER'], ...GAPS].map(([who, gap], i) => {
    const row = document.createElement('div')
    const first = i === 1
    row.style.cssText = `display:flex;align-items:center;gap:.6em;padding:${first ? '.55em .7em' : '.5em .8em'};${i ? '' : 'background:#e10600;font-size:.8em;'}${first ? 'background:#ffd23f;color:#14151c;' : 'border-bottom:2px solid #ffffff1c;'}`
    const cells = i ? [`P${i}`, who, gap] : [who]
    cells.forEach((text, k) => {
      const cell = document.createElement('span')
      cell.textContent = text
      // The name takes what is left, and shrinks to fit it. A phone breaks it into words first.
      const size = first && k === 1 ? Math.min(tall ? 1.5 : 2.3, (tall ? 9.2 : 15.5) / (letters * 0.7)) : tall && k === 2 ? 0.8 : 1
      cell.style.cssText = `font-size:${size}em;white-space:${tall && first && k === 1 ? 'normal' : 'nowrap'};${k === 1 ? 'flex:1;' : ''}${k === 2 && !first ? 'color:#ffd23f;' : ''}`
      row.append(cell)
    })
    board.append(row)
    return row
  })
  root.append(board)
  return { board, rows }
}

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const reduced = prefersReducedMotion()
  // y 0 is where the wheels touch the road.
  const top = -H * (wide ? 0.79 : 0.72)
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const fans = ['#ffb28a', '#e2607a', '#7a4bb5', '#ffd9a8', '#c2486e']
  const line = every(12, (i) => every(3, (k) => ((i + k) % 2 ? '' : `<path d="M${-60 + k * 40 - i * 7} ${-70 + i * 22}h40l-7 22h-40Z" fill="#fff"/>`)))
  const { root, move } = scene(container, {
    duration,
    background: 'linear-gradient(#2a1540, #a43a6e 38%, #ff8a4c 62%, #ffd27a 72%)',
    svg: `
      <defs><linearGradient id="ckf-paint" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#35e0d0"/><stop offset=".5" stop-color="#0b8f9c"/><stop offset="1" stop-color="#063e52"/></linearGradient>
        <linearGradient id="ckf-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5568"/><stop offset=".4" stop-color="#3b3148"/><stop offset="1" stop-color="#1a1626"/></linearGradient>
        <linearGradient id="ckf-gust" x1="0" x2="1"><stop offset="0" stop-color="#35e0d0" stop-opacity="0"/><stop offset="1" stop-color="#c8fff6" stop-opacity=".85"/></linearGradient>
        <filter id="ckf-blur" x="-20%" width="140%"><feGaussianBlur stdDeviation="26 0"/></filter></defs>
      <circle cx="${W * 0.24}" cy="-300" r="${wide ? 120 : 100}" fill="#fff0c0"/>
      <path d="M${-W}-210Q${-W * 0.4}-330 0-240T${W}-260V0H${-W}Z" fill="#7b2f62"/>
      <g><path d="M${-W * 0.56}-150V-400L${-W * 0.12}-330V-150Z" fill="#38204f"/><path d="M${-W * 0.58}-420L${-W * 0.08}-345V-325L${-W * 0.58}-395Z" fill="#1d1230"/>
        ${every(150, (i) => `<circle cx="${-W * 0.54 + (i % 30) * W * 0.0138}" cy="${-300 + Math.floor(i / 30) * 32 + noise(i) * 14 - (i % 30 < 15 ? 20 : 0)}" r="9" fill="${fans[i % 5]}"/>`)}</g>
      <path d="M${-W}-170H${W}V-74H${-W}Z" fill="#e9ecf5"/><path d="M${-W}-86H${W}V-70H${-W}Z" fill="#c7263a"/>
      ${every(6, (i) => `<text x="${-W * 0.5 + 40 + i * 420}" y="-106" font-size="50" style="fill:${['#c7263a', '#1b2a6b', '#0b7a4b'][i % 3]}">${['HOT COFFEE', 'YAML TYRES', 'TECH DEBT'][i % 3]}</text>`)}
      <path d="M${-W}-72H${W}V${H}H${-W}Z" fill="url(#ckf-road)"/>${line}
      <path d="M${-W} 190H${W}v26H${-W}Z" fill="#fff"/><path d="M${-W} 216H${W}V${H}H${-W}Z" fill="#24502f"/>
      <path d="M-250-600h30V-72h-30ZM220-600h30V-72h-30Z" fill="#2b2440"/><path d="M-290-690H290v170H-290Z" fill="#14121f"/><path d="M-278-678H278v146H-278Z" fill="#f6f4ee"/>
      <image href="/images/checkered-flag.webp" x="-262" y="-664" width="234" height="118"/><text x="124" y="-583" text-anchor="middle" font-size="68" style="fill:#14151c">FINISH</text>
      <g class="ckf-car"><path d="M-1500-150H-260V-30H-1500Z" fill="url(#ckf-gust)" opacity=".7"/><g transform="translate(-150 0)" filter="url(#ckf-blur)" opacity=".6">${CAR}</g>${CAR}</g>
      <g class="ckf-dust">${every(16, (i) => `<path d="M${-W * 0.5 + noise(i, 5) * W} ${-190 + noise(i, 6) * 260}h${200 + noise(i, 7) * 260}v5h-260Z" fill="#fff" opacity="${0.35 + noise(i, 8) * 0.5}"/>`)}</g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${top} ${W} ${H}`)

  // Past the edges of the screen, so the shake never shows what is behind.
  root.style.inset = '-20px'

  const run = W / 2 + 480
  move('.ckf-car', [{ transform: `translateX(${-run}px)` }, { transform: `translateX(${run + 1500}px)` }], { ms: (520 * (2 * run + 1500)) / (2 * run), at: PASS - 260, easing: 'linear' })
  move('.ckf-dust', [{ opacity: 0, transform: `translateX(${-W * 0.6}px)` }, { opacity: 1, transform: 'none', offset: 0.4 }, { opacity: 0, transform: `translateX(${W * 0.8}px)` }], { ms: 480, at: PASS - 60 })
  later(() => screenShake(container, { duration: 320 }), PASS)

  later(() => waveFlag(root, reduced), FLAG)
  later(() => {
    const { board, rows } = timingBoard(root, (winner || 'You').toUpperCase(), !wide)
    if (reduced) return
    board.animate([{ opacity: 0, transform: 'translateY(60px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' })
    rows.forEach((row, i) => row.animate([{ opacity: 0, transform: 'translateX(-2em)' }, { opacity: 1, transform: 'none' }], { duration: 180, delay: i * 130, easing: 'ease-out', fill: 'backwards' }))
  }, BOARD)
  for (let i = 1; i < 5; i++) later(playPop, BOARD + i * 130)

  playSample('/sounds/f1-engine-pass.mp3', { start: SKIP, maxDuration: duration - 200 })
}
