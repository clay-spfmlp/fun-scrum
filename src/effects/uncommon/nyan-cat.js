// Nyan Cat: across a pixel sky on a rainbow, with the count of how long the winner has nyaned.
import { prefersReducedMotion } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playSample } from '../sound'

// Only the cat of nyan-cat.gif, one image pixel for each drawn pixel, four frames of 38x26.
const CAT = '/images/nyan-cat-frames.png'
const SONG = '/sounds/nyan-cat.mp3'

export const duration = 3800
export const assets = [CAT, SONG]
export const stage = '#0f3f73'

const RAINBOW = ['#ff0000', '#ff9900', '#ffff00', '#33ff00', '#0099ff', '#6633ff']
const [ARRIVE, VERDICT, LEAVE] = [650, 2150, 3350]

// The life of a star, as [x, y] pixels around its middle.
const cross = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i).flatMap((r) => [[r, 0], [-r, 0], [0, r], [0, -r]])
const STAR = [[[0, 0]], cross(1, 1), [[0, 0], ...cross(2, 3)], [...cross(3, 3), [2, 2], [-2, 2], [2, -2], [-2, -2]], cross(3, 3), []]

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const [width, height] = [window.innerWidth, window.innerHeight]
  const wide = width > height
  const W = stageWidth(1060)
  const H = (W * height) / width
  const base = H - (wide ? 60 : 200)
  const small = wide ? 66 : 50

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `<g text-anchor="middle" stroke="#06203d" stroke-width="16" stroke-linejoin="round" paint-order="stroke">
      <text class="nyanx-who" x="${W / 2}" y="${base - small * 1.35}" font-size="${fitSize(name, wide ? 130 : 104, W * 0.94)}" style="fill:#ffe45e"></text>
      <text class="nyanx-count" x="${W / 2}" y="${base}" font-size="${small}" style="font-variant-numeric:tabular-nums"></text>
      <g class="nyanx-verdict"><text x="${W / 2}" y="${wide ? 130 : 250}" font-size="${wide ? 84 : 47}" style="fill:#ff9ff3">STILL SHORTER THAN STAND-UP</text></g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.nyanx-who', name)

  // Drawn tiny and blown up, so that everything shares the cat's fat pixels.
  const canvas = document.createElement('canvas')
  const cols = (canvas.width = wide ? 128 : 54)
  const rows = (canvas.height = Math.ceil((cols * height) / width))
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated'
  root.prepend(canvas)
  const ctx = canvas.getContext('2d')
  const cat = new Image()
  cat.src = CAT
  // No stars behind the name, where they would look like specks on the letters.
  const sky = Math.floor((rows * (base - small * 1.35 - (wide ? 130 : 104))) / H) - 3
  const stars = Array.from({ length: wide ? 26 : 20 }, (_, i) => ({ x: Math.random() * (cols + 8), y: Math.round(((i + 0.5) / (wide ? 26 : 20)) * sky), speed: 14 + (i % 3) * 11, phase: i * 1.7 }))
  const middle = Math.round((cols - 34) / 2)
  const top = Math.round(rows * (wide ? 0.26 : 0.36))

  const draw = (ms) => {
    ctx.clearRect(0, 0, cols, rows)
    ctx.fillStyle = '#fff'
    for (const star of stars) {
      const x = Math.round(cols + 4 - ((star.x + (ms / 1000) * star.speed) % (cols + 8)))
      for (const [dx, dy] of STAR[Math.floor(ms / 110 + star.phase) % STAR.length]) ctx.fillRect(x + dx, star.y + dy, 1, 1)
    }
    const entry = Math.min(1, ms / ARRIVE)
    const exit = Math.max(0, (ms - LEAVE) / (duration - LEAVE))
    const x = Math.round(middle - (1 - entry) ** 2 * (middle + 40) + exit ** 2 * cols * 1.3)
    // The trail waves more the longer ago the cat was there.
    for (let right = x + 12; right > 0; right -= 4) {
      const away = (x + 12 - right) / cols
      const wave = Math.round(Math.sin(right / 6 + ms / 110) * (0.6 + away * 5))
      RAINBOW.forEach((color, i) => {
        ctx.fillStyle = color
        ctx.fillRect(right - 4, top + 3 + i * 3 + wave, 4, 3)
      })
    }
    ctx.drawImage(cat, (Math.floor(ms / 85) % 4) * 38, 0, 38, 26, x, top, 38, 26)
  }

  const still = prefersReducedMotion()
  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!canvas.isConnected) return
    const ms = Math.max(0, now - began)
    draw(still ? ARRIVE : ms)
    write('.nyanx-count', `HAS NYANED FOR ${(ms / 1000).toFixed(1)} SECONDS`)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)

  move('.nyanx-verdict', [{ opacity: 0, transform: 'translateY(-60px)' }, { opacity: 1, transform: 'none' }], { ms: 220, at: VERDICT })
  playSample(SONG, { maxDuration: duration })
}
