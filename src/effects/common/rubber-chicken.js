// Rubber Chicken: a sacred object in a grand museum. Whoever holds it may speak.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playSqueak } from '../sound'

export const duration = 2800
export const assets = ['/images/rubber-chicken.webp']
export const stage = '#4a1420'

// One playSqueak() is two squeaks, 420 ms apart.
const SQUEAKS = [450, 1500]
const PLAQUES = ['PLEASE DO NOT LICK', 'OLDER THAN THE CODEBASE', 'ALL OTHERS: BAWK QUIETLY', 'SQUEEZE ONCE FOR “NEXT”']

// A name too long for one line goes on two, broken where they come out most even.
function twoLines(name, fits) {
  const words = name.split(' ')
  if (name.length <= fits || words.length < 2) return [name]
  const breaks = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
  return breaks.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0]
}

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const floor = H * 0.88
  const top = H * (wide ? 0.76 : 0.78)
  // The picture is 367 by 900.
  const tall = wide ? 640 : 790
  const broad = (tall * 367) / 900
  const lines = twoLines((winner || 'You').toUpperCase(), wide ? 7 : 12)
  const room = wide ? 420 : 660
  const px = Math.min(...lines.map((text) => fitSize(text, wide ? 110 : 120, room)))
  const frame = (cls, x, y, w, h, inside) => `<g class="${cls}" style="transform-box:fill-box;transform-origin:center"><rect x="${x - w / 2 + 10}" y="${y - h / 2 + 16}" width="${w}" height="${h}" fill="#000" opacity=".35"/><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="8" fill="url(#rch-gold)"/><rect x="${x - w / 2 + 14}" y="${y - h / 2 + 14}" width="${w - 28}" height="${h - 28}" fill="none" stroke="#8a5a10" stroke-width="5"/><rect x="${x - w / 2 + 28}" y="${y - h / 2 + 28}" width="${w - 56}" height="${h - 56}" fill="#fff8e6"/>${inside}</g>`
  const words = (x, y, size, rows, cls = '') => rows.map((text, i) => `<text class="${cls}${cls && i}" x="${x}" y="${y + (i - (rows.length - 1) / 2) * size * 1.12 + size * 0.36}" text-anchor="middle" font-size="${size}" style="fill:${cls ? '#b3122d' : '#3a1a10'}">${cls ? '' : text}</text>`).join('')
  const [ruleX, ruleY, nameX, nameY] = wide ? [-490, H * 0.36, 490, H * 0.36] : [0, H * 0.095, 0, H * 0.235]
  const plaque = PLAQUES[Math.floor(Math.random() * PLAQUES.length)]
  const post = (x) => `<path d="M${x - 50} ${floor + 60}h100l-14-18h-72Z" fill="#b98018"/><rect x="${x - 10}" y="${floor - 150}" width="20" height="196" fill="url(#rch-gold)"/><circle cx="${x}" cy="${floor - 162}" r="24" fill="#ffd866"/>`
  const posts = wide ? [-700, -330, 330, 700] : [-390, 390]
  const rope = (a, b) => `<path d="M${a} ${floor - 130}Q${(a + b) / 2} ${floor + 10} ${b} ${floor - 130}" fill="none" stroke="#c81e3c" stroke-width="24"/><path d="M${a} ${floor - 135}Q${(a + b) / 2} ${floor + 3} ${b} ${floor - 135}" fill="none" stroke="#ff7088" stroke-width="5"/>`

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs><linearGradient id="rch-gold" x2="1" y2="1"><stop stop-color="#ffe795"/><stop offset=".5" stop-color="#d79a22"/><stop offset="1" stop-color="#ffdf7a"/></linearGradient>
        <linearGradient id="rch-stone"><stop stop-color="#fff"/><stop offset=".6" stop-color="#e2dcd6"/><stop offset="1" stop-color="#a99f9a"/></linearGradient>
        <radialGradient id="rch-dark" cy=".45" r=".72"><stop offset=".3" stop-color="#1a0208" stop-opacity="0"/><stop offset="1" stop-color="#1a0208" stop-opacity=".75"/></radialGradient>
        <linearGradient id="rch-light" x2="0" y2="1"><stop stop-color="#fff3bf" stop-opacity=".75"/><stop offset="1" stop-color="#fff3bf" stop-opacity=".12"/></linearGradient></defs>
      <rect x="${-W}" y="-60" width="${W * 2}" height="${H + 120}" fill="#8e2438"/>
      ${every(Math.ceil(W / 100) + 1, (i) => `<rect x="${-W / 2 + i * 100}" width="50" height="${H}" fill="#9c2c42"/>`)}
      <rect x="${-W / 2}" y="${floor - 190}" width="${W}" height="190" fill="#5e1424"/><rect x="${-W / 2}" y="${floor - 200}" width="${W}" height="16" fill="url(#rch-gold)"/>
      <rect x="${-W / 2}" y="${floor}" width="${W}" height="${H}" fill="#d8c3a5"/>${every(12, (i) => `<path d="M${(i - 5.5) * 130} ${floor}L${(i - 5.5) * 300} ${H + 40}" stroke="#b79d7c" stroke-width="5"/>`)}
      <rect x="${-W}" y="-60" width="${W * 2}" height="${H + 120}" fill="url(#rch-dark)"/>
      <path d="M-70-10H70L${wide ? 300 : 360} ${floor + 30}H${wide ? -300 : -360}Z" fill="url(#rch-light)"/>
      <ellipse cy="${floor + 34}" rx="250" ry="26" fill="#000" opacity=".35"/>
      <path d="M-150 ${top + 40}H150V${floor + 10}H-150Z" fill="url(#rch-stone)"/><rect x="-205" y="${top}" width="410" height="44" rx="8" fill="url(#rch-stone)"/><rect x="-190" y="${floor + 4}" width="380" height="36" rx="6" fill="url(#rch-stone)"/>
      <ellipse cy="${top + 4}" rx="190" ry="20" fill="#7a1230"/>
      ${posts.map((x, i) => (i % 2 ? rope(posts[i - 1], x) : '')).join('')}${posts.map(post).join('')}
      <rect x="-165" y="${top + 48}" width="330" height="${wide ? 52 : 64}" rx="8" fill="url(#rch-gold)"/><text y="${top + (wide ? 82 : 88)}" text-anchor="middle" font-size="${fitSize(plaque, 28, 310)}" style="fill:#3a1a10">${plaque}</text>
      ${frame('rch-rule', ruleX, ruleY, wide ? 520 : 800, wide ? 380 : 220, words(ruleX, ruleY, wide ? 51 : 58, wide ? ['THE HOLDER OF', 'THE CHICKEN', 'MAY SPEAK:'] : ['THE HOLDER OF THE', 'CHICKEN MAY SPEAK:']))}
      ${frame('rch-who', nameX, nameY, wide ? 520 : 800, wide ? 380 : 250, words(nameX, nameY, px, lines, 'rch-n'))}
      <g class="rch-bird" style="transform-box:fill-box;transform-origin:50% 100%"><image href="/images/rubber-chicken.webp" x="${-broad * 0.52}" y="${top + 14 - tall}" width="${broad}" height="${tall}"/></g>
      <g class="rch-noise" stroke="#ffe14d" stroke-width="14" stroke-linecap="round">${every(3, (i) => `<path d="M${broad * 0.1 + 60 + (i === 1 ? 14 : 0)} ${top - tall * 0.78 + (i - 1) * 34}l${i === 1 ? 70 : 56} ${(i - 1) * 34}"/>`)}</g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} 0 ${W} ${H}`)
  lines.forEach((text, i) => write(`.rch-n${i}`, text))

  SQUEAKS.flatMap((at) => [at, at + 420]).forEach((at) => {
    // Squeezed while the pitch goes up, and let go on the wheeze.
    move('.rch-bird', [{ transform: 'none' }, { transform: 'scale(1.3,.74)', offset: 0.32 }, { transform: 'scale(.86,1.09) rotate(3deg)', offset: 0.65 }, { transform: 'none' }], { ms: 390, at, fill: 'none' })
    move('.rch-noise', [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], { ms: 390, at, fill: at === SQUEAKS[0] ? 'both' : 'none' })
  })
  move('.rch-who', [{ opacity: 0, transform: 'scale(.4) rotate(-8deg)' }, { opacity: 1, transform: 'scale(1.08) rotate(2deg)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 320, at: SQUEAKS[0] + 420 })
  SQUEAKS.forEach((at) => later(playSqueak, at))
}
