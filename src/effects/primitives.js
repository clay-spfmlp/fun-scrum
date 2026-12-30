import confetti from 'canvas-confetti'
import { spawn, later, prefersReducedMotion, flashAllowed } from './runtime'
import './effects.css'

const EMOJIS = ['🎉', '✨', '🎊', '🥳', '⭐', '🔥', '💥', '🌈', '🎈', '👏']
const CODE_SYMBOLS = ['{ }', '</>', ';', '=>', '&&', '||', '0x1A', 'null', '#TODO', '404', 'git push', 'catch{}']
// Half-width katakana + digits — the actual glyph set the Matrix digital rain uses.
const MATRIX_GLYPHS = [
  '0', '1', '2', '5', '7', '9',
  'ｦ', 'ｱ', 'ｳ', 'ｴ', 'ｶ', 'ｷ', 'ｹ', 'ｺ', 'ｻ', 'ｼ', 'ｽ', 'ｾ', 'ｿ',
  'ﾀ', 'ﾂ', 'ﾃ', 'ﾅ', 'ﾆ', 'ﾇ', 'ﾈ', 'ﾊ', 'ﾋ', 'ﾎ', 'ﾏ', 'ﾐ', 'ﾑ', 'ﾒ', 'ﾓ', 'ﾔ', 'ﾕ', 'ﾗ', 'ﾘ', 'ﾜ',
]
// The seven tetrominoes, each a set of [col, row] cells in their classic colors.
const TETROMINOES = [
  { color: '#00f0f0', cells: [[0, 0], [1, 0], [2, 0], [3, 0]] }, // I
  { color: '#f0f000', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] }, // O
  { color: '#a000f0', cells: [[0, 0], [1, 0], [2, 0], [1, 1]] }, // T
  { color: '#00f000', cells: [[1, 0], [2, 0], [0, 1], [1, 1]] }, // S
  { color: '#f00000', cells: [[0, 0], [1, 0], [1, 1], [2, 1]] }, // Z
  { color: '#f0a000', cells: [[0, 0], [0, 1], [0, 2], [1, 2]] }, // L
  { color: '#0000f0', cells: [[1, 0], [1, 1], [1, 2], [0, 2]] }, // J
]

export function confettiBurst({ colors, particleCount = 220, spread = 130 } = {}) {
  confetti({ particleCount, spread, origin: { y: 0.5 }, colors, startVelocity: 55, ticks: 240, scalar: 1.2 })
}

export function fireworksBurst({ colors } = {}) {
  const origins = [
    { x: 0.2, y: 0.4 },
    { x: 0.8, y: 0.4 },
    { x: 0.5, y: 0.25 },
    { x: 0.5, y: 0.5 },
  ]
  origins.forEach((origin, i) => {
    later(
      () => confetti({ particleCount: 130, spread: 130, startVelocity: 45, origin, colors, scalar: 1.15 }),
      i * 200,
    )
  })
}

export function particleBurst(
  container,
  { emojis = EMOJIS, count = 36, bias = null, size = 42, minDistance = 180, maxDistance = 440, spreadAngle = 1.6 } = {},
) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span')
    el.className = 'wheel-fx-particle'
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)]
    el.style.fontSize = `${size}px`
    const angle = bias === 'up' ? Math.PI * 1.5 + (Math.random() - 0.5) * spreadAngle : Math.random() * Math.PI * 2
    const distance = minDistance + Math.random() * (maxDistance - minDistance)
    el.style.setProperty('--tx', `${Math.cos(angle) * distance}px`)
    el.style.setProperty('--ty', `${Math.sin(angle) * distance}px`)
    el.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`)
    el.style.animationDelay = `${Math.random() * 0.15}s`
    spawn(container, el, 1600)
  }
}

export function emojiRain(container, { emojis = EMOJIS, count = 45 } = {}) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span')
    el.className = 'wheel-fx-rain'
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)]
    el.style.left = `${Math.random() * 100}%`
    el.style.animationDuration = `${1.6 + Math.random() * 1.2}s`
    el.style.animationDelay = `${Math.random() * 0.6}s`
    el.style.fontSize = `${26 + Math.random() * 28}px`
    spawn(container, el, 3500)
  }
}

// Classic "digital rain": vertical columns of falling glyphs, no rotation, monospace,
// each column brightest (near-white) at its leading edge and fading to dim green above.
export function matrixRain(container, { columns = 24, minChars = 8, maxChars = 18 } = {}) {
  for (let i = 0; i < columns; i++) {
    const charCount = minChars + Math.floor(Math.random() * (maxChars - minChars))
    const col = document.createElement('div')
    col.className = 'wheel-fx-matrix-column'
    col.style.left = `${(i / columns) * 100 + (Math.random() * 3 - 1.5)}%`
    col.style.fontSize = `${26 + Math.random() * 16}px`
    col.style.animationDuration = `${1.8 + Math.random() * 1.6}s`
    col.style.animationDelay = `${Math.random() * 0.6}s`

    for (let j = 0; j < charCount; j++) {
      const span = document.createElement('span')
      span.textContent = MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)]
      const brightness = j / (charCount - 1) // 0 = dim trailing top, 1 = bright leading bottom
      if (j === charCount - 1) {
        span.style.color = '#eafff1'
        span.style.textShadow = '0 0 8px #baffcf, 0 0 18px #6dffab'
      } else {
        const green = Math.round(110 + brightness * 130)
        span.style.color = `rgba(15, ${green}, 80, ${0.25 + brightness * 0.6})`
      }
      col.appendChild(span)
    }

    spawn(container, col, 4000)
  }
}

// Skipped entirely under prefers-reduced-motion: a shaking viewport is a
// vestibular trigger, and the celebration still reads fine without it.
export function screenShake(container, { duration = 500 } = {}) {
  if (prefersReducedMotion()) return
  container.classList.add('wheel-fx-shake')
  later(() => container.classList.remove('wheel-fx-shake'), duration)
}

// Full-screen flashes are the one effect here that can cause actual harm, so this
// is gated twice: skipped under reduced-motion, and rate-limited to the WCAG 2.3.1
// ceiling of three flashes per second (see flashAllowed in runtime.js).
export function flash(container, { color = '#ffffff', duration = 400 } = {}) {
  if (prefersReducedMotion() || !flashAllowed()) return
  const el = document.createElement('div')
  el.className = 'wheel-fx-flash'
  el.style.background = color
  el.style.animationDuration = `${duration}ms`
  spawn(container, el, duration)
}

export function ringPulse(container, { color = '#ff5e5e', rings = 3 } = {}) {
  for (let i = 0; i < rings; i++) {
    const el = document.createElement('div')
    el.className = 'wheel-fx-ring'
    el.style.borderColor = color
    el.style.animationDelay = `${i * 0.18}s`
    spawn(container, el, 1600)
  }
}

export function sweep(container, { color = '#7cf' } = {}) {
  const el = document.createElement('div')
  el.className = 'wheel-fx-sweep'
  el.style.background = `linear-gradient(100deg, transparent, ${color}, transparent)`
  spawn(container, el, 900)
}

export function textPop(container, { text = 'TA-DA!', color = '#ffd166', duration = 2000, maxFontSize = 96 } = {}) {
  const el = document.createElement('div')
  el.className = 'wheel-fx-pop'
  el.textContent = text
  el.style.color = color
  el.style.fontSize = `${maxFontSize}px`
  el.style.animationDuration = `${duration}ms`

  spawn(container, el, duration)

  // The box used to cap at 640px while the font reached 96px, so anything past roughly a
  // dozen characters wrapped mid-phrase — "CHAMPIONSHIP PARADE" needs about 1250px at that
  // size. The text now never wraps, and the font shrinks to whatever fits. Measured from
  // the laid-out element rather than estimated from character count, so emoji (which are
  // much wider than a letter) and the actual font metrics are both accounted for.
  if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth) {
    const fitted = Math.floor(maxFontSize * (el.clientWidth / el.scrollWidth))
    el.style.fontSize = `${Math.max(20, fitted)}px`
  }
}

// A bright circular "spotlight" hole in a dark overlay that rapidly grows and fades —
// a stage light zooming in to find the winner.
export function spotlightZoom(container, { duration = 900 } = {}) {
  if (prefersReducedMotion()) return
  const el = document.createElement('div')
  el.className = 'wheel-fx-spotlight'
  el.style.animationDuration = `${duration}ms`
  spawn(container, el, duration)
}

const TET_COLORS = {
  I: '#00f0f0',
  O: '#f0f000',
  T: '#a000f0',
  S: '#00f000',
  Z: '#f00000',
  L: '#f0a000',
  J: '#0000f0',
}

// Fills a 2-wide x 4-tall block with a genuine pair of tetrominoes. These three pairings are
// the only ones that tile a 2x4 exactly — two O stacked, two vertical I side by side, or a
// J and an L interlocked. Using them keeps the stack looking like pieces that settled there
// while still leaving every row completely full, which the line clear depends on.
function fillBlock2x4(bx, by) {
  const choice = Math.floor(Math.random() * 3)

  if (choice === 0) {
    return [
      { color: TET_COLORS.O, cells: [[bx, by], [bx + 1, by], [bx, by + 1], [bx + 1, by + 1]] },
      { color: TET_COLORS.O, cells: [[bx, by + 2], [bx + 1, by + 2], [bx, by + 3], [bx + 1, by + 3]] },
    ]
  }

  if (choice === 1) {
    return [
      { color: TET_COLORS.I, cells: [[bx, by], [bx, by + 1], [bx, by + 2], [bx, by + 3]] },
      { color: TET_COLORS.I, cells: [[bx + 1, by], [bx + 1, by + 1], [bx + 1, by + 2], [bx + 1, by + 3]] },
    ]
  }

  return [
    { color: TET_COLORS.J, cells: [[bx, by], [bx + 1, by], [bx + 1, by + 1], [bx + 1, by + 2]] },
    { color: TET_COLORS.L, cells: [[bx, by + 1], [bx, by + 2], [bx, by + 3], [bx + 1, by + 3]] },
  ]
}

// Tiles one side of the well. An odd width takes a vertical I in its first column, which
// leaves an even remainder for the 2x4 blocks.
function packRect(x0, width, rows) {
  const pieces = []
  let x = x0
  let w = width

  if (w % 2 === 1) {
    pieces.push({ color: TET_COLORS.I, cells: Array.from({ length: rows }, (_, r) => [x, r]) })
    x += 1
    w -= 1
  }

  for (; w >= 2; w -= 2, x += 2) {
    for (let by = 0; by < rows; by += 4) pieces.push(...fillBlock2x4(x, by))
  }

  return pieces
}

// Only the 4-row stack tiles exactly with real tetrominoes (the odd-column fallback places a
// vertical I, which is only a tetromino at exactly 4 tall). Any other height falls back to
// per-cell colours.
function packStack(cols, rows, gapCol) {
  if (rows !== 4) return null
  return [...packRect(0, gapCol, rows), ...packRect(gapCol + 1, cols - gapCol - 1, rows)]
}

// Simulates an actual "Tetris" (4-line clear): a stack with one open well column,
// the long I-piece drops straight down to fill it, and all four completed rows
// flash then clear. `onClear` fires the instant the rows start clearing, so the
// registry can land its sound/confetti/text exactly on the payoff beat.
//
// `headroom` is empty well above the stack, so the piece is seen falling *inside* the
// playfield rather than arriving from off-screen — the board clips to its own bounds.
export function tetrisClear(container, { cols = 7, rows = 4, cellSize = 32, headroom = 4, onClear } = {}) {
  const FALL_MS = 550
  const FLASH_MS = 220

  if (prefersReducedMotion()) {
    onClear?.()
    return
  }

  const gapCol = Math.floor(cols / 2)
  const totalRows = rows + headroom

  const board = document.createElement('div')
  board.className = 'wheel-fx-tetris-board'
  board.style.width = `${cols * cellSize}px`
  board.style.height = `${totalRows * cellSize}px`
  // Drives the grid lines drawn behind the stack.
  board.style.setProperty('--cell', `${cellSize}px`)

  const cellNodes = []
  const placeCell = (c, r, color) => {
    const cell = document.createElement('div')
    cell.className = 'wheel-fx-tetris-cell'
    cell.style.left = `${c * cellSize}px`
    cell.style.top = `${(headroom + r) * cellSize}px`
    cell.style.width = `${cellSize}px`
    cell.style.height = `${cellSize}px`
    cell.style.background = color
    board.appendChild(cell)
    cellNodes.push(cell)
  }

  const packed = packStack(cols, rows, gapCol)
  if (packed) {
    packed.forEach((piece) => piece.cells.forEach(([c, r]) => placeCell(c, r, piece.color)))
  } else {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (c === gapCol) continue
        placeCell(c, r, TETROMINOES[Math.floor(Math.random() * TETROMINOES.length)].color)
      }
    }
  }

  // The falling I-piece: four cells stacked in the open well column.
  const piece = document.createElement('div')
  piece.className = 'wheel-fx-tetris-piece'
  piece.style.left = `${gapCol * cellSize}px`
  piece.style.top = `${headroom * cellSize}px`
  piece.style.width = `${cellSize}px`
  piece.style.height = `${rows * cellSize}px`
  // Starts with its base level with the top of the well, so it slides in rather than
  // appearing out of nowhere above the board.
  piece.style.setProperty('--drop-distance', `${-(headroom + rows) * cellSize}px`)
  piece.style.animationDuration = `${FALL_MS}ms`
  const pieceLines = []
  for (let r = 0; r < rows; r++) {
    const line = document.createElement('div')
    line.className = 'wheel-fx-tetris-piece-line'
    line.style.top = `${r * cellSize}px`
    line.style.height = `${cellSize}px`
    piece.appendChild(line)
    pieceLines.push(line)
  }
  board.appendChild(piece)

  spawn(container, board, FALL_MS + FLASH_MS + 700)

  later(() => {
    ;[...cellNodes, ...pieceLines].forEach((el) => el.classList.add('wheel-fx-tetris-flash'))
    later(() => {
      board.classList.add('wheel-fx-tetris-cleared')
      onClear?.()
    }, FLASH_MS)
  }, FALL_MS)
}

// An image (e.g. a gif) flying straight across the screen — Nyan Cat style.
export function flyImageAcross(container, { src, width = 180, duration = 1800, top = '40%' } = {}) {
  const img = document.createElement('img')
  img.className = 'wheel-fx-flyby'
  img.src = src
  img.alt = ''
  img.style.width = `${width}px`
  img.style.top = top
  img.style.animationDuration = `${duration}ms`
  spawn(container, img, duration + 100)
}

// An image (e.g. a reaction gif) popping in center screen — classic meme reveal.
//
// `blend` sets a CSS mix-blend-mode. `screen` is the useful one: it makes black render as
// fully transparent, which rescues any gif that ships bright content on a black field
// instead of a real alpha channel — the image then floats on the stage rather than sitting
// in a visible box.
export function popImage(container, { src, width = 240, top = '18%', duration = 2800, blend } = {}) {
  const img = document.createElement('img')
  img.className = 'wheel-fx-image-pop'
  img.src = src
  img.alt = ''
  img.style.width = `${width}px`
  img.style.top = top
  img.style.animationDuration = `${duration}ms`
  if (blend) img.style.mixBlendMode = blend
  spawn(container, img, duration + 100)
}

// An emoji falling with gravity-like acceleration, squashing on impact — Mic Drop style.
export function dropImpact(container, { emoji = '🎤', size = 72, fallDuration = 850, top = '46%' } = {}) {
  const el = document.createElement('span')
  el.className = 'wheel-fx-drop'
  el.textContent = emoji
  el.style.fontSize = `${size}px`
  el.style.top = top
  el.style.animationDuration = `${fallDuration}ms`
  spawn(container, el, fallDuration + 700)

  later(() => el.classList.add('wheel-fx-drop-impact'), fallDuration)
}

// Golden torus rings flying outward — the actual Sonic collectible-ring look, not an emoji.
export function ringBurst(container, { count = 24, size = 46, minDistance = 200, maxDistance = 560 } = {}) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div')
    el.className = 'wheel-fx-particle wheel-fx-gold-ring'
    const borderWidth = Math.max(4, Math.round(size * 0.22))
    el.style.width = `${size}px`
    el.style.height = `${size}px`
    el.style.borderWidth = `${borderWidth}px`
    const angle = Math.random() * Math.PI * 2
    const distance = minDistance + Math.random() * (maxDistance - minDistance)
    el.style.setProperty('--tx', `${Math.cos(angle) * distance}px`)
    el.style.setProperty('--ty', `${Math.sin(angle) * distance}px`)
    el.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`)
    el.style.animationDelay = `${Math.random() * 0.15}s`
    spawn(container, el, 1600)
  }
}

// Types text out one character at a time, terminal style. Pairs with playTypewriter(),
// which had no visual counterpart until now. `onDone` fires on the last character so a
// celebration can land its payoff exactly when the line finishes.
export function typeText(container, { text = '', color = '#7cf', top = '38%', charMs = 55, hold = 900, onDone } = {}) {
  const el = document.createElement('div')
  el.className = 'wheel-fx-type'
  el.style.color = color
  el.style.top = top

  const body = document.createElement('span')
  const cursor = document.createElement('span')
  cursor.className = 'wheel-fx-type-cursor'
  cursor.textContent = '▌'
  el.append(body, cursor)

  spawn(container, el, text.length * charMs + hold)

  // The joke is the text, not the typing — so under reduced motion (and for an empty
  // string, which would otherwise never resolve) show it all at once.
  if (prefersReducedMotion() || !text.length) {
    body.textContent = text
    onDone?.()
    return
  }

  for (let i = 1; i <= text.length; i++) {
    later(() => {
      body.textContent = text.slice(0, i)
      if (i === text.length) onDone?.()
    }, i * charMs)
  }
}

// Pixel-art sprite assembled from coloured cells — an 8-bit look with no image asset.
// `rows` is an array of equal-length strings; a space is an empty cell and every other
// character is looked up in `colors`. Cells pop in one after another.
export function pixelSprite(container, { rows = [], colors = {}, cell = 14, top = '42%', duration = 1800, stagger = 12 } = {}) {
  const width = rows.reduce((widest, row) => Math.max(widest, row.length), 0)
  const reduced = prefersReducedMotion()

  const board = document.createElement('div')
  board.className = 'wheel-fx-sprite'
  board.style.width = `${width * cell}px`
  board.style.height = `${rows.length * cell}px`
  board.style.top = top
  board.style.animationDuration = `${duration}ms`

  let placed = 0
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === ' ') continue
      const px = document.createElement('div')
      px.className = 'wheel-fx-sprite-px'
      px.style.left = `${c * cell}px`
      px.style.top = `${r * cell}px`
      px.style.width = `${cell}px`
      px.style.height = `${cell}px`
      px.style.background = colors[row[c]] ?? '#ffffff'
      // Without the stagger the sprite simply exists, which is the reduced-motion
      // version — the shape is the payoff, the assembly is decoration.
      if (reduced) px.style.animation = 'none'
      else px.style.animationDelay = `${placed * stagger}ms`
      board.appendChild(px)
      placed += 1
    }
  })

  spawn(container, board, duration + placed * stagger + 200)
}

// A labelled bar that fills (or drains, for boss health). `segments` makes it advance in
// discrete steps instead of smoothly — CI stages, install phases. `onComplete` fires when
// it tops out.
export function progressBar(
  container,
  { label = '', duration = 1600, color = '#06d6a0', top = '52%', segments = 0, drain = false, onComplete } = {},
) {
  const el = document.createElement('div')
  el.className = 'wheel-fx-bar'
  el.style.top = top

  const caption = document.createElement('div')
  caption.className = 'wheel-fx-bar-label'
  caption.textContent = label

  const track = document.createElement('div')
  track.className = 'wheel-fx-bar-track'
  const fill = document.createElement('div')
  fill.className = 'wheel-fx-bar-fill'
  fill.style.background = color
  track.appendChild(fill)
  el.append(caption, track)

  const end = drain ? 0 : 100
  fill.style.width = `${drain ? 100 : 0}%`

  spawn(container, el, duration + 700)

  if (prefersReducedMotion()) {
    fill.style.width = `${end}%`
    onComplete?.()
    return
  }

  if (segments > 0) {
    const step = duration / segments
    for (let i = 1; i <= segments; i++) {
      later(() => {
        const progress = (i / segments) * 100
        fill.style.width = `${drain ? 100 - progress : progress}%`
        if (i === segments) onComplete?.()
      }, i * step)
    }
    return
  }

  fill.style.transitionDuration = `${duration}ms`
  // One tick of delay so the browser commits the start width before the transition runs;
  // setting both in the same frame would skip the animation entirely.
  later(() => {
    fill.style.width = `${end}%`
  }, 20)
  later(() => onComplete?.(), duration + 20)
}

// Stars streaking outward from centre — warp speed. Under reduced motion they appear
// scattered and fade instead of rushing the viewer, which is the vestibular part.
export function starfield(container, { count = 70, duration = 1400, color = '#ffffff' } = {}) {
  const reduced = prefersReducedMotion()

  for (let i = 0; i < count; i++) {
    const el = document.createElement('div')
    el.className = 'wheel-fx-star'
    const angle = Math.random() * Math.PI * 2
    const distance = 240 + Math.random() * 620
    const tx = Math.cos(angle) * distance
    const ty = Math.sin(angle) * distance

    el.style.background = color
    el.style.animationDelay = `${Math.random() * 300}ms`

    if (reduced) {
      el.classList.add('wheel-fx-star-still')
      el.style.transform = `translate(${tx}px, ${ty}px)`
      el.style.animationDuration = `${duration}ms`
    } else {
      el.style.setProperty('--tx', `${tx}px`)
      el.style.setProperty('--ty', `${ty}px`)
      el.style.setProperty('--angle', `${(angle * 180) / Math.PI}deg`)
      el.style.animationDuration = `${duration * (0.6 + Math.random() * 0.6)}ms`
    }

    spawn(container, el, duration * 1.2 + 400)
  }
}

// Darkens the edges of the room so everything recedes except the winner — the Legendary
// tier's "this one matters" beat. Sits at z-index 42, just under .winner-card at 43, so
// the name stays bright while the rest dims.
//
// `solid` fills the whole screen instead of fanning out from a clear centre. Needed when
// the point is that the lights actually went out, rather than that attention narrowed —
// a radial vignette leaves the middle untouched, which reads as nothing on a light stage.
//
// Deliberately not gated on reduced motion: it's an opacity fade rather than movement,
// and it's what keeps a five-second Legendary legible.
export function vignette(container, { duration = 2600, opacity = 0.82, solid = false } = {}) {
  const el = document.createElement('div')
  el.className = solid ? 'wheel-fx-vignette wheel-fx-vignette-solid' : 'wheel-fx-vignette'
  el.style.setProperty('--vignette-opacity', String(opacity))
  el.style.animationDuration = `${duration}ms`
  spawn(container, el, duration)
}

// A scrolling banner across the screen — stadium boards, end credits, arcade attract mode.
export function marquee(
  container,
  { text = '', color = '#ffd166', background = 'rgba(0, 0, 0, 0.55)', duration = 2600, top = '30%', repeatCount = 3 } = {},
) {
  const el = document.createElement('div')
  el.className = 'wheel-fx-marquee'
  el.style.top = top
  el.style.background = background

  const strip = document.createElement('div')
  strip.className = 'wheel-fx-marquee-strip'
  strip.style.color = color
  strip.textContent = Array.from({ length: repeatCount }, () => text).join('   •   ')
  strip.style.animationDuration = `${duration}ms`
  el.appendChild(strip)

  if (prefersReducedMotion()) {
    strip.style.animation = 'none'
    strip.textContent = text
    strip.classList.add('wheel-fx-marquee-static')
  }

  spawn(container, el, duration + 200)
}

// Something flying across the screen with a wake behind it — Nyan Cat's rainbow. The tail
// is a gradient stretched out behind the flyer inside the same moving wrapper, rather than
// spawned particles, so it stays glued to it without having to read animated positions.
export function trail(
  container,
  {
    emoji = '🚀',
    src,
    size = 64,
    duration = 2000,
    top = '40%',
    colors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'],
  } = {},
) {
  const wrap = document.createElement('div')
  wrap.className = 'wheel-fx-trail'
  wrap.style.top = top
  wrap.style.animationDuration = `${duration}ms`

  const tail = document.createElement('div')
  tail.className = 'wheel-fx-trail-tail'
  tail.style.height = `${size * 0.8}px`
  tail.style.background = `linear-gradient(90deg, transparent, ${colors.join(', ')})`

  const flyer = src ? document.createElement('img') : document.createElement('span')
  flyer.className = 'wheel-fx-trail-flyer'
  if (src) {
    flyer.src = src
    flyer.alt = ''
    flyer.style.width = `${size}px`
  } else {
    flyer.textContent = emoji
    flyer.style.fontSize = `${size}px`
  }

  wrap.append(tail, flyer)

  if (prefersReducedMotion()) {
    wrap.style.animation = 'none'
    wrap.classList.add('wheel-fx-trail-static')
  }

  spawn(container, wrap, duration + 200)
}

// Audio bars pumping along the bottom of the screen. The pulse is an infinite CSS
// animation rather than repeat(), so it needs no manual cancel — spawn's lifespan ends it.
export function equalizer(
  container,
  { bars = 22, duration = 2400, colors = ['#f72585', '#7209b7', '#4361ee', '#4cc9f0'], height = 220 } = {},
) {
  const reduced = prefersReducedMotion()
  const el = document.createElement('div')
  el.className = 'wheel-fx-eq'
  el.style.height = `${height}px`

  for (let i = 0; i < bars; i++) {
    const bar = document.createElement('div')
    bar.className = 'wheel-fx-eq-bar'
    bar.style.background = colors[i % colors.length]

    if (reduced) {
      // Frozen mid-song rather than pumping: still reads as an equalizer.
      bar.style.animation = 'none'
      bar.style.transform = `scaleY(${0.25 + Math.random() * 0.7})`
    } else {
      bar.style.animationDuration = `${260 + Math.random() * 340}ms`
      bar.style.animationDelay = `${Math.random() * 200}ms`
    }

    el.appendChild(bar)
  }

  spawn(container, el, duration)
}

// A vertical credit roll — the bottom-to-top crawl at the end of a film. `marquee` only
// scrolls sideways, which reads as a stadium board or a news ticker, not as credits.
//
// `lines` takes `{ role, name }` pairs and renders them the way real credits are set: a small
// dim role above a larger bright name. A bare string renders as a single centred line.
export function creditsRoll(
  container,
  { lines = [], duration = 2600, color = '#eaeaf2', fontSize = 26 } = {},
) {
  const root = document.createElement('div')
  root.className = 'wheel-fx-credits'

  const roll = document.createElement('div')
  roll.className = 'wheel-fx-credits-roll'
  roll.style.color = color
  roll.style.fontSize = `${fontSize}px`
  roll.style.animationDuration = `${duration}ms`

  lines.forEach((line) => {
    const block = document.createElement('div')
    block.className = 'wheel-fx-credits-block'

    if (typeof line === 'string') {
      block.textContent = line
    } else {
      if (line.role) {
        const role = document.createElement('div')
        role.className = 'wheel-fx-credits-role'
        role.textContent = line.role
        block.appendChild(role)
      }
      if (line.name) {
        const name = document.createElement('div')
        name.className = 'wheel-fx-credits-name'
        name.textContent = line.name
        block.appendChild(name)
      }
    }

    roll.appendChild(block)
  })

  // Reduced motion: the credits sit centred instead of travelling, so the text is still
  // readable without the vertical scroll.
  if (prefersReducedMotion()) roll.classList.add('wheel-fx-credits-still')

  root.appendChild(roll)
  spawn(container, root, duration + 200)
}

// A sprite travelling across the screen eating a line of dots. Each dot clears as the
// sprite's leading edge reaches it, and `onEat` fires on contact — so a chomp sound can be
// locked to the sprite actually arriving at each dot rather than to a fixed interval that
// drifts out of sync with the travel.
//
// Everything lives inside one full-screen root so spawn() has a single node to clean up,
// with the dots positioned as a percentage of it.
export function eatPath(
  container,
  {
    src,
    emoji = '🟡',
    size = 80,
    duration = 2000,
    top = '46%',
    dots = 9,
    dotEmoji = '•',
    dotSize = 30,
    dotColor = '#ffd166',
    onEat,
  } = {},
) {
  const reduced = prefersReducedMotion()

  const root = document.createElement('div')
  root.className = 'wheel-fx-eat'

  const FIRST = 8
  const LAST = 92
  // Matches the keyframes below: the sprite travels from -20% to 115%, a 135% span.
  const TRAVEL = 135
  const step = dots > 1 ? (LAST - FIRST) / (dots - 1) : 0
  // A sprite facing right has its mouth on its leading edge, so contact happens roughly one
  // sprite-width before its left edge reaches the dot.
  const leadPct = (size / Math.max(window.innerWidth, 1)) * 100

  const scheduled = []
  for (let i = 0; i < dots; i++) {
    const x = FIRST + step * i
    const dot = document.createElement('span')
    dot.className = 'wheel-fx-eat-dot'
    dot.textContent = dotEmoji
    dot.style.left = `${x}%`
    dot.style.top = top
    dot.style.fontSize = `${dotSize}px`
    dot.style.color = dotColor
    root.appendChild(dot)
    scheduled.push({ dot, at: Math.max(0, (duration * (x - leadPct + 20)) / TRAVEL) })
  }

  const flyer = src ? document.createElement('img') : document.createElement('span')
  flyer.className = reduced ? 'wheel-fx-eat-flyer wheel-fx-eat-flyer-still' : 'wheel-fx-eat-flyer'
  flyer.style.top = top
  if (src) {
    flyer.src = src
    flyer.alt = ''
    flyer.style.width = `${size}px`
  } else {
    flyer.textContent = emoji
    flyer.style.fontSize = `${size}px`
  }
  if (!reduced) flyer.style.animationDuration = `${duration}ms`
  root.appendChild(flyer)

  spawn(container, root, duration + 400)

  // The dots still clear on schedule under reduced motion — the sprite just sits centre
  // screen instead of travelling, so the sound and the payoff survive without the sweep.
  scheduled.forEach(({ dot, at }) => {
    later(() => {
      dot.classList.add('wheel-fx-eat-dot-gone')
      onEat?.()
    }, at)
  })
}

// Pixel-art row data for pixelSprite. Characters index into each sprite's own palette.
const SPRITES = {
  invader: {
    colors: { g: '#39ff14' },
    rows: [
      '  g     g  ',
      '   g   g   ',
      '  ggggggg  ',
      ' gg ggg gg ',
      'ggggggggggg',
      'g ggggggg g',
      'g g     g g',
      '   gg gg   ',
    ],
  },
  heart: {
    colors: { r: '#ff2d55' },
    rows: [
      ' rr   rr ',
      'rrrrrrrrr',
      'rrrrrrrrr',
      'rrrrrrrrr',
      ' rrrrrrr ',
      '  rrrrr  ',
      '   rrr   ',
      '    r    ',
    ],
  },
  mushroom: {
    colors: { g: '#3ec300', w: '#fff6e0' },
    rows: [
      '  ggggg  ',
      ' ggwwwgg ',
      'gwwgggwwg',
      'gwgggggwg',
      'ggggggggg',
      '  wwwww  ',
      ' wwgwgww ',
      ' wwwwwww ',
      '  wwwww  ',
    ],
  },
}

export { EMOJIS, CODE_SYMBOLS, SPRITES }
