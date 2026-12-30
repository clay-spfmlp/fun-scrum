// Doge: he made it to the moon, and he has some thoughts about the stand-up.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playPop, playSample } from '../sound'

const DOG = '/images/doge.webp'
const SONG = '/sounds/sans-in-doge-mode.mp3'

export const duration = 3400
export const assets = [DOG, SONG]
export const stage = '#2a2258'

// Barks in the song. The last one is the high note that starts its second line.
const BARKS = [250, 475, 825, 1075, 1300, 2100]
const COLORS = ['#ff6ad5', '#6dff7c', '#ffe14d', '#4fe3ff', '#ff9a4d', '#ffffff']
const THOUGHTS = [
  ['such stand-up', 'such sprint', 'such velocity'],
  ['much update', 'much ticket', 'much scope'],
  ['very agile', 'very async', 'very unblocked'],
  ['many tabs', 'many standing', 'many todo'],
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // The things on a wide screen are laid out 1600 across, and this puts them in the middle.
  const side = wide ? (W - 1600) / 2 : 0
  // A long name would be tiny, so it goes by its first word.
  const name = winner || 'you'
  const words = ['wow', ...THOUGHTS.map(pick), `so ${name.length > 16 ? name.split(' ')[0] : name}`]
  const tall = wide ? H * 0.9 : H * 0.56
  const [dogX, feet] = [W / 2, wide ? H * 0.97 : H * 0.82]
  const ground = wide ? H * 0.78 : H * 0.7
  // [middle x, y, size, slant, room]
  const spots = wide
    ? [[270, 190, 120, -12, 420], [1290, 160, 96, 9, 540], [290, 400, 96, 7, 500], [1320, 400, 96, -8, 500], [270, 610, 92, -6, 480], [1290, 640, 130, 6, 580]]
    : [[190, 150, 120, -12, 330], [590, 190, 72, 8, 480], [250, 320, 72, 6, 440], [620, 390, 72, -7, 430], [240, H * 0.87, 72, -5, 420], [430, H * 0.95, 120, 3, 780]]
  const stars = Array.from({ length: 70 }, () => `<circle cx="${Math.random() * W}" cy="${Math.random() * ground}" r="${1 + Math.random() * 3}" opacity="${0.4 + Math.random() * 0.6}"/>`).join('')
  const crater = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.26}" fill="#7d74ad"/><ellipse cx="${x}" cy="${y + r * 0.06}" rx="${r * 0.9}" ry="${r * 0.19}" fill="#5f5691"/>`
  const [earthX, earthY, earthR] = wide ? [side + 560, 120, 78] : [130, H * 0.36, 85]

  const { root, move, write } = scene(container, {
    duration,
    background: 'linear-gradient(#191442, #4a3a94 60%, #8a5fb8)',
    svg: `
      <defs><linearGradient id="dogex-moon" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d8d2f2"/><stop offset=".3" stop-color="#8f85bf"/><stop offset=".75" stop-color="#3f3670"/></linearGradient>
        <radialGradient id="dogex-glow"><stop offset="0" stop-color="#ffd9f4" stop-opacity=".75"/><stop offset="1" stop-color="#ffd9f4" stop-opacity="0"/></radialGradient>
        <clipPath id="dogex-earth"><circle r="100"/></clipPath></defs>
      <g fill="#fff">${stars}</g>
      <g transform="translate(${earthX} ${earthY}) rotate(-18) scale(${earthR / 100})"><g clip-path="url(#dogex-earth)"><circle r="100" fill="#3a9be8"/>
        <path d="M-90-50C-60-90-20-80-10-55S-40-20-30 5-60 40-70 10-100-20-90-50ZM15-20C40-45 90-40 95-5S70 60 45 70 30 30 12 20 0-5 15-20ZM-30 60C-10 50 10 70 0 90H-50Z" fill="#5fc86a"/>
        <path d="M-80-15H-20M10-60H70M-40 40H30" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".8"/><circle cx="35" cy="25" r="125" fill="none" stroke="#0c1c50" stroke-width="60" opacity=".35"/></g></g>
      <circle cx="${dogX}" cy="${feet - tall * 0.55}" r="${tall * 0.62}" fill="url(#dogex-glow)"/>
      <path d="M-200 ${H + 100}V${ground + 60}Q${W / 2} ${ground - 60} ${W + 200} ${ground + 60}V${H + 100}Z" fill="url(#dogex-moon)"/>
      ${crater(W * 0.13, ground + 75, 110)}${crater(W * 0.86, ground + 95, 140)}${crater(W * 0.68, ground + 40, 50)}
      <ellipse cx="${dogX}" cy="${feet - 8}" rx="${tall * 0.3}" ry="${tall * 0.035}" fill="#2a2258" opacity=".55"/>
      <g class="dogex-dog" style="transform-origin:${dogX}px ${feet}px"><image href="${DOG}" x="${dogX - tall * 0.29}" y="${feet - tall}" width="${tall * 0.58}" height="${tall}"/></g>
      <g text-anchor="middle" style="font-family:'Comic Sans MS','Comic Sans','Chalkboard SE','Comic Neue',cursive;filter:drop-shadow(3px 4px 0 #1a123fcc)">
        ${spots.map(([x, y, size, slant, room], i) => `<g transform="translate(${side + x} ${y}) rotate(${slant})"><g class="dogex-word${i}"><text font-size="${fitSize(words[i], size, room * 1.15)}" style="fill:${COLORS[i]};font-weight:400"></text></g></g>`).join('')}
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)

  move('.dogex-dog', [{ transform: `translateY(${tall}px)` }, { transform: 'translateY(-20px)', offset: 0.75 }, { transform: 'none' }], { ms: 260 })
  words.forEach((word, i) => {
    write(`.dogex-word${i} text`, word)
    move(`.dogex-word${i}`, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.25)', offset: 0.6 }, { opacity: 1, transform: 'none' }], { ms: 200, at: BARKS[i] - 60 })
    later(playPop, BARKS[i])
  })
  playSample(SONG, { maxDuration: duration })
}
