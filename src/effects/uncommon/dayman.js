// Dayman: a storybook night tears down the middle, and the sun comes up behind the show.
import { later } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playSample, playSpotlightSwell } from '../sound'

const CLIP = '/images/dayman.webp'
const SONG = '/sounds/daymanvsnightman.mp3'

export const duration = 3800
export const assets = [CLIP, SONG]
export const stage = '#f9a13c'

// The singing starts 0.2s into the sound file.
const [SPLIT, TITLE] = [1050, 1750]

// The clip is 320x240 with a website's name in the bottom corner, which the frame hides.
const SHOWN = 0.875

const star = (x, y, r) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0-1 .25-.25 1 0 .25 .25 0 1-.25 .25-1 0-.25-.25Z"/>`

// Spread evenly over the sky above the words, and the same every time.
const stars = (width, height) =>
  Array.from({ length: 46 }, (_, i) => star(((i * 0.7549) % 1) * (width + 800) - 400, ((i * 0.5698) % 1) * height - 80, 6 + ((i * 7) % 5) * 4)).join('')

// Rolling paper hills, from one side of any screen to the other.
const hills = (y, step, rise, color) => {
  let path = `M-1600 ${y}`
  for (let x = -1600; x < 3200; x += step) path += `q${step / 2} ${-rise} ${step} 0`
  return `<path d="${path}V3200H-1600Z" fill="${color}"/>`
}

export function run(container, { winner } = {}) {
  const name = `${(winner || 'Our winner').toUpperCase()},`
  const tall = window.innerHeight > window.innerWidth
  const at = tall
    ? { W: 860, H: 1500, clip: [50, 300, 760], sun: 520, name: 1130, title: 1270, ground: 1000, told: 660 }
    : { W: 1600, H: 900, clip: [420, 62, 760], sun: 480, name: 738, title: 852, ground: 640, told: 440 }
  const { W, H } = at
  const [x, y, w] = at.clip
  const h = w * 0.75
  const seen = h * SHOWN
  const [mx, my] = [W / 2, y + seen / 2]
  const rays = Array.from({ length: 20 }, (_, i) => `<path transform="rotate(${i * 18})" d="M-75 -400 0 -1900 75 -400Z" fill="${i % 2 ? '#ffd75a' : '#ffe99a'}"/>`).join('')
  // One picture of the night, shown twice: each half keeps its own side of the tear. They
  // overlap a little, so no line shows before it tears.
  const tear = [-1700, -100, 80, 230, 400, 560, 720, 900, 1080, 1260, 1440, 3300].map((ty, i) => `${mx + (i % 2 ? 46 : -46)} ${ty}`)
  const half = (side) =>
    `<g class="daym-half${side}"><g clip-path="url(#daym-side${side})"><use href="#daym-night"/></g><path d="M${tear.join('L')}" fill="none" stroke="#fff6df" stroke-width="16" stroke-linejoin="round" class="daym-tear"/></g>`

  const title = tall ? ['CHAMPION', 'OF THE SUN!'] : ['CHAMPION OF THE SUN!']
  const told = tall ? ['Once upon a stand-up,', 'all was dark…'] : ['Once upon a stand-up, all was dark…']
  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `<defs>
        <linearGradient id="daym-gold" x2="1" y2="1"><stop stop-color="#fff0a8"/><stop offset=".45" stop-color="#e0982a"/><stop offset=".7" stop-color="#ffd964"/><stop offset="1" stop-color="#a5620f"/></linearGradient>
        <radialGradient id="daym-disc"><stop offset=".5" stop-color="#fff7c4"/><stop offset="1" stop-color="#ffc92e"/></radialGradient>
        <clipPath id="daym-crop"><rect x="${x}" y="${y}" width="${w}" height="${seen}" rx="14"/></clipPath>
        <clipPath id="daym-side0"><path d="M${tear.join('L')}H-2400V-1700Z"/></clipPath><clipPath id="daym-side1"><path transform="translate(-4)" d="M${tear.join('L')}H4000V-1700Z"/></clipPath>
        <g id="daym-night"><path d="M-2400 -1700H4000V3300H-2400Z" fill="#141b4d"/><g fill="#ffe9a8">${stars(W, at.told - 60)}</g>
          <circle cx="${W * 0.8}" cy="${H * 0.18}" r="100" fill="#fff1c2"/><circle cx="${W * 0.8 - 42}" cy="${H * 0.18 - 22}" r="88" fill="#141b4d"/>
          ${hills(H * 0.8, 620, 190, '#0e1338')}${hills(H * 0.9, 430, 130, '#090c26')}</g></defs>
      <g class="daym-sun"><g transform="translate(${mx} ${my})"><g class="daym-rays">${rays}</g><circle r="${at.sun}" fill="url(#daym-disc)" stroke="#ff9f1c" stroke-width="14"/></g></g>
      ${hills(at.ground, 700, 150, '#7fb544')}${hills(at.ground + 60, 520, 120, '#2f7d3f')}
      <g class="daym-clip" style="transform-box:fill-box;transform-origin:center"><rect x="${x - 34}" y="${y - 34}" width="${w + 68}" height="${seen + 68}" rx="34" fill="url(#daym-gold)" stroke="#7a430a" stroke-width="6"/><rect x="${x - 10}" y="${y - 10}" width="${w + 20}" height="${seen + 20}" rx="18" fill="#7a430a"/>
        <g clip-path="url(#daym-crop)"><image href="${CLIP}" x="${x}" y="${y}" width="${w}" height="${h}"/></g></g>
      <g text-anchor="middle" stroke="#5a2503" stroke-width="20" stroke-linejoin="round">
        <text class="daym-name" x="${mx}" y="${at.name}" font-size="${fitSize(name, 96, W * 0.92)}" style="paint-order:stroke"></text>
        <g class="daym-title" font-size="116">${title.map((line, i) => `<text x="${mx}" y="${at.title + i * 125}" style="fill:#ffdc4a;paint-order:stroke">${line}</text>`).join('')}</g></g>
      ${half(0)}${half(1)}
      <g class="daym-told" text-anchor="middle" font-size="${tall ? 66 : 74}">${told.map((line, i) => `<text x="${mx}" y="${at.told + i * 90}" style="fill:#fff1c2;font-family:Georgia,serif;font-style:italic;font-weight:700">${line}</text>`).join('')}</g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.daym-name', name)

  move('.daym-told', [{ opacity: 0 }, { opacity: 1 }], { ms: 220, at: 60 })
  move('.daym-told', [{ opacity: 1 }, { opacity: 0 }], { ms: 150, at: SPLIT - 150, fill: 'forwards' })
  move('.daym-tear', [{ opacity: 0 }, { opacity: 1 }], { ms: 60, at: SPLIT - 130 })
  // Far enough to leave a very wide screen as well.
  for (const side of [0, 1])
    move(`.daym-half${side}`, [{ transform: 'none' }, { transform: `translateX(${(side ? 1 : -1) * W * 1.3}px) rotate(${side ? 5 : -5}deg)` }], { ms: 800, at: SPLIT, easing: 'cubic-bezier(.5,0,.4,1)' })
  move('.daym-sun', [{ transform: `translateY(${H * 0.75}px)` }, { transform: 'none' }], { ms: 850, at: SPLIT, easing: 'cubic-bezier(.2,.9,.4,1)' })
  move('.daym-rays', [{ transform: 'none' }, { transform: 'rotate(40deg)' }], { ms: duration, easing: 'linear' })
  move('.daym-clip', [{ transform: 'scale(.8)' }, { transform: 'none' }], { ms: 500, at: SPLIT, easing: 'cubic-bezier(.2,1.5,.5,1)' })
  move('.daym-name', [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { ms: 220, at: TITLE })
  move('.daym-title', [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { ms: 220, at: TITLE + 180 })

  later(playSpotlightSwell, SPLIT - 250)
  later(() => playSample(SONG), SPLIT + 150)
}
