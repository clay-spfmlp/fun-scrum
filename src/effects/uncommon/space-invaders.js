// Space Invaders: the whole fleet is gone, except the one who still has one more thing.
// The low-resolution screen and its letters live here too; the other classic games borrow them.
import { later, prefersReducedMotion, spawn } from '../runtime'
import { playFanfare, playPew, playSample, playThump, playZap } from '../sound'

export const duration = 3700
export const assets = ['/sounds/space-invaders-march.mp3']
export const stage = '#04050f'

// Letters of 5 by 7 pixels: seven rows each, every row one digit in base 32.
const FONT = Object.fromEntries(
  'Aehhvhhh Buhhuhhu Cehggghe Duhhhhhu Evgguggv Fvgguggg Gehgnhhf Hhhhvhhh Ie44444e J72222ic Khikokih Lggggggv Mhrllhhh Nhpljhhh Oehhhhhe Puhhuggg Qehhhlid Ruhhukih Sfgge11u Tv444444 Uhhhhhhe Vhhhhha4 Whhhllla Xhha4ahh Yhhha444 Zv1248gv 0ehjlphe 14c4444e 2eh1248v 3v2421he 426aiv22 5vgu11he 668guhhe 7v124888 8ehhehhe 9ehhf12c !4444404 ?eh12404 .00000cc ,0000c48 \'c480000 -000v000 :0cc0cc0 +044v440 /01248g0'
    .split(' ')
    .map((entry) => [entry[0], [...entry.slice(1)].map((digit) => parseInt(digit, 32))]),
)
const drawn = new Map()

// Pixel art as a small picture: one character per pixel, a space for nothing.
export function art(rows, colors) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(...rows.map((row) => row.length))
  canvas.height = rows.length
  const ctx = canvas.getContext('2d')
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === ' ') return
      ctx.fillStyle = colors[c]
      ctx.fillRect(x, y, 1, 1)
    }),
  )
  return canvas
}

function letter(c, color) {
  const key = c + color
  if (!drawn.has(key)) {
    let picture
    if (FONT[c]) picture = art(FONT[c].map((bits) => bits.toString(2).padStart(5, '0').replaceAll('0', ' ')), { 1: color })
    else {
      // A name can hold any letter there is. Those come from the system font.
      picture = document.createElement('canvas')
      picture.width = c === ' ' ? 4 : 9
      picture.height = 9
      const ctx = picture.getContext('2d')
      ctx.font = '900 9px sans-serif'
      ctx.fillStyle = color
      ctx.fillText(c, 0, 7, 9)
    }
    drawn.set(key, picture)
  }
  return drawn.get(key)
}

// Accents go, so that most names stay in pixels.
const plain = (text) => [...text.normalize('NFD').replace(/\p{M}/gu, '').replaceAll('’', "'").toUpperCase()]
export const textWidth = (text) => plain(text).reduce((sum, c) => sum + letter(c, '#fff').width + 1, -1)

// A full screen of big square pixels. `play` calls draw(ms) every frame; with reduced motion
// it only ever shows the moments in `stills`.
export function arcade(container, duration, least = 240) {
  const { innerWidth: w, innerHeight: h } = window
  const unit = Math.max(1, Math.round(h > w ? w / 195 : Math.min(h / least, w / 400)))
  const canvas = document.createElement('canvas')
  const W = (canvas.width = Math.ceil(w / unit))
  const H = (canvas.height = Math.ceil(h / unit))
  canvas.style.cssText = `position:fixed;left:0;top:0;width:${W * unit}px;height:${H * unit}px;image-rendering:pixelated;pointer-events:none;z-index:42`
  canvas.setAttribute('aria-hidden', 'true')
  canvas.animate([{ opacity: 0 }, { opacity: 1, offset: 0.03 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, canvas, duration)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = false

  const box = (color, x, y, width, height) => {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height))
  }
  const stamp = (picture, x, y, size = 1) => ctx.drawImage(picture, Math.round(x), Math.round(y), picture.width * size, picture.height * size)
  // x is the left edge, the middle or the right edge, for align 0, 0.5 or 1.
  const print = (text, x, y, { size = 1, color = '#fff', align = 0, room = W - 8, shadow } = {}) => {
    const fit = Math.max(1, Math.min(size, Math.floor(room / textWidth(text))))
    let left = Math.round(x - textWidth(text) * fit * align)
    const down = Math.round(y + ((size - fit) * 7) / 2)
    for (const c of plain(text)) {
      if (shadow) stamp(letter(c, shadow), left + fit, down + fit, fit)
      const picture = letter(c, color)
      stamp(picture, left, down - (picture.height > 7 ? fit : 0), fit)
      left += (picture.width + 1) * fit
    }
  }
  const play = (draw, stills) => {
    const start = performance.now()
    const still = prefersReducedMotion()
    const frame = () => {
      if (!canvas.isConnected) return
      const t = performance.now() - start
      draw(still ? (stills.findLast((at) => at <= t) ?? stills[0]) : t)
      requestAnimationFrame(frame)
    }
    frame()
  }
  return { ctx, W, H, box, stamp, print, play }
}

const [SWEEP, SWEPT, PLEA, SHOT, HIT, SCORE] = [250, 1350, 1600, 2300, 2450, 2650]
const STEP = 230

// Two poses each, and they march by swapping them.
const FLEET = [
  { color: '#ff5fd2', head: ['     ##     ', '   ######   ', '  ########  ', ' ##  ##  ## ', ' ########## '], legs: [['   #    #   ', '  # #### #  ', ' #        # '], ['  ##    ##  ', ' #  #  #  # ', '  #      #  ']] },
  { color: '#4de3ff', head: ['  #      #  ', '#  ######  #', '# ######## #', '###  ##  ###', '############'], legs: [['  ########  ', '  #      #  ', ' #        # '], [' ########## ', '  ##    ##  ', '    #  #    ']] },
  { color: '#ffe14d', head: ['   ######   ', ' ########## ', '############', '##   ##   ##', '############'], legs: [['  ###  ###  ', ' ##  ##  ## ', '  ##    ##  '], ['   ##  ##   ', '  ## ## ##  ', '##        ##']] },
]
const CANNON = ['      #      ', '     ###     ', '     ###     ', ' ########### ', '#############', '#############', '#############']
const SHIELD = ['   ##########   ', '  ############  ', ' ############## ', '################', '####### ########', '######   #######', '################', '#####  #########', '#####      #####', '####        ####']
const BANG = ['  #   #   # ', '   #  #  #  ', '            ', '###      ###', '            ', '   #  #  #  ', '  #   #   # ']

export function run(container, { winner } = {}) {
  const name = winner ?? 'Player 1'
  const { W, H, box, stamp, print, play } = arcade(container, duration, 300)
  const tall = H > W
  const [cols, rows] = tall ? [5, 9] : [Math.min(12, Math.floor((W - 30) / 34)), 5]
  const kinds = FLEET.map(({ color, head, legs }) => legs.map((pose) => art([...head, ...pose], { '#': color })))
  const [cannon, shield, bang] = [art(CANNON, { '#': '#5dff7a' }), art(SHIELD, { '#': '#5dff7a' }), art(BANG, { '#': '#fff' })]
  const left = (W - cols * 34 + 10) / 2
  const ground = H - 14
  const shields = tall ? 3 : 4
  const big = tall ? 5 : 7
  const last = { x: W / 2 - big * 6, y: H * 0.36 }
  const goneAt = (col, row) => SWEEP + ((SWEPT - SWEEP) * (col + (rows - 1 - row) / rows)) / cols
  const moon = Math.round(H * 0.5)
  let shot = 0

  play(
    (t) => {
      box(stage, 0, 0, W, H)
      for (let i = 0; i < 70; i++) box(i % 5 ? '#3a4270' : '#9aa6e0', (i * 97) % W, (i * 61) % H, 1, 1)
      // A moon on the horizon, like the painted ones behind the glass of old cabinets.
      for (let y = 0; y < moon; y += 3) {
        const half = Math.sqrt(moon ** 2 - (moon - y) ** 2) * 1.5
        box('#161d47', W / 2 - half, H - moon * 0.72 + y, half * 2, 3)
        box('#2b3570', W / 2 - half, H - moon * 0.72 + y, Math.max(4, half * 0.08), 3)
      }
      for (const [x, y, r] of [[-0.5, 0.3, 16], [0.35, 0.22, 22], [-0.1, 0.42, 12], [0.62, 0.4, 14]]) box('#0f1435', W / 2 + x * moon, H - moon * 0.72 + y * moon, r * 1.6, r * 0.5)

      const step = Math.floor(t / STEP)
      const march = [0, 4, 8, 4, 0, -4, -8, -4][step % 8]
      shot = 0
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < cols; col++) {
          const gone = goneAt(col, row)
          const [x, y] = [left + col * 34 + march, 26 + row * 24 + Math.floor(step / 3) * 3]
          if (t < gone) stamp(kinds[Math.floor((row * 3) / rows)][step % 2], x, y, 2)
          else {
            shot++
            if (t < gone + 110) stamp(bang, x, y, 2)
          }
        }

      // The last one walks out alone, and much bigger.
      const alone = Math.min(1, Math.max(0, (t - SWEPT) / (PLEA - SWEPT)))
      const x = Math.round((W + 10 + (last.x - W - 10) * alone) / 6) * 6
      if (t >= SWEPT && t < HIT) stamp(kinds[0][t < PLEA ? Math.floor(t / 60) % 2 : Math.floor(t / STEP) % 2], x, last.y, big)
      if (t >= HIT && t < SCORE) stamp(bang, W / 2 - 6 * (big + 2), last.y - 7, big + 2)
      if (t >= PLEA && t < HIT) {
        const [bx, by] = [W / 2 - 91, last.y - 42]
        box('#fff', bx, by + 3, 182, 24)
        box('#fff', bx + 3, by, 176, 30)
        box('#fff', W / 2 - 3, by + 30, 9, 3)
        box('#fff', W / 2, by + 33, 3, 3)
        print('ONE MORE THING', W / 2, by + 8, { size: 2, color: '#10122b', align: 0.5, room: 174 })
      }

      for (let i = 0; i < shields; i++) stamp(shield, (W * (i + 0.5)) / shields - 16, ground - 44, 2)
      box('#5dff7a', 0, H - 4, W, 1)
      const sweep = Math.min(1, Math.max(0, (t - SWEEP) / (SWEPT - SWEEP)))
      const back = Math.min(1, Math.max(0, (t - SWEPT) / 450))
      const gun = left + 12 + (cols - 1) * 34 * sweep + (W / 2 - left - 12 - (cols - 1) * 34) * back
      stamp(cannon, gun - 13, ground - 6, 2)
      if (t > SWEEP - 60 && t < SWEPT) for (let i = 0; i < 4; i++) box('#fff', gun - 1 - i * 4, ground - 16 - ((t * 0.9 + i * 47) % (ground - 40)), 2, 8)
      if (t > SHOT && t < HIT) box('#fff', W / 2 - 1, ground - 12 + ((last.y + big * 8 - ground) * (t - SHOT)) / (HIT - SHOT), 3, 12)

      print(`SCORE ${String(shot * 50 + (t >= HIT ? 5000 : 0)).padStart(5, '0')}`, 6, 8, { size: 2 })
      if (!tall) print('CREDIT 01', W - 6, 8, { size: 2, color: '#ff6b6b', align: 1 })
      if (t >= SCORE) {
        const mid = H * (tall ? 0.36 : 0.4)
        print('HI-SCORE', W / 2, mid - (tall ? 38 : 58), { size: tall ? 3 : 5, color: '#ff5fd2', shadow: '#5a1050', align: 0.5 })
        // Entered one letter at a time, like initials on a cabinet.
        const typed = [...name].slice(0, Math.ceil(((t - SCORE) / 400) * name.length)).join('')
        const size = Math.max(1, Math.min(tall ? 4 : 6, Math.floor((W - 16) / textWidth(name))))
        print(typed, W / 2 - (textWidth(name) * size) / 2, mid - 7 + (tall ? 0 : 2), { size, color: '#ffe14d', shadow: '#6b4a00' })
        if (t >= SCORE + 400) print('NO MORE THINGS', W / 2, mid + (tall ? 30 : 50), { size: tall ? 2 : 3, color: '#4de3ff', align: 0.5 })
      }
    },
    [0, PLEA, SCORE + 400],
  )

  playSample('/sounds/space-invaders-march.mp3', { maxDuration: PLEA })
  for (let i = 0; i < 6; i++) later(playPew, SWEEP + i * 185)
  later(playZap, SHOT)
  later(playThump, HIT)
  later(playFanfare, SCORE)
}
