// Final Boss: a swamp adventure game, one hero against 999 tickets, and the best loot there is.
import { flash } from '../primitives'
import { later } from '../runtime'
import { playDunDunDun, playPew, playRiser, playRumble, playSample, playThump, playWhoosh } from '../sound'
import { arcade, art, textWidth } from '../uncommon/space-invaders'

// The clip's 42 pictures, 7 to a row, at their true pixel size and with the swamp cut away.
// The last cell is the empty swamp, which the scenery is made of.
const SHEET = '/images/final-boss.webp'
const VICTORY = '/sounds/8bit-boss-victory.mp3'
const [CELL_W, CELL_H] = [158, 125]

export const duration = 7500
export const assets = [SHEET, VICTORY]
export const stage = '#31201a'

const [CARD_OUT, FLIGHT, JUMP, HURL, SMASH, BURST, LOOT, PRIZE] = [1500, 200, 3400, 3620, 3860, 4600, 5200, 5450]
// When it lands, the tickets it closes, and why.
const HITS = [
  [1850, 187, 'DUPLICATE'],
  [2250, 208, 'NOT A BUG'],
  [2650, 213, "WON'T FIX"],
  [3050, 263, 'WHO ASKED?'],
  [SMASH, 128, 'CTRL+A, CLOSE'],
]
const NOTES = ['#ffe14d', '#ff7ab8', '#6fe3ff', '#9dff8a']

const mirror = (rows) => rows.map((row) => row + [...row].reverse().join(''))
const HERO_COLORS = { k: '#1c1210', h: '#6b3a22', H: '#93592f', r: '#d63a42', R: '#8f2430', s: '#e8ab7c', S: '#b87850', c: '#4a80c8', C: '#2f5590', b: '#d2a94c', B: '#8f6c2c', j: '#2d3350', J: '#465180', o: '#8a5630', y: '#ffe14d' }
// Seen from behind; the arms are separate, so that they can throw.
const BODY = mirror([
  '      kkkkkk', '    kkhhhHhh', '   khhhHHhhh', '  khhhHhhhhh', '  khhhhhhhhh', '  krrrrrrrrr', '  kRrrrrrrrr', ' kskhhhhhhhh', ' kSkhhhhhhhh', '  kkhhhhhhhh', '   khhhhhhhh', '    khhkhhkh',
  '     kkssSSS', '    kkkcccCC', '   kcccckkkk', '   kcckbbbbb', '   kcckbBbbb', '   kcckbbbbb', '   kcckBBBBB', '   kcckbbbyy', '   kcckbbbyy', '   kcckbbbyy', '   kcckbbbbb', '   kCCkBBBBB',
  '    kCCkkkkk', '    kCCCCCCC', '    kjjjjjjj', '    kjJjjjjj', '    kjJjjjkk', '    kjJjjk  ', '    kjJjjk  ', '    kjjjjk  ', '    kjjjjk  ', '    kooook  ', '   koooook  ', '   kkkkkkk  ',
])
const ARM_DOWN = [' kkkk', 'kcccc', 'kcccc', 'kccck', 'kcck ', 'kcck ', 'kCCk ', 'kCCk ', 'kssk ', 'kSsk ', ' kk  ']
const ARM_UP = [' kk  ', 'kssk ', 'kSsk ', 'kcck ', 'kcck ', 'kcck ', 'kccck', 'kcccc', ' kccc', '  kcc', '   kk']
const HEART = [' kk kk ', 'krrkrrk', 'krwrrrk', 'krrrrrk', ' krrrk ', '  krk  ', '   k   ']
const SUN = mirror([
  '        y', '  y     y', '   y kkkk', '    kyyyy', '   kyyyyy', '  kyyyyyy', '  kkkkkkk', 'yykkwkkkk', '  kykkkyy', '  kyyyyyy', '  kyykyyy', '   kyykkk', '    kyyyy', '   y kkkk', '  y     y', '        y',
])

const scatter = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1
const between = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)))

export function run(container, { winner } = {}) {
  const { ctx, box, stamp, print, play } = arcade(container, duration)
  // The clip's pixels are bigger than the arcade's: the monster has to fill the screen.
  const { innerWidth, innerHeight } = window
  const tall = innerHeight > innerWidth
  const unit = Math.max(1, Math.round(tall ? innerWidth / 130 : Math.min(innerHeight / 120, innerWidth / 200)))
  const { canvas } = ctx
  const W = (canvas.width = Math.ceil(innerWidth / unit))
  const H = (canvas.height = Math.ceil(innerHeight / unit))
  canvas.style.width = `${W * unit}px`
  canvas.style.height = `${H * unit}px`
  ctx.imageSmoothingEnabled = false
  const say = (text, x, y, options) => print(text, x, y, { align: 0.5, room: W - 8, shadow: '#1c1210', ...options })

  const sheet = new Image()
  sheet.src = SHEET
  const [body, down, up, heart, sun] = [BODY, ARM_DOWN, ARM_UP, HEART, SUN].map((rows) => art(rows, { ...HERO_COLORS, w: '#fff' }))

  const middle = Math.round(W / 2)
  const boss = { x: tall ? middle : Math.round(W * 0.6), y: tall ? Math.round(H * 0.21) : H - 140 } // y: top of the clip's picture
  const wall = boss.y + 57
  const water = boss.y + 77
  const bank = tall ? H - 66 : H - 26
  const feet = tall ? H - 24 : H - 5
  const mouth = { x: boss.x - 4, y: boss.y + 80 }

  // Everything that stands still is painted once.
  const scenery = document.createElement('canvas')
  scenery.width = W
  scenery.height = H
  const paint = () => {
    const pen = scenery.getContext('2d')
    const dot = (color, x, y, width = 1, height = 1) => {
      pen.fillStyle = color
      pen.fillRect(Math.round(x), Math.round(y), width, height)
    }
    dot(stage, 0, 0, W, H)
    for (let i = 0; i < 60; i++) dot(i % 4 ? '#4b352a' : '#86694a', scatter(i) * W, scatter(i + 70) * wall)
    const moon = { x: W * (tall ? 0.76 : 0.16), y: wall - (tall ? 62 : 17), r: tall ? 17 : 15 }
    for (const [grow, color] of [[7, '#3a2820'], [3, '#483226'], [0, '#c9ad74']])
      for (let y = -moon.r - grow; y <= moon.r + grow; y++) {
        const half = Math.round(Math.sqrt((moon.r + grow) ** 2 - y * y))
        dot(color, moon.x - half, moon.y + y, half * 2, 1)
      }
    for (const [x, y, w, h] of [[-9, -6, 6, 4], [3, -2, 8, 5], [-4, 6, 5, 3], [4, -10, 3, 2]]) dot('#ab8f5c', moon.x + x, moon.y + y, w, h)
    // Dead trees, one branch growing out of the last.
    const branch = (x, y, length, angle, thick, seed) => {
      for (let i = 0; i < length; i++) dot('#211410', x + Math.cos(angle) * i, y + Math.sin(angle) * i, Math.max(1, Math.round(thick)), 1)
      if (length < 5) return
      const [tipX, tipY] = [x + Math.cos(angle) * length, y + Math.sin(angle) * length]
      branch(tipX, tipY, length * 0.68, angle - 0.3 - scatter(seed) * 0.4, thick * 0.6, seed * 2 + 1)
      branch(tipX, tipY, length * 0.62, angle + 0.35 + scatter(seed + 5) * 0.4, thick * 0.6, seed * 2 + 2)
    }
    const size = tall ? 24 : 17
    for (const [x, scale] of tall ? [[0.05, 1.1], [0.95, 0.8]] : [[0.05, 1], [0.27, 0.8], [0.9, 1.1], [0.99, 0.8]]) branch(W * x, wall + 4, size * scale, -Math.PI / 2, 4, x * 90 + 1)

    dot('#65777a', 0, water, W, H)
    // The clip's own wall and shore, turned around at every other tile so that no seam shows.
    const tile = (from, height, at) => {
      for (let i = 0; i * 130 < W; i++) {
        pen.save()
        pen.translate(i % 2 ? (i + 1) * 130 : i * 130, 0)
        if (i % 2) pen.scale(-1, 1)
        pen.drawImage(sheet, 6 * CELL_W + 14, 5 * CELL_H + from, 130, height, 0, at, 130, height)
        pen.restore()
      }
    }
    tile(54, 26, wall - 3)
    tile(114, 11, bank - 1)
    for (let i = 0; i < W; i += 2) dot('#556e6d', i, water, 2, 2 + Math.round(scatter(i) * 2))
    dot('#857b57', 0, bank + 9, W, H)
    for (let i = 0; i < W * 1.6; i++) dot(['#968d6b', '#7e6344', '#746b49'][i % 3], scatter(i) * W, bank + 6 + scatter(i + 900) * (H - bank), 2 + (i % 3), 1)
    for (let i = 0; i < (tall ? 7 : 9); i++) {
      const [x, y] = [scatter(i + 31) * W, water + 12 + scatter(i + 7) * (bank - water - 18)]
      dot('#4f6b34', x, y, 11, 3)
      dot('#6b8a3f', x + 1, y - 1, 8, 2)
      dot('#65777a', x + 5, y - 1, 2, 1)
      if (i % 3 === 0) dot('#e58aa8', x + 2, y - 3, 3, 2)
    }
  }
  if (sheet.complete) paint()
  else sheet.onload = paint

  // Reeds at the front, which sway. They leave the middle free.
  const reeds = Array.from({ length: tall ? 20 : 26 }, (_, i) => {
    const side = scatter(i + 3) * (tall ? 0.2 : 0.11) * W
    return { x: i % 2 ? W - side : side, height: 14 + scatter(i + 50) * (tall ? 40 : 26), seed: i }
  })

  const frameAt = (t) => {
    if (t >= BURST) return Math.min(38, 22 + Math.floor((t - BURST) / 105))
    if (t >= SMASH) return Math.min(21, 10 + Math.floor((t - SMASH) / 66))
    const hits = HITS.filter(([at]) => t >= at).length
    if (!hits) return 0
    return [[1, 2], [3, 4], [5, 6], [8, 9]][hits - 1][t - HITS[hits - 1][0] > 140 ? 1 : 0]
  }
  const white = document.createElement('canvas')
  white.width = CELL_W
  white.height = CELL_H
  const monster = (t) => {
    const frame = frameAt(t)
    const from = [(frame % 7) * CELL_W, Math.floor(frame / 7) * CELL_H, CELL_W, CELL_H]
    const breath = t < SMASH ? Math.round(Math.sin(t / 170)) : 0
    const at = [boss.x - 79, boss.y + breath]
    ctx.drawImage(sheet, ...from, ...at, CELL_W, CELL_H)
    // White for a moment at every hit, and faster and faster just before the end.
    const struck = HITS.some(([when]) => t >= when && t < when + 70) || (t > SMASH + 400 && t < BURST && Math.floor(t / 90) % 3 === 0)
    if (!struck) return
    const pen = white.getContext('2d')
    pen.globalCompositeOperation = 'copy'
    pen.drawImage(sheet, ...from, 0, 0, CELL_W, CELL_H)
    pen.globalCompositeOperation = 'source-in'
    pen.fillStyle = '#fff3d0'
    pen.fillRect(0, 0, CELL_W, CELL_H)
    ctx.globalAlpha = 0.7
    ctx.drawImage(white, ...at)
    ctx.globalAlpha = 1
  }

  const keyboard = (x, y, t, turns = 0) => {
    ctx.save()
    ctx.translate(Math.round(x), Math.round(y))
    ctx.rotate((turns * Math.PI) / 2)
    ctx.globalAlpha = 0.3
    box(`hsl(${t / 3} 100% 65%)`, -18, -8, 36, 16)
    ctx.globalAlpha = 1
    box('#1c1210', -16, -6, 32, 12)
    box('#3b3f55', -15, -5, 30, 10)
    for (let i = 0; i < 27; i++) box(`hsl(${i * 14 - t / 2} 95% 65%)`, -13 + (i % 9) * 3, -4 + Math.floor(i / 9) * 3, 2, 2)
    ctx.restore()
  }

  const start = tall ? middle : Math.round(W * 0.2)
  const heroAt = (t) => {
    const enter = between(t, CARD_OUT - 250, CARD_OUT + 100)
    const home = between(t, BURST + 250, LOOT)
    const jump = Math.sin(Math.PI * between(t, JUMP, SMASH + 60)) * (tall ? 34 : 22)
    const run = (enter > 0 && enter < 1) || (home > 0 && home < 1 && !tall)
    return { x: Math.round(start + (middle - start) * home), y: Math.round(feet + 45 * (1 - enter) - jump - (run && t % 160 < 80 ? 2 : 0)) }
  }
  const hero = (t) => {
    const { x, y } = heroAt(t)
    const top = y - 36
    const throwing = HITS.findIndex(([at]) => t > at - FLIGHT - 130 && t < at - FLIGHT + 60)
    const both = (t > JUMP - 60 && t < HURL + 60) || t >= PRIZE
    if (y <= feet) box('#5e5638', x - 10, feet - 1, 20, 2)
    // The ends of the headband, in the wind.
    for (let i = 0; i < 11; i++) box(i % 4 ? '#d63a42' : '#8f2430', x + 9 + i, top + 6 + Math.sin(t / 90 - i / 2) * (i / 4), 1, 2)
    stamp(body, x - 12, top)
    const leftUp = both || throwing % 2 === 1
    const rightUp = both || (throwing >= 0 && throwing % 2 === 0)
    stamp(leftUp ? up : down, x - 13, top + (leftUp ? 5 : 14))
    ctx.save()
    ctx.translate(x + 13, 0)
    ctx.scale(-1, 1)
    stamp(rightUp ? up : down, 0, top + (rightUp ? 5 : 14))
    ctx.restore()
    if (t > JUMP - 60 && t < HURL) keyboard(x, top - 1, t)
    return top
  }

  const tickets = Array.from({ length: 110 }, (_, i) => ({ vx: (scatter(i) - 0.5) * W * 1.5, vy: -(0.5 + scatter(i + 200)) * H * 0.95, size: 3 + (i % 3), color: NOTES[i % 4] }))

  play(
    (t) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      const shaken = [...HITS.map(([at], i) => [at, i === 4 ? 260 : 110, i === 4 ? 3 : 2]), [CARD_OUT - 1250, 300, 2], [BURST, 700, 5]].find(([at, ms]) => t >= at && t < at + ms)
      stamp(scenery, 0, 0)
      if (shaken) {
        const [at, ms, force] = shaken
        const left = force * (1 - (t - at) / ms)
        ctx.translate(Math.round(Math.sin(t) * left), Math.round(Math.cos(t * 1.3) * left))
        stamp(scenery, 0, 0)
      }
      for (let i = 0; i < 46; i++) {
        const blink = Math.sin(t / 400 + i * 2)
        if (blink > 0) box(i % 3 ? '#7f9296' : '#a9babb', scatter(i + 11) * W, water + 4 + scatter(i + 90) * (bank - water - 8), 2 + blink * 5, 1)
      }
      // Fireflies.
      for (let i = 0; i < 14; i++) if (Math.sin(t / 300 + i * 4) > 0) box('#e8f27a', scatter(i + 5) * W + Math.sin(t / 900 + i) * 8, wall - 40 + scatter(i + 60) * 60 + Math.cos(t / 700 + i) * 5, 1, 1)

      monster(t)

      for (const [i, [at]] of HITS.entries()) {
        const sent = i === 4 ? HURL : at - FLIGHT
        const p = (t - sent) / (at - sent)
        if (p < 0 || p >= 1) continue
        const from = { x: heroAt(sent).x + (i === 4 ? 0 : i % 2 ? -12 : 12), y: heroAt(sent).y - 34 }
        const [x, y] = [from.x + (mouth.x - from.x) * p, from.y + (mouth.y - from.y) * p - Math.sin(Math.PI * p) * 16]
        if (i === 4) keyboard(x, y, t, Math.floor(t / 45))
        else {
          const size = 9 - p * 3
          box('#1c1210', x - size / 2 - 1, y - size / 2 - 1, size + 2, size + 2)
          box(NOTES[i], x - size / 2, y - size / 2, size, size)
          box('#7a5a20', x - size / 2 + 2, y - 1, size - 4, 1)
          box('#7a5a20', x - size / 2 + 2, y + 1, size - 5, 1)
        }
      }
      // Scraps of paper where something has just landed.
      for (const [i, [at]] of HITS.entries()) {
        const age = (t - at) / 420
        if (age < 0 || age > 1) continue
        for (let k = 0; k < 16; k++) box(k % 3 ? NOTES[i % 4] : '#fff', mouth.x + Math.cos(k * 2.4 + i) * age * (8 + k * 2.6), mouth.y + Math.sin(k * 2.4 + i) * age * (6 + k * 1.8) + age * age * 22, 2, 2)
      }
      if (t > BURST)
        for (const { vx, vy, size, color } of tickets) {
          const s = (t - BURST) / 1000 + 0.06
          const [x, y] = [boss.x + vx * s, mouth.y + vy * s + H * 0.62 * s * s]
          if (y > H) continue
          box(color, x, y, size, Math.max(1, Math.abs(Math.cos(t / 110 + vx)) * size))
        }

      for (const { x, height, seed } of reeds) {
        for (let y = 0; y < height; y++) box(seed % 3 ? '#4a5a28' : '#2f3a1e', x + Math.sin(t / 700 + seed) * (y / height) ** 2 * 4, H - y, 1 + (seed % 2), 1)
        if (seed % 3 !== 1) box('#5d3420', x - 1 + Math.sin(t / 700 + seed) * 4, H - height - 5, 3, 8)
      }

      // The prize shines, so its rays go behind the hero.
      const lift = between(t, PRIZE, PRIZE + 250)
      const item = { x: middle, y: feet - (tall ? 50 : 46) }
      if (lift) {
        ctx.globalAlpha = 0.28
        for (let ray = 0; ray < 12; ray++)
          for (let r = 10; r < 46 * lift; r += 2) box('#fff0a0', item.x + Math.cos(ray * 0.5236 + t / 1500) * r - r / 12, item.y + Math.sin(ray * 0.5236 + t / 1500) * r - r / 12, 1 + r / 6, 1 + r / 6)
        ctx.globalAlpha = 1
      }
      hero(t)
      if (lift) stamp(sun, item.x - 9, item.y - 8)

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      const closed = HITS.reduce((sum, [at, amount]) => sum + amount * between(t, at, at + 180), 0)
      if (tall || t < LOOT) say(`SCORE ${String(Math.round(closed) * 10 + (t > BURST ? 90010 : 0)).padStart(6, '0')}`, 4, 4, { align: 0 })
      if (tall || t < LOOT) for (let i = 0; i < 3; i++) stamp(heart, W - 11 - i * 9, 4)
      if (t > CARD_OUT - 150 && t < BURST + 350) {
        const [left, width] = tall ? [5, W - 10] : [Math.round(W * 0.17), Math.round(W * 0.66)]
        const life = 1 - closed / 999
        say('THE BACKLOG', left, 16, { align: 0, color: '#ffb0a0' })
        say(`${Math.round(999 - closed)}${tall ? '' : ' TICKETS'}`, left + width, 16, { align: 1, color: '#ffe14d' })
        box('#1c1210', left - 1, 25, width + 2, 7)
        box('#5a2a24', left, 26, width, 5)
        box('#e0403a', left, 26, width * life, 5)
        box('#ff8a72', left, 26, width * life, 1)
      }
      for (const [i, [at, amount, why]] of HITS.entries()) {
        const age = t - at
        if (age < 0 || age > (i === 4 ? 720 : 350)) continue
        // Above the monster on a phone, above the hero on a wide screen.
        const [x, y] = [tall ? middle : start, (tall ? boss.y + 38 : 48) - Math.min(8, age / 25)]
        say(`-${amount}`, x, y, { size: tall ? 2 : 3, color: '#ffe14d' })
        say(why, x, y + (tall ? 17 : 24))
      }

      // The name card shuts like a pair of eyes.
      const card = between(t, 60, 260) * (1 - between(t, CARD_OUT - 160, CARD_OUT))
      if (card > 0) {
        const [centre, half] = [tall ? H * 0.79 : H - 19, Math.round((tall ? 40 : 19) * card)]
        box('#1c1210', 0, centre - half, W, half * 2)
        box('#e0403a', 0, centre - half, W, 2)
        box('#e0403a', 0, centre + half - 2, W, 2)
        if (card === 1) {
          if (tall) {
            say('FINAL BOSS', middle, centre - 33, { color: '#e0a060' })
            say('THE', middle, centre - 21, { size: 2 })
            say('BACKLOG', middle, centre - 3, { size: 3, color: '#ff5a4a', shadow: '#5a1410' })
          } else say('THE BACKLOG', middle, centre - 15, { size: 3, color: '#ff5a4a', shadow: '#5a1410' })
          if (t > 550) say('999 TICKETS', middle, centre + (tall ? 25 : 9), { color: '#ffe14d' })
        }
      }

      if (t >= LOOT) {
        const open = between(t, LOOT, LOOT + 150)
        const [top, height] = tall ? [H * 0.17, 108] : [8, 45]
        ctx.globalAlpha = 0.72
        box('#1c1210', 0, top + (height * (1 - open)) / 2, W, height * open)
        ctx.globalAlpha = 1
        if (open === 1) {
          const gold = { color: '#ffe14d', shadow: '#7a4a10' }
          if (tall) {
            say('BACKLOG', middle, top + 8, { size: 2, ...gold })
            say('DEFEATED', middle, top + 26, { size: 2, ...gold })
          } else say('BACKLOG DEFEATED', middle, top + 4, { size: 2, ...gold })
          if (t >= PRIZE) {
            const name = winner ?? 'YOU'
            const space = tall && textWidth(name) * 2 > W - 8 ? name.indexOf(' ') : -1
            // A phone gives the first and the last name a line each.
            if (space > 0) {
              say(name.slice(0, space), middle, top + 47, { size: 2 })
              say(name.slice(space + 1), middle, top + 64, { size: 2 })
            } else say(name, middle, top + (tall ? 54 : 22), { size: 2 })
            say(tall ? 'GAINED:' : 'GAINED: 1 FREE AFTERNOON', middle, top + (tall ? 84 : 37), { color: '#9dff8a' })
            if (tall) say('1 FREE AFTERNOON', middle, top + 95, { color: '#9dff8a' })
          }
        }
      }
    },
    [0, 600, HITS[1][0] + 60, PRIZE + 300],
  )

  later(() => {
    playDunDunDun()
    playRumble(0.8)
  }, 100)
  for (const [at] of HITS.slice(0, 4)) {
    later(playPew, at - FLIGHT)
    later(playThump, at)
  }
  later(() => playWhoosh(0.3), HURL)
  later(() => {
    playThump()
    playRiser((BURST - SMASH) / 1000)
  }, SMASH)
  later(() => {
    flash(container, { color: '#fff3d0', duration: 200 })
    playRumble(1.2)
    playSample(VICTORY, { maxDuration: duration - BURST })
  }, BURST)
}
