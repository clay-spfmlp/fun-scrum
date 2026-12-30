// Bully Maguire struts past a street of stand-up jokes, then the music hits and he's on stage.
import { flash } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playSample } from '../sound'

const DANCER = '/images/spiderdance.webp'
const MUSIC = '/sounds/bully-maguire-theme.mp3'

export const duration = 6700
export const assets = [DANCER, MUSIC]
export const stage = '#1b0b3a'

// Measured from the clip: a beat every 609 ms, with the heavy ones at 910, 3350 and 5790.
const BEAT = 609
const CUT = 3350
const LAST_HIT = 5790 - CUT

const PITCH = 600
const CLUB = 4
// He starts in front of the Space Bar (0) and stops at the club (4). The others are only seen on wide screens.
const SHOPS = {
  '-2': ['404', 'shop not found', '#ff5e7e', '#7a2b52'],
  '-1': ['CACHE LOANS', 'clears eventually', '#7dff9b', '#2c5e5a'],
  0: ['SPACE BAR', 'no tabs', '#4de3ff', '#3b3f8f'],
  1: ['D.R.Y. CLEANERS', 'D.R.Y. CLEANERS', '#ff7ad9', '#6b2f77'],
  2: ['HOTEL PROD', 'no rollbacks', '#ffd34d', '#8a3b3b'],
  3: ['DEPLOY DELI', 'closed Fridays', '#7dff9b', '#2f5f78'],
  4: ['THE STAND-UP', 'jazz · 1 update minimum', '#ff9f43', '#5b1f6e'],
  5: ['PEST CONTROL', 'bugs moved to backlog', '#4de3ff', '#6d3a4a'],
  6: ['CACHE LOANS', 'clears eventually', '#ff7ad9', '#2c5e5a'],
  7: ['404', 'shop not found', '#ffd34d', '#7a2b52'],
}

// Looks random, but is the same every time.
const scatter = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1
const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')

// A glow made of strokes, because blurring a street this wide would drop frames.
const neon = (x, y, size, color, text) =>
  [
    [size * 0.34, 0.18],
    [size * 0.18, 0.4],
    [size * 0.07, 1],
  ]
    .map(
      ([width, opacity]) =>
        `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" style="fill:#fff;stroke:${color};stroke-width:${width};stroke-opacity:${opacity};stroke-linejoin:round;paint-order:stroke">${text}</text>`,
    )
    .join('')

const skyline = (seed, base, color, light) =>
  times(26, (i) => {
    const x = -700 + i * 135
    const top = base - scatter(i + seed) * 330
    const windows = times(28, (w) =>
      scatter(i * 31 + w + seed) > 0.55
        ? `<rect x="${x + 16 + (w % 4) * 28}" y="${top + 24 + Math.floor(w / 4) * 38}" width="13" height="19" fill="${light}"/>`
        : '',
    )
    return `<rect x="${x}" y="${top}" width="${112 + scatter(i * 3 + seed) * 40}" height="900" fill="${color}"/>${windows}`
  })

// What stands in each lit window.
const GOODS = {
  'SPACE BAR': times(9, (i) => `<path d="M${-160 + i * 36} 520v-52l6-10v-26h10v26l6 10v52z" fill="${['#1f8a70', '#b5423c', '#3b5bb5'][i % 3]}"/>`) + '<rect x="-180" y="520" width="360" height="10" fill="#6b3d1e"/>',
  'D.R.Y. CLEANERS':
    '<rect x="-190" y="412" width="380" height="6" fill="#59405f"/>' +
    times(5, (i) => `<path d="M${-150 + i * 75} 418v14l-32 22 12 26 9-6v96h42v-96l9 6 12-26-32-22z" fill="${['#fff', '#7fc4ff', '#fff', '#ff9fc4', '#fff'][i]}" stroke="#59405f" stroke-width="3"/>`),
  'HOTEL PROD': `<rect x="-70" y="420" width="140" height="295" rx="6" fill="#7a2f2a" stroke="#20102e" stroke-width="6"/><circle cx="48" cy="575" r="8" fill="#ffd34d"/>${[-137, 137].map((x) => `<path d="M${x - 34} 480l12-46h44l12 46z" fill="#c4473a"/><path d="M${x} 480v110M${x - 26} 590h52" stroke="#5d3a1a" stroke-width="7"/>`).join('')}`,
  'CACHE LOANS': times(7, (i) => times(2 + ((i * 3) % 5), (n) => `<rect x="${-185 + i * 54}" y="${690 - n * 22}" width="46" height="18" rx="6" fill="#e0891a" stroke="#7a4a10" stroke-width="3"/>`)),
  'PEST CONTROL': `<path d="M-78 500l-50-36M-84 550h-62M-78 600l-50 36M78 500l50-36M84 550h62M78 600l50 36M-24 450l-26-42M24 450l26-42" stroke="#33203f" stroke-width="12" stroke-linecap="round"/><ellipse cy="550" rx="80" ry="98" fill="#c4473a" stroke="#33203f" stroke-width="10"/><path d="M0 460v186" stroke="#33203f" stroke-width="8"/><circle cy="456" r="38" fill="#33203f"/><circle cx="-36" cy="535" r="14" fill="#33203f"/><circle cx="38" cy="575" r="14" fill="#33203f"/>`,
  'DEPLOY DELI': times(6, (i) => `<path d="M${-150 + i * 60} 400v26" stroke="#5d3a1a" stroke-width="4"/><rect x="${-163 + i * 60}" y="426" width="26" height="${70 + (i % 3) * 22}" rx="13" fill="${i % 2 ? '#c4473a' : '#a8562a'}"/>`),
}

const shopfront = ([title, sub, color, wall], index) => {
  const club = index === CLUB
  const door = club
    ? `<path d="M-150 745V480a150 150 0 0 1 300 0V745z" fill="#fff0b8" stroke="${color}" stroke-width="12"/>
       <path d="M-150 745V480a150 150 0 0 1 60-120V745zM150 745V480a150 150 0 0 0-60-120V745z" fill="#c22a4a"/>`
    : `<rect x="-205" y="385" width="410" height="330" fill="url(#mg-lit)" stroke="#20102e" stroke-width="12"/>
       ${GOODS[title] ?? ''}
       <path d="M-222 345H222l18 52H-240z" fill="${color}"/>
       ${times(6, (i) => `<path d="M${-222 + i * 74} 345h37l${-3 + i} 52h-40z" fill="#fff" opacity=".75"/>`)}`
  return `<g transform="translate(${800 + index * PITCH} 0)">
    <path d="M-150 236V200M150 236V200" stroke="#20102e" stroke-width="12"/>
    <rect x="-240" y="236" width="480" height="520" fill="${wall}"/>
    <rect x="-250" y="232" width="500" height="14" fill="#20102e"/>
    ${times(9, (r) => `<path d="M-240 ${268 + r * 58}h480" stroke="#000" stroke-opacity=".13" stroke-width="4"/>`)}
    ${times(4, (w) => `<rect x="${-196 + w * 112}" y="264" width="56" height="56" fill="${scatter(index * 9 + w + 40) > 0.4 ? '#ffd98a' : '#271a3d'}" stroke="#20102e" stroke-width="5"/>`)}
    ${door}
    <rect x="-216" y="34" width="432" height="184" rx="24" fill="#150a26" stroke="${color}" stroke-opacity=".35" stroke-width="18"/>
    <rect x="-216" y="34" width="432" height="184" rx="24" fill="none" stroke="${color}" stroke-width="6"/>
    ${neon(0, 124, fitSize(title, 72, 400), color, title)}
    ${neon(0, 186, fitSize(sub, 38, 400), '#ff5fa8', sub)}
    <rect x="-300" y="745" width="600" height="40" fill="#5d5470"/>
    <path d="M-300 745h600M0 745v40" stroke="#8d82a6" stroke-width="4"/>
    <ellipse cy="790" rx="225" ry="108" fill="${color}" opacity=".55" mask="url(#mg-wet)"/>
    <ellipse cy="790" rx="140" ry="80" fill="#fff0b8" opacity=".6" mask="url(#mg-wet)"/>
  </g>`
}

const STREET = `<defs>
    <linearGradient id="mg-lit" x2="0" y2="1"><stop stop-color="#fff3c4"/><stop offset="1" stop-color="#ffb84d"/></linearGradient>
    <linearGradient id="mg-fade" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>
    <mask id="mg-wet" maskUnits="userSpaceOnUse" x="-240" y="785" width="480" height="115">
      <rect x="-240" y="785" width="480" height="115" fill="url(#mg-fade)"/>
      ${times(6, (i) => `<rect x="${-240 + scatter(i) * 200}" y="${800 + i * 17}" width="300" height="4" fill="#000"/>`)}
    </mask>
  </defs>
  <rect x="-1400" y="780" width="7000" height="140" fill="#1c1433"/>
  ${Object.entries(SHOPS)
    .map(([index, shop]) => shopfront(shop, Number(index)))
    .join('')}`

const SPOTLIGHT = `<defs>
    <linearGradient id="mg-cone" x2="0" y2="1"><stop stop-color="#fff6d0" stop-opacity=".1"/><stop offset="1" stop-color="#ffe9a0" stop-opacity=".6"/></linearGradient>
    <radialGradient id="mg-halo"><stop stop-color="#fff3c0" stop-opacity=".95"/><stop offset=".55" stop-color="#ffd070" stop-opacity=".6"/><stop offset="1" stop-color="#ffb050" stop-opacity="0"/></radialGradient>
  </defs>
  <path d="M770 -20h60L1098 850a300 42 0 0 1-596 0z" fill="url(#mg-cone)"/>
  <ellipse cx="800" cy="560" rx="330" ry="400" fill="url(#mg-halo)"/>
  <ellipse cx="800" cy="850" rx="300" ry="42" fill="#fff0b8" opacity=".75"/>`

const RAYS = times(12, (i) => `<path d="M800 520L640 -1100H960z" fill="#fff" opacity=".17" transform="rotate(${i * 30} 800 520)"/>`)

// Hangs from the edge of the screen, wherever that is.
const curtain = (edge, side, narrow) =>
  times(5, (i) => {
    const fold = narrow ? 13 : 34
    const x = edge + side * i * fold
    return `<path d="M${x} -20h${side * fold}q${side * 14} 460 0 940h${-side * fold}z" fill="${i % 2 ? '#8f1230' : '#c21f45'}"/>`
  })

// Two lines for a long name on a phone, cut at the space nearest the middle.
function nameLines(name, narrow) {
  const spaces = [...name.matchAll(/ /g)].map((m) => m.index)
  if (!narrow || name.length < 13 || !spaces.length) return [name]
  const middle = name.length / 2
  const cut = spaces.reduce((a, b) => (Math.abs(b - middle) < Math.abs(a - middle) ? b : a))
  return [name.slice(0, cut), name.slice(cut + 1)]
}

export function run(container, { winner } = {}) {
  // Everything is sized by the height of the screen, so a phone sees the middle of the same picture.
  const unit = window.innerHeight / 900
  const seen = window.innerWidth / unit
  const narrow = seen < 1000

  const addLayer = (root, svg, className = '') => {
    root.insertAdjacentHTML('beforeend', `<svg class="${className}" viewBox="0 0 1600 900">${svg}</svg>`)
    const el = root.lastElementChild
    el.style.cssText = `inset:auto;bottom:0;left:calc(50% - ${800 * unit}px);width:${1600 * unit}px;height:${900 * unit}px;will-change:transform`
  }
  // The clip stops at his shins, so his feet always stay below the edge of the screen.
  const addDancer = (root, { className, x = 0, lift = 0, height, turn = 0, mirror = false, glow }) => {
    const holder = document.createElement('div')
    const width = (height * 160) / 280
    holder.className = className
    holder.style.cssText = `position:absolute;bottom:${(lift - 24) * unit}px;left:calc(50% + ${(x - width / 2) * unit}px);width:${width * unit}px;height:${height * unit}px;transform-origin:50% 100%;filter:drop-shadow(0 0 ${5 * unit}px ${glow})`
    const img = document.createElement('img')
    img.src = DANCER
    img.alt = ''
    // The clip has a stray line of pixels along its top edge, which would glow.
    img.style.cssText = `width:100%;height:100%;transform-origin:50% 100%;transform:rotate(${turn}deg) scaleX(${mirror ? -1 : 1});clip-path:inset(1% 0 0)`
    holder.appendChild(img)
    root.appendChild(holder)
  }

  playSample(MUSIC, { maxDuration: duration })

  // Outlasts the cut, so the stage appears over it and not over an empty screen.
  const street = scene(container, { duration: CUT + 500, background: 'linear-gradient(#1b0b3a, #6a1f7a 45%, #ff7a59 80%)' })
  const camera = document.createElement('div')
  camera.className = 'mg-camera'
  camera.style.cssText = 'position:absolute;inset:0;transform-origin:50% 62%'
  street.root.appendChild(camera)
  addLayer(camera, skyline(3, 420, '#4a1f6e', '#ffb37a'), 'mg-far')
  addLayer(camera, STREET, 'mg-street')
  addLayer(camera, SPOTLIGHT)
  addDancer(camera, { className: 'mg-strut', height: 690, glow: '#fff0b8' })

  // One shop per beat, with a push at the start of each step.
  const walk = (distance) =>
    Array.from({ length: CLUB + 1 }, (_, i) => ({
      transform: `translateX(${-i * distance * unit}px)`,
      easing: 'cubic-bezier(.45,.1,.4,1)',
    }))
  street.move('.mg-street', walk(PITCH), { ms: CLUB * BEAT, at: 300, easing: 'linear' })
  street.move('.mg-far', walk(PITCH / 5), { ms: CLUB * BEAT, at: 300, easing: 'linear' })
  street.move('.mg-strut', [{ transform: 'rotate(-1.5deg)' }, { transform: `translateY(${16 * unit}px) rotate(1.5deg)` }], {
    ms: BEAT / 2,
    at: 300,
    repeat: 10,
    alternate: true,
    easing: 'ease-in-out',
  })
  // In through the door of the club.
  if (!prefersReducedMotion()) street.move('.mg-camera', [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }], { ms: 420, at: CUT - 420, easing: 'ease-in' })

  later(() => {
    const show = scene(container, {
      duration: duration - CUT,
      background: 'radial-gradient(circle at 50% 58%, #fff0a8, #ffb02e 30%, #f0476f 65%, #6a1f7a)',
    })
    const { root, move } = show
    const pop = (selector, at) =>
      move(selector, [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(1)' }], { ms: 170, at })

    addLayer(root, RAYS, 'mg-rays')
    root.lastElementChild.style.transformOrigin = '50% 58%'
    move('.mg-rays', [{ transform: 'rotate(0)' }, { transform: 'rotate(40deg)' }], { ms: duration - CUT, easing: 'linear' })
    addLayer(root, curtain(800 - seen / 2, 1, narrow) + curtain(800 + seen / 2, -1, narrow))

    // The copies fan out from behind him, a pair every half beat, the furthest pair at the back.
    // A phone has no room at the sides, so there they climb up behind him; the name sign hides where the clip ends.
    const height = narrow ? 540 : 640
    const step = Math.min(250, seen / 8.6)
    const places = narrow
      ? [{ x: 128, lift: 60 }, { x: 62, lift: 135 }]
      : [1, 2, 3].map((n) => ({ x: n * step, lift: n * -14, height: height * (1 - n * 0.07), turn: n * 4 }))
    for (const [i, place] of [...places.entries()].reverse()) {
      for (const side of [-1, 1]) {
        const className = `mg-copy${i}${side < 0 ? 'l' : 'r'}`
        addDancer(root, {
          height,
          ...place,
          className,
          x: side * place.x,
          turn: side * (place.turn ?? 0),
          mirror: side < 0,
          glow: ['#fff', '#ffe27a', '#8ff0ff'][i],
        })
        const hidden = `translate(${-side * place.x * unit}px, ${place.lift * unit}px) scale(.8)`
        move(`.${className}`, [{ opacity: 0, transform: hidden }, { opacity: 1, transform: 'none' }], {
          ms: 260,
          at: ((i + 1) * BEAT) / 2,
          easing: 'cubic-bezier(.2,1.5,.5,1)',
        })
      }
    }
    addDancer(root, { className: 'mg-lead', height, glow: '#fff' })
    move('.mg-lead', [{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { ms: 260 })
    // Everybody hits the last heavy beat together.
    move(
      '[class^="mg-copy"] img, .mg-lead img',
      [{ scale: 1 }, { scale: 1.09, easing: 'ease-in' }, { scale: 1 }],
      { ms: 380, at: LAST_HIT - 190, fill: 'none' },
    )

    // Words on a wide screen share one line; a phone gets two.
    const words = narrow
      ? [['NOW', 702, 105, 78], ['DIG', 912, 105, 78], ['ON THIS', 800, 205, 98]]
      : [['NOW', 408, 150, 124], ['DIG', 725, 150, 124], ['ON THIS', 1140, 150, 124]]
    addLayer(
      root,
      words
        .map(
          ([word, x, y, size], i) =>
            `<text class="mg-word${i}" x="${x}" y="${y}" text-anchor="middle" font-size="${size}" style="fill:#fff;stroke:#3a0b3f;stroke-width:22;stroke-linejoin:round;paint-order:stroke;transform-box:fill-box;transform-origin:center">${word}</text>`,
        )
        .join(''),
    )
    words.forEach((_, i) => pop(`.mg-word${i}`, (i * BEAT) / 2))

    const lines = nameLines(winner || 'YOU', narrow)
    const plate = Math.min(narrow ? seen - 30 : 1100, seen - 30)
    const longest = lines.reduce((a, b) => (b.length > a.length ? b : a))
    const size = Math.min(fitSize(longest, 118, plate - 70), 150 / lines.length)
    const bulbs = Math.round(plate / 46)
    addLayer(
      root,
      `<g class="mg-sign">
        <rect x="${800 - plate / 2}" y="692" width="${plate}" height="184" rx="26" fill="#1a0a2b" stroke="#ff9f43" stroke-width="8"/>
        ${times(bulbs, (i) => [692, 876].map((y) => `<circle class="mg-bulb${i % 2}" cx="${800 - plate / 2 + 30 + (i * (plate - 60)) / (bulbs - 1)}" cy="${y}" r="7" fill="#fff3b0"/>`).join(''))}
        <g class="mg-name">${lines.map((_, i) => neon(800, 784 + size * (0.36 + (i - (lines.length - 1) / 2) * 1.05), size, '#ff3f8e', '')).join('')}</g>
      </g>`,
    )
    // neon() draws each line three times over, and a typed name must not go through innerHTML.
    root.querySelectorAll('.mg-name text').forEach((el, i) => {
      el.textContent = lines[Math.floor(i / 3)]
    })
    move('.mg-sign', [{ transform: `translateY(260px)` }, { transform: 'none' }], { ms: 240, at: BEAT * 1.5 })
    // The tube stutters once, then catches on the beat.
    move('.mg-name', [{ opacity: 0.12 }, { opacity: 0.8, offset: 0.3 }, { opacity: 0.12, offset: 0.45 }, { opacity: 0.12, offset: 0.8 }, { opacity: 1 }], {
      ms: 300,
      at: BEAT * 2 - 270,
    })
    move('.mg-bulb0', [{ opacity: 1 }, { opacity: 0.25 }], { ms: BEAT, repeat: 5, alternate: true, easing: 'steps(2, jump-none)' })
    move('.mg-bulb1', [{ opacity: 0.25 }, { opacity: 1 }], { ms: BEAT, repeat: 5, alternate: true, easing: 'steps(2, jump-none)' })

    flash(container, { color: '#fff3c4', duration: 350 })
  }, CUT)
}
