// Super Effective: a wild Scope Creep turns up in a handheld monster battle, and "no" is its weakness.
import { flash, screenShake } from '../primitives'
import { later } from '../runtime'
import { playFanfare, playPop, playRiser, playThump, playZap } from '../sound'
import { arcade, art, textWidth } from './space-invaders'

export const duration = 3800
export const assets = []
export const stage = '#d8f0c0'

const [APPEAR, ATTACK, THROW, HIT, DRAINED, FAINT, VERDICT, CHEER] = [250, 1150, 1400, 1700, 2050, 2150, 2250, 2600]
const LETTER = 13 // ms

// The left halves; the right halves mirror them.
const CREEP = [
  '     kk         ', '    kVVk        ', '    kVvVk       ', '     kVVk   kkkk', '      kPPkkkPPPP', '     kPPPPPPPPPP', '    kPPLLPPPPPPP', '   kPPLLPPPPPPPP', '   kPPLPkkkkPPPP',
  '  kPPPPkwwwwkPPP', '  kPPPkwwwwwwkPP', '  kPPPkwwwkkwkPP', '  kPPPkwwwkkwkPP', '  kPPPPkwwwwkPPP', ' kkPPPPPkkkkPPPP', 'kPkPPrrrPPPPPPPP', 'kPPkPrrrPkPPPPPP', 'kPPPkPPPPkkkkkkk',
  ' kPPPPPPPPkwkmmm', '  kkPPPPPPkkmmtt', '   kPDPPPPPkkttt', '  kPPDDPPPPPkkkk', ' kPPPPDDDPPPPPPP', 'kPPkkPPDDDDDDDDD', 'kPPk kPPkkDDDDDD', ' kPPkkPPPkkPPkkD', '  kkk kkkk kPPPk', '            kkkk',
]
const HERO = [
  '      kkkkkk', '    kkbbbbbb', '   kbbhhhhhh', '  kbhhhhhhhh', '  kbhhHHhhhh', ' kkbhHhhhhhh', 'kcckhhhhhhhh', 'kcckhhhhhHHh', 'kcckhhhhHhhh', 'kcckhhhhhhhh', ' kk khhhhhhh', '    kkhhhhhh', '     kksssss', '      kkssss',
  '   kkkkGGGGG', ' kkgggkGGGGG', 'kggggggkkGGG', 'kgggggggggkk', 'kggggggggggg', 'kggGgggggggg', 'kgGggggggggg', 'kgGggggggggg',
]
// What it was standing on.
const DEADLINE = [
  '   kk       ', ' kkkkkkkkkkk', 'krrrrrrrrrrr', 'krrrrrrrrrrr', 'kkkkkkkkkkkk', 'kwwwwwwwwwww', 'kwwwkkwwwwww', 'kwwwkkwwwwww', 'kwppwwwwkwww', 'kwppwwwwwkkk', 'kwwwwwwwwwww', 'kkkkkkkkkkkk', '   kk       ', '  kkk       ',
]
const both = (rows) => rows.map((row) => row + [...row].reverse().join(''))
const NOTES = [[3, 4], [23, 7], [20, 20], [1, 19], [14, 0]]

export function run(container, { winner } = {}) {
  const name = winner ?? 'You'
  const { ctx, W, H, box, stamp, print, play } = arcade(container, duration, 300)
  const tall = H > W
  const creep = art(both(CREEP), { k: '#2a1440', P: '#9a5be0', L: '#d3a8ff', D: '#6d35ad', V: '#58b947', v: '#a8e87c', w: '#ffffff', r: '#ff7fb0', m: '#5c1030', t: '#ff6b81' })
  const hero = art(both(HERO), { k: '#1c1c2e', b: '#4a4f6e', c: '#e8423f', h: '#7a4a21', H: '#a86d35', s: '#f0b98a', g: '#2f7fe0', G: '#1d55a5' })

  const deadline = art(both(DEADLINE), { k: '#28301c', r: '#e8423f', w: '#ffffff', p: '#ffb3c7' })

  const size = tall ? 2 : 3
  const lineRoom = W - 24
  const wrap = (text, size) =>
    text.split(/ (?!NO!)/).reduce((lines, word) => {
      const longer = lines.length ? `${lines.at(-1)} ${word}` : word
      if (lines.length && textWidth(longer) * size <= lineRoom) lines[lines.length - 1] = longer
      else lines.push(word)
      return lines
    }, [])
  const script = [[APPEAR, 'Wild SCOPE CREEP appeared!'], [ATTACK, `${name} used SAY NO!`], [VERDICT, "It's super effective! The deadline survived!"]].map(([at, text]) => {
    // A very long name gets smaller letters rather than a line that falls off the box.
    const large = wrap(text, size)
    return large.length > (tall ? 4 : 2) ? [at, wrap(text, size - 1), size - 1] : [at, large, size]
  })
  const talk = tall ? 96 : 68
  const field = H - talk
  const foe = { x: tall ? W - 70 : W * 0.74, y: tall ? field * 0.52 : field * 0.66, size: tall ? 3 : 4 }
  const us = { x: tall ? 52 : W * 0.24, y: field, size: tall ? 4 : 5 }

  // An ellipse in steps of a pixel.
  const disc = (color, x, y, rx, ry) => {
    for (let dy = -ry; dy < ry; dy += 2) {
      const half = rx * Math.sqrt(1 - (dy / ry) ** 2)
      box(color, x - half, y + dy, half * 2, 2)
    }
  }
  const status = (x, y, who, level, health) => {
    const width = tall ? 126 : 194
    box('#28301c', x, y, width, 36)
    box('#fbfbe8', x + 2, y + 2, width - 4, 32)
    // The box is small, so a very long name is cut the way these games always cut them.
    let short = who
    while (textWidth(short) > width - 44) short = short.slice(0, -1)
    print(short, x + 7, y + 7, { size: tall ? 1 : 2, color: '#28301c', room: width - 44 })
    print(level, x + width - 7, y + 10, { color: '#28301c', align: 1 })
    box('#28301c', x + 6, y + 24, width - 12, 7)
    print('HP', x + 9, y + 24, { color: '#ffc53d' })
    box('#6b7358', x + 23, y + 26, width - 31, 3)
    box(health > 0.5 ? '#35c04a' : health > 0.2 ? '#f0b020' : '#e8423f', x + 23, y + 26, (width - 31) * health, 3)
  }

  play(
    (t) => {
      const part = (from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)))
      for (let y = 0; y < field; y += 8) box(y < field * 0.42 ? (y % 16 ? '#c2ecff' : '#d3f3ff') : y % 16 ? '#b9e596' : '#c8eda8', 0, y, W, 8)
      // Hills far away.
      for (let i = 0; i < 6; i++) disc(i % 2 ? '#8fd0a0' : '#7cc494', (i * W) / 5, field * 0.42, W * 0.15, 16 + (i % 3) * 8)
      box('#c8eda8', 0, field * 0.42, W, 40)

      const slide = (1 - part(0, 500)) * W
      disc('#6fae52', foe.x - slide, foe.y, foe.size * 24, foe.size * 5)
      disc('#93d070', foe.x - slide, foe.y - 2, foe.size * 22, foe.size * 4)
      disc('#6fae52', us.x + slide, us.y, us.size * 20, us.size * 5)
      disc('#93d070', us.x + slide, us.y, us.size * 18, us.size * 4)

      // It sinks behind its own platform when it faints.
      const tallness = creep.height * foe.size
      const feet = foe.y + foe.size * 2
      const shake = t > HIT && t < FAINT ? (Math.floor(t / 50) % 2 ? 6 : -6) : 0
      const blink = t > HIT && t < DRAINED && Math.floor((t - HIT) / 90) % 2 === 1
      if (!blink && t < FAINT + 300) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 0, W, feet)
        ctx.clip()
        const x = foe.x - 16 * foe.size - slide + shake
        const y = feet - tallness + part(FAINT, FAINT + 300) * tallness + (t < HIT ? Math.floor(t / 260) % 2 : 0) * 2
        stamp(creep, x, y, foe.size)
        // Every moment it stands there, somebody adds one more thing to it.
        NOTES.forEach(([nx, ny], i) => {
          if (t < 520 + i * 150) return
          const [px, py] = [x + nx * foe.size, y + ny * foe.size]
          box('#b08a10', px, py, 17, 15)
          box('#ffe45c', px, py, 16, 14)
          print('+1', px + 3, py + 4, { color: '#5a3d00' })
        })
        ctx.restore()
      }

      // And there is the deadline, unharmed, hopping for joy.
      if (t >= CHEER) stamp(deadline, foe.x - 12 * foe.size, feet - (14 * foe.size - 2) * part(CHEER, CHEER + 120) - Math.abs(Math.sin((t - CHEER) / 130)) * 12, foe.size)

      const lunge = Math.sin(part(THROW - 100, THROW + 150) * Math.PI) * 14
      stamp(hero, us.x - 12 * us.size + slide + lunge, us.y - hero.height * us.size + 2, us.size)

      status(tall ? 6 : 8, tall ? 14 : 10, 'SCOPE CREEP', 'LV99', 1 - part(HIT, DRAINED))
      status(W - (tall ? 130 : 202), field - (tall ? 48 : 46), name, 'LV5', 1)

      // The word itself is the weapon.
      if (t >= THROW && t < HIT + 120) {
        const p = part(THROW, HIT)
        const big = Math.round(2 + p * (tall ? 3 : 6))
        const [x, y] = [us.x + 20 + (foe.x - us.x - 20) * p, us.y - 80 + (foe.y - tallness / 2 - us.y + 80) * p]
        for (let i = 0; i < 12; i++) {
          const angle = (i * Math.PI) / 6
          box('#fff', x + Math.cos(angle) * big * 13 - big, y + Math.sin(angle) * big * 8 - big, big * 2, big * 2)
        }
        disc('#e8423f', x, y, big * 12, big * 7)
        print('NO!', x + big / 2, y - big * 3.5, { size: big, align: 0.5 })
      }

      box('#28301c', 0, field, W, talk)
      box('#fbfbe8', 3, field + 3, W - 6, talk - 6)
      box('#e8423f', 5, field + 5, W - 10, 1)
      box('#e8423f', 5, H - 6, W - 10, 1)
      const [at, lines, letters] = script.findLast(([from]) => from <= t) ?? script[0]
      let left = Math.floor((t - at) / LETTER)
      lines.forEach((line, i) => {
        const typed = line.slice(0, Math.max(0, left))
        // A name too long for the line is printed smaller, from its first letter on.
        const fit = Math.max(1, Math.min(letters, Math.floor(lineRoom / textWidth(line))))
        if (typed) print(typed, 12, field + 12 + i * (letters * 7 + 5), { size: fit, color: '#28301c' })
        left -= line.length
      })

      // The screen opens in stripes, the way these battles always start.
      const open = part(0, 260)
      if (open < 1) for (let y = 0; y < H; y += 16) box('#101018', y % 32 ? W * open : 0, y, W * (1 - open), 16)
    },
    [APPEAR + 800, HIT, VERDICT + 700],
  )

  NOTES.forEach((_, i) => later(playPop, 520 + i * 150))
  later(() => playRiser(0.3), THROW)
  later(() => {
    flash(container, { duration: 160 })
    screenShake(container, { duration: 300 })
    playThump()
    playZap()
  }, HIT)
  later(playFanfare, CHEER)
}
