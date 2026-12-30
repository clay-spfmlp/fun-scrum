// Tetris Clear: the sprint has piled up, and one long DONE clears all of it.
import { flash, screenShake } from '../primitives'
import { later } from '../runtime'
import { playCountdownBlip, playFanfare, playLineClear, playThump } from '../sound'
import { arcade, textWidth } from './space-invaders'

export const duration = 3700
export const assets = []
export const stage = '#10123a'

const [LOCK, ENTER, TURN, MOVE, DROP, LAND, WIPED, FALLEN] = [420, 500, 850, 920, 1330, 1440, 1950, 2080]
const [COLS, ROWS] = [10, 16]

// Light edge, face and dark edge.
const COLORS = {
  I: ['#c9fcff', '#2cc3d6', '#0b7285'],
  O: ['#fff6b0', '#fcc419', '#a86f00'],
  T: ['#f0c2ff', '#b14be0', '#5f1a85'],
  S: ['#c6ffb8', '#40c057', '#1b6b2c'],
  Z: ['#ffc4c4', '#fa5252', '#8f1d1d'],
  J: ['#c3d4ff', '#4c6ef5', '#1f3496'],
  L: ['#ffdcb0', '#fd7e14', '#8f4300'],
}

// The pile from the bottom row up. The last column is the way in for the long piece.
const PILE = ['IIIILLLOO', 'OOIIIILOO', 'OOTTTIIII', 'JJJTIIIIL', 'JZZTTTOOL', 'ZZ  T OOL', '        L']
// What the four long pieces lying in it stand for: [row, column, word].
const ITEMS = [[0, 0, 'BUGS'], [1, 2, 'DOCS'], [2, 5, 'TESTS'], [3, 4, 'DEMO']]

export function run(container, { winner } = {}) {
  const name = winner ?? 'The team'
  const { W, H, box, print, play } = arcade(container, duration, 300)
  const tall = H > W
  const strip = tall ? 46 : 0
  const cell = Math.min(Math.floor((H - strip) / ROWS), Math.floor((W - 8) / COLS))
  const left = Math.round((W - cell * COLS) / 2)
  const floor = tall ? strip + 4 + cell * Math.floor((H - strip - 6) / cell) : H
  const right = left + cell * COLS
  const edge = Math.max(1, Math.round(cell / 8))

  // x and y count cells, y from the bottom.
  const brick = (kind, x, y, size = cell, from = left, base = floor) => {
    const [light, face, dark] = COLORS[kind]
    const [px, py] = [from + x * size, base - (y + 1) * size]
    box(dark, px, py, size - 1, size - 1)
    box(light, px, py, size - 1 - edge, size - 1 - edge)
    box(face, px + edge, py + edge, size - 1 - edge * 2, size - 1 - edge * 2)
  }
  const panel = (x, y, width, height, title) => {
    box('#6d7be0', x, y, width, height)
    box('#05061a', x + 2, y + 2, width - 4, height - 4)
    print(title, x + width / 2, y + 6, { color: '#9fb0ff', align: 0.5, size: tall ? 1 : 2, room: width - 8 })
  }
  const number = (value, x, y, width) => print(value, x + width / 2, y, { align: 0.5, size: tall ? 2 : 3, room: width - 8 })

  play(
    (t) => {
      // The wall behind the machine.
      box(stage, 0, 0, W, H)
      for (let y = 0; y * 16 < H; y++)
        for (let x = 0; x * 32 < W + 32; x++) {
          box('#1c2063', x * 32 - (y % 2) * 16, y * 16, 30, 14)
          box('#262b7d', x * 32 - (y % 2) * 16, y * 16, 30, 2)
        }
      box('#6d7be0', left - 4, strip, cell * COLS + 7, H)
      box('#05061a', left - 1, strip ? strip + 3 : 0, cell * COLS + 1, floor - strip)
      for (let x = 1; x < COLS; x++) box('#10132e', left + x * cell - 1, strip ? strip + 3 : 0, 1, floor - strip)

      const lines = t >= WIPED ? 140 : 136
      const score = Math.round(Math.min(1, Math.max(0, (t - WIPED) / 700)) * 120) * 100 + 41200
      if (tall) {
        const third = (W - 16) / 3
        panel(4, 4, third, 38, 'NEXT')
        print('LUNCH', 4 + third / 2, 23, { align: 0.5, size: 2, room: third - 8, color: '#fcc419' })
        panel(8 + third, 4, third, 38, 'LINES')
        number(String(lines), 8 + third, 21, third)
        panel(12 + third * 2, 4, third, 38, 'LEVEL')
        number('FRI', 12 + third * 2, 21, third)
      } else {
        const side = Math.min(118, left - 16)
        const [a, b] = [(left - 4 - side) / 2, right + 3 + (W - right - 3 - side) / 2]
        panel(a, 14, side, 56, 'SCORE')
        number(String(score), a, 41, side)
        panel(a, 90, side, 128, 'PIECES')
        ;[['Z', 'BUGS', '012'], ['S', 'DOCS', '001'], ['T', 'MEETINGS', '099'], ['O', 'EMAIL', '340']].forEach(([kind, word, count], i) => {
          brick(kind, 0, 0, 13, a + 9, 126 + i * 24 + 3)
          print(word, a + 27, 116 + i * 24, { room: side - 60 })
          print(count, a + side - 8, 116 + i * 24, { align: 1, color: '#fcc419' })
        })
        panel(b, 14, side, 86, 'NEXT')
        for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) brick('O', x, y, 18, b + side / 2 - 18, 78)
        print('LUNCH', b + side / 2, 87, { align: 0.5, color: '#fcc419' })
        panel(b, 110, side, 56, 'LINES')
        number(String(lines), b, 137, side)
        panel(b, 176, side, 56, 'LEVEL')
        number('FRI', b, 203, side)
      }

      const fallen = t < WIPED ? 0 : Math.min(4, ((t - WIPED) / (FALLEN - WIPED)) * 4)
      PILE.forEach((row, y) => {
        if (y < 4 && t >= WIPED) return
        ;[...row].forEach((kind, x) => kind !== ' ' && brick(kind, x, y - (y < 4 ? 0 : fallen)))
      })
      if (t < WIPED)
        for (const [y, x, word] of ITEMS) {
          const size = Math.max(1, Math.floor((cell * 4 - 6) / textWidth(word)))
          print(word, left + (x + 2) * cell, floor - (y + 0.5) * cell - 3.5 * size, { size, color: '#04323a', align: 0.5, room: cell * 4 })
        }
      // One ordinary piece first, so that the game is already going.
      const top = Math.floor((floor - strip) / cell)
      const at = Math.max(5, Math.round(top - 3 - ((top - 8) * t) / LOCK)) - fallen
      for (const [x, y] of [[2, 0], [3, 0], [3, 1], [4, 1]]) brick('S', x, at + y)

      // The long one: in lying down, up on its end, across, and straight down the gap.
      if (t >= ENTER && t < WIPED) {
        const standing = t >= TURN
        const column = standing ? Math.min(9, 5 + Math.max(0, Math.floor(((t - MOVE) / (DROP - 60 - MOVE)) * 5))) : 3
        const steps = Math.floor((t - ENTER) / 170)
        const y = t < DROP ? top - 2 - steps : Math.max(0, (top - 6) * (1 - (t - DROP) / (LAND - DROP)))
        ;[...'DONE'].forEach((c, i) => {
          const [cx, cy] = standing ? [column, y + (t < DROP ? 1 : 3) - i] : [column + i, y]
          brick('I', cx, cy)
          const size = Math.max(1, Math.floor((cell - 2) / 7))
          print(c, left + (cx + 0.5) * cell, floor - (cy + 0.5) * cell - 3.5 * size, { size, color: '#04323a', align: 0.5 })
        })
      }
      // The four rows turn white from the middle outward, then they are gone.
      if (t >= LAND && t < WIPED) {
        const half = Math.min(1, (t - LAND) / 300) * cell * 5
        box('#fff', left + cell * 5 - half, floor - cell * 4, half * 2 - 1, cell * 4 - 1)
      }

      if (t >= FALLEN) {
        const mid = H * (tall ? 0.42 : 0.36)
        const grow = Math.min(1, (t - FALLEN) / 120)
        const band = (tall ? 92 : 122) * grow
        box('#fff', 0, mid - band / 2 - 2, W, band + 4)
        box('#0a0c33', 0, mid - band / 2, W, band)
        if (grow === 1) {
          const y = mid - (tall ? 36 : 50)
          ;[...'TETRIS!'].forEach((c, i) => {
            const size = tall ? 4 : 8
            print(c, W / 2 + (i - 3.5) * 6 * size, y, { size, color: COLORS['ZLOSIJT'[i]][1], shadow: COLORS['ZLOSIJT'[i]][2] })
          })
          print(name, W / 2, y + (tall ? 38 : 64), { size: tall ? 2 : 3, align: 0.5, color: '#ffe14d' })
          print('CLEARED THE SPRINT', W / 2, y + (tall ? 62 : 90), { size: 2, align: 0.5, room: W - 6 })
        }
      }
    },
    [ENTER, LAND - 1, FALLEN + 200],
  )

  later(playThump, LOCK)
  for (let i = 0; i < 4; i++) later(playCountdownBlip, MOVE + i * 90)
  later(() => {
    playThump()
    screenShake(container, { duration: 200 })
  }, LAND)
  later(playLineClear, LAND + 60)
  later(() => {
    flash(container, { duration: 200 })
    playFanfare()
  }, FALLEN)
}
