// Pac-Man Chomp: a meeting that could have been a message, eaten letter by letter.
import { later } from '../runtime'
import { playChomp, playPowerUp, playZap } from '../sound'
import { arcade, art } from '../uncommon/space-invaders'

export const duration = 2800
export const assets = []
export const stage = '#000006'

const [START, POWER, EATEN, END] = [120, 1250, 1620, 1720]
const MEETINGS = ['ALL HANDS', 'WEEKLY SYNC', 'QUICK CHAT?', 'STATUS CALL']
const GHOST = ['     ####     ', '   ########   ', '  ##########  ', ' ############ ', ' ##ww####ww## ', ' #wwww##wwww# ', '##wwbb##wwbb##', '##wwbb##wwbb##', '###ww####ww###', '##############', '##############', '##############']
const SCARED = ['     ####     ', '   ########   ', '  ##########  ', ' ############ ', ' ############ ', ' ###pp##pp### ', '####pp##pp####', '##############', '##############', '##pp##pp##pp##', '#p##pp##pp##p#', '##############']
const SKIRTS = [['## ###  ### ##', '#   ##  ##   #'], ['#### #### ####', ' ##   ##   ## ']]

export function run(container, { winner } = {}) {
  const name = winner || 'Player 1'
  const meeting = MEETINGS[Math.floor(Math.random() * MEETINGS.length)]
  const { ctx, W, H, box, stamp, print, play } = arcade(container, duration, 300)
  const tall = H > W
  const mid = Math.round(H / 2)
  const half = tall ? 34 : 38 // of the corridor in the middle
  const R = tall ? 19 : 26
  const big = tall ? 3 : 4
  const ghosts = (rows, colors) => SKIRTS.map((skirt) => art([...rows, ...skirt], colors))
  const [red, blue] = [ghosts(GHOST, { '#': '#ff2222', w: '#fff', b: '#2438ff' }), ghosts(SCARED, { '#': '#2438ff', p: '#ffd0b8' })]

  // The maze never changes, so it is drawn once: blocks with a double blue line, and dots between them.
  const maze = document.createElement('canvas')
  maze.width = W
  maze.height = H
  const pen = maze.getContext('2d')
  pen.fillStyle = stage
  pen.fillRect(0, 0, W, H)
  const wall = (x, y, w, h) =>
    [[0, '#2438ff'], [1, stage], [3, '#2438ff'], [4, '#05072a']].forEach(([inset, color]) => {
      pen.fillStyle = color
      pen.beginPath()
      pen.roundRect(x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(1, 6 - inset))
      pen.fill()
    })
  const lane = 18
  const widths = tall ? [70, 34, 70] : [48, 84, 40, 84, 48]
  const sum = widths.reduce((a, b) => a + b + lane, -lane)
  const rows = Math.ceil((mid - half) / 48)
  for (const side of [-1, 1])
    for (let row = 0; row < rows; row++) {
      const y = side < 0 ? mid - half - 30 - row * 48 : mid + half + row * 48
      const dotY = side < 0 ? y - lane / 2 : y + 30 + lane / 2
      pen.fillStyle = '#ffb8ae'
      for (let x = W / 2 % 12; x < W; x += 12) pen.fillRect(Math.round(x) - 1, Math.round(dotY) - 1, 2, 2)
      // Every other row is shifted, which makes the lanes turn corners.
      let x = Math.round((W - sum) / 2) - (row % 2 ? 0 : widths[0] / 2 + lane)
      for (const w of row % 2 ? widths : [...widths, widths[0]]) {
        wall(x, y, w, 30)
        x += w + lane
      }
    }

  const size = tall ? 2 : 4
  const gap = (W - (tall ? 62 : 130)) / meeting.length
  const letterX = (i) => (tall ? 16 : 40) + gap * (i + 0.5)
  const pellet = W - (tall ? 24 : 46)
  const eatAt = (x) => START + ((POWER - START) * (x + R)) / (pellet + R)

  play(
    (t) => {
      ctx.drawImage(maze, 0, 0)
      const eaten = [...meeting].filter((c, i) => c !== ' ' && t >= eatAt(letterX(i))).length
      const score = eaten * 10 + (t >= POWER ? 50 : 0) + (t >= EATEN ? 200 : 0)
      box(stage, 0, 0, W, 23)
      print(`1UP ${String(score).padStart(4, '0')}`, 6, 5, { size: 2 })
      if (!tall) print('HI-SCORE 0900', W - 6, 5, { size: 2, align: 1 })

      if (t < END) {
        ;[...meeting].forEach((c, i) => {
          if (c !== ' ' && t < eatAt(letterX(i))) print(c, letterX(i), mid - size * 3.5, { size, color: '#ffb8ae', align: 0.5 })
        })
        if (t < POWER && Math.floor(t / 130) % 2 === 0) {
          ctx.fillStyle = '#ffb8ae'
          ctx.beginPath()
          ctx.arc(pellet, mid, tall ? 6 : 9, 0, 7)
          ctx.fill()
        }
      }

      // The ghost follows him in, sees the big dot go, and runs back the way it came.
      const scared = t >= POWER
      const away = Math.max(0, t - POWER) / (EATEN - POWER)
      const chase = -R + ((pellet + R) * (t - START)) / (POWER - START)
      const ghostX = scared ? pellet - (tall ? 78 : 150) - away * W : chase - (tall ? 78 : 150)
      if (t < END) {
        stamp((scared ? blue : red)[Math.floor(t / 110) % 2], ghostX - 7 * big, mid - 7 * big, big)
        const [label, wide] = scared ? ['DECLINED!', tall ? 60 : 116] : ['RECURRING INVITE', tall ? 102 : 200]
        const labelX = Math.max(wide / 2 + 3, Math.min(W - wide / 2 - 3, ghostX))
        const labelY = mid - half - (tall ? 15 : 24)
        box(scared ? '#2438ff' : '#ff2222', labelX - wide / 2, labelY, wide, tall ? 13 : 22)
        print(label, labelX, labelY + (tall ? 3 : 4), { size: tall ? 1 : 2, align: 0.5 })
      }

      const x = scared ? pellet - away * (W + R * 2) : chase
      if (t > START && x > -R) {
        const bite = 0.08 + 0.72 * Math.abs(Math.sin(t / 62))
        const facing = scared ? Math.PI : 0
        ctx.fillStyle = '#ffe600'
        ctx.beginPath()
        ctx.moveTo(Math.round(x), mid)
        ctx.arc(Math.round(x), mid, R, facing + bite, facing - bite)
        ctx.fill()
      }

      if (t >= END) {
        print(name, W / 2, mid - (tall ? 22 : 30), { size: tall ? 4 : 5, color: '#4de3ff', align: 0.5, room: W - 16 })
        if (Math.floor((t - END) / 180) % 4 !== 3) print('READY!', W / 2, mid + (tall ? 11 : 12), { size: tall ? 2 : 3, color: '#ffe600', align: 0.5 })
        const y = mid + half + (tall ? 5 : 4)
        const wide = tall ? 164 : 326
        box('#2438ff', W / 2 - wide / 2 - 1, y - (tall ? 6 : 5), wide + 2, 32)
        box(stage, W / 2 - wide / 2, y - (tall ? 5 : 4), wide, 30)
        print('+30 MINUTES BACK', W / 2, y + (tall ? 6 : 4), { size: tall ? 1 : 2, color: '#ffb8ae', align: 0.5 })
      }
    },
    [600, END + 10],
  )

  for (let i = 0; i < 6; i++) later(playChomp, START + 80 + i * 180)
  later(playZap, POWER)
  later(playPowerUp, END)
}
