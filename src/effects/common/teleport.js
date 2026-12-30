// Teleport: the headphones, the badge, the mug and the slippers made it. The person is still on the way.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playRiser, playSadTrombone } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#0b1030'

const [BEAM, HERE, WORDS] = [150, 900, 1300]
const RESTS = ['THE REST IS IN ANOTHER MEETING', 'THE REST IS LOOKING FOR PARKING', 'THE REST PRESSED SNOOZE', 'THE REST IS INSTALLING UPDATES']

// Where a person would have them: x 0 is the middle of the body and y 0 the floor.
const PHONES = `
  <path d="M-84-500C-96-640 96-640 84-500" fill="none" stroke="#1a1c33" stroke-width="34"/><path d="M-84-500C-96-640 96-640 84-500" fill="none" stroke="#ff5d8f" stroke-width="20"/><path d="M-62-566Q0-622 62-566" fill="none" stroke="#ffc2d6" stroke-width="7" stroke-linecap="round"/>
  <g stroke="#1a1c33" stroke-width="7"><rect x="-114" y="-532" width="52" height="94" rx="24" fill="#ff5d8f"/><rect x="62" y="-532" width="52" height="94" rx="24" fill="#ff5d8f"/><rect x="-74" y="-524" width="24" height="78" rx="12" fill="#3a3f66"/><rect x="50" y="-524" width="24" height="78" rx="12" fill="#3a3f66"/></g>
  <path d="M-96-446Q-84-404-26-408" fill="none" stroke="#3a3f66" stroke-width="9"/><rect x="-34" y="-420" width="36" height="22" rx="11" fill="#3a3f66"/>`
const BADGE = `
  <path d="M-62-392Q-52-300 0-262 52-300 62-392" fill="none" stroke="#35d0ba" stroke-width="13"/><rect x="-12" y="-272" width="24" height="24" rx="5" fill="#c9d2ea"/>
  <rect x="-62" y="-252" width="124" height="150" rx="12" fill="#fff"/><rect x="-62" y="-252" width="124" height="34" rx="12" fill="#35d0ba"/><circle cy="-172" r="30" fill="#dfe5f5"/><text y="-154" text-anchor="middle" font-size="50" style="fill:#7d88ad">?</text><path d="M-40-126H40" stroke="#b9c2dc" stroke-width="9" stroke-linecap="round"/>`
const CUP = `
  <path d="M204-286h16q28 2 26 34t-42 32" fill="none" stroke="#ffd23f" stroke-width="14"/><path d="M96-304H206V-206Q206-188 188-188H114Q96-188 96-206Z" fill="#ffd23f"/><path d="M106-296h15v98q-15 0-15-14Z" fill="#fff" opacity=".45"/><ellipse cx="151" cy="-304" rx="55" ry="12" fill="#fff2c4"/><ellipse cx="151" cy="-303" rx="45" ry="8" fill="#5a2f18"/>
  <path d="M136-326q-16-22 0-42t0-40M168-326q-16-22 0-42t0-40" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/>`
const slipper = (x) => `<g transform="translate(${x} 0)"><path d="M-46-10Q-52-62-4-68 44-66 46-10 44 6 0 6T-46-10Z" fill="#8d6bff" stroke="#1a1c33" stroke-width="6"/><ellipse cy="-58" rx="30" ry="14" fill="#2a1c5c"/><path d="M-26-62-34-104-10-70ZM26-62 34-104 10-70Z" fill="#c8b6ff"/><circle cx="-16" cy="-28" r="6" fill="#1a1c33"/><circle cx="16" cy="-28" r="6" fill="#1a1c33"/><circle cy="-16" r="7" fill="#ff8fb3"/></g>`
const PARTS = [PHONES, BADGE, CUP, slipper(-56) + slipper(56)]

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const name = (winner || 'You').toUpperCase()
  const floor = H * (wide ? 0.9 : 0.86)
  const size = wide ? 0.88 : 1.3
  const R = wide ? 270 : 330
  const lid = floor - 750 * size
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  // Words to the left on a wide screen, above on a phone, clear of the beam.
  const [x, room] = wide ? [-345, 740] : [0, 740]
  const mid = wide ? 385 : 0
  const y = wide ? H * 0.27 : H * 0.1
  const percent = 7 + Math.floor(Math.random() * 12)
  const rest = RESTS[Math.floor(Math.random() * RESTS.length)].replace('THE REST ', '')

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs><linearGradient id="tlp-wall" x2="0" y2="1"><stop stop-color="#0e1440"/><stop offset="1" stop-color="#34307c"/></linearGradient>
        <linearGradient id="tlp-beam"><stop stop-color="#5ff2ff" stop-opacity=".1"/><stop offset=".2" stop-color="#8ef6ff" stop-opacity=".6"/><stop offset=".5" stop-color="#5ff2ff" stop-opacity=".22"/><stop offset=".8" stop-color="#8ef6ff" stop-opacity=".6"/><stop offset="1" stop-color="#5ff2ff" stop-opacity=".1"/></linearGradient></defs>
      <rect x="${-W}" y="-60" width="${W * 2}" height="${H + 120}" fill="url(#tlp-wall)"/>
      ${every(Math.ceil(W / 200) + 1, (i) => `<path d="M${-W / 2 + i * 200} 0V${floor - 60}" stroke="#0a0e30" stroke-width="10"/><rect x="${-W / 2 + i * 200 + 30}" y="${floor - 210}" width="140" height="96" rx="14" fill="#1c2260"/>${every(3, (k) => `<circle cx="${-W / 2 + i * 200 + 62 + k * 38}" cy="${floor - 162}" r="10" fill="${['#ff9f43', '#5ff2ff', '#ff5d8f'][(i + k) % 3]}"/>`)}`)}
      <path d="M${-W / 2} ${floor - 60}H${W / 2}V${H}H${-W / 2}Z" fill="#171a4a"/><path d="M${-W / 2} ${floor - 60}H${W / 2}" stroke="#5ff2ff" stroke-width="6" opacity=".6"/>
      <g transform="translate(${mid} 0)">
        <path d="M${-R - 30} ${lid - 1000}H${R + 30}V${lid}Q0 ${lid + 70} ${-R - 30} ${lid}Z" fill="#242a70"/><ellipse cy="${lid}" rx="${R}" ry="34" fill="#c4fbff"/>
        <path d="M${-R - 60} ${floor}v44q${R + 60} 110 ${2 * R + 120} 0v-44Z" fill="#242a70"/><ellipse cy="${floor}" rx="${R + 60}" ry="66" fill="#4c55b8"/><ellipse cy="${floor}" rx="${R}" ry="48" fill="#c4fbff"/><ellipse cy="${floor}" rx="${R * 0.72}" ry="32" fill="#7ce9f5"/>
        <g class="tlp-beam"><path d="M${-R} ${lid}H${R}V${floor}Q0 ${floor + 90} ${-R} ${floor}Z" fill="url(#tlp-beam)"/></g>
        <g transform="translate(0 ${floor + 4}) scale(${size})">${PARTS.map((part, i) => `<g transform="translate(0 ${i < 3 ? -60 : 0})"><g class="tlp-p${i}">${part}</g></g>`).join('')}</g>
        ${every(44, () => `<g class="tlp-dot"><path transform="translate(${((Math.random() - 0.5) * 1.8 * R).toFixed()} ${(lid + 60 + Math.random() * (floor - lid - 60)).toFixed()}) scale(${(0.5 + Math.random()).toFixed(2)})" d="M0-26 5-5 26 0 5 5 0 26-5 5-26 0-5-5Z" fill="${Math.random() > 0.4 ? '#fff' : '#ffe680'}"/></g>`)}
      </g>
      <g text-anchor="middle"><text class="tlp-busy" x="${x}" y="${y + (wide ? 110 : 90)}" font-size="${wide ? 92 : 100}" style="fill:#8ef6ff">BEAMING IN…</text>
        <g class="tlp-words"><text class="tlp-name" x="${x}" y="${y}" font-size="${fitSize(name, 130, room)}"></text><text x="${x}" y="${y + 120}" font-size="100" style="fill:#ffe14d">${percent}% ARRIVED</text>
        <text x="${x}" y="${y + (wide ? 235 : 200)}" font-size="60" style="fill:#8ef6ff">THE REST</text><text x="${x}" y="${y + (wide ? 305 : 265)}" font-size="${fitSize(rest, 60, room)}" style="fill:#8ef6ff">${rest}</text></g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} 0 ${W} ${H}`)
  write('.tlp-name', name)

  move('.tlp-beam', [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0.25 }], { ms: HERE + 200, at: BEAM })
  root.querySelectorAll('.tlp-dot').forEach((dot, i) => {
    dot.classList.add(`tlp-d${i}`)
    move(`.tlp-d${i}`, [{ opacity: 0, transform: 'translateY(60px)' }, { opacity: 1, offset: 0.4 }, { opacity: 0, transform: 'translateY(-90px)' }], { ms: 420, at: BEAM + Math.random() * 520, repeat: 2 })
  })
  // Flickers before it settles, the way a bad connection does.
  PARTS.forEach((_, i) => move(`.tlp-p${i}`, [{ opacity: 0 }, { opacity: 0.7, offset: 0.3 }, { opacity: 0.2, offset: 0.5 }, { opacity: 0.9, offset: 0.7 }, { opacity: 0.5, offset: 0.8 }, { opacity: 1 }], { ms: 480, at: HERE - 450 + i * 90 }))
  ;[0, 1, 2].forEach((i) => move(`.tlp-p${i}`, [{ transform: 'none' }, { transform: `translateY(${i % 2 ? 10 : -12}px)` }], { ms: 600, at: HERE, repeat: 4, alternate: true, easing: 'ease-in-out' }))
  move('.tlp-busy', [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: WORDS - 60 })
  move('.tlp-words', [{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { ms: 160, at: WORDS })

  playRiser(0.75)
  later(() => playChime([783.99, 1174.66]), HERE)
  later(playSadTrombone, WORDS)
}
