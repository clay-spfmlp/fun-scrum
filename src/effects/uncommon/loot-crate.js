// Loot Crate: a warehouse belt of boring boxes brings one golden crate, and it holds something truly rare.
import { confettiBurst, flash, screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChaChing, playCountdownBlip, playPowerUp, playRiser, playThump } from '../sound'

export const duration = 3800
export const assets = ['/images/loot-crate.webp']
export const stage = '#1d2430'

// The crate picture turns for about a second, has its lid off by 1300 and shuts it again at
// 2300, so the belt has taken the crate away by then.
const [ARRIVE, OPEN, LABEL, LEAVE] = [900, 1250, 1500, 1950]

// Each prize is drawn around 0,0, about 260 across.
const LOOT = [
  { lines: ['UNINTERRUPTED', 'HOUR'], art: '<circle r="128" fill="#fff" stroke="#e8423f" stroke-width="22"/><path d="M0 0V-82M0 0 52 30" stroke="#20283a" stroke-width="16" stroke-linecap="round"/><path d="M0-108v14M0 94v14M-108 0h14M94 0h14" stroke="#20283a" stroke-width="10"/><circle r="13" fill="#e8423f"/><path d="M-34-150H34V-132H-34Z" fill="#e8423f"/>' },
  { lines: ['PEN THAT', 'STILL WORKS'], art: '<g transform="rotate(45)"><path d="M-26-150H26V70L0 130-26 70Z" fill="#2f7fe0"/><path d="M6-150H26V70L0 130Z" fill="#1d55a5"/><path d="M-26 70H26L0 130Z" fill="#ffe0b0"/><path d="M-9 109H9L0 130Z" fill="#20283a"/><path d="M-26-150H26V-96H-26Z" fill="#20283a"/><path d="M26-140H44V-30H34V-122H26Z" fill="#dfe6ef"/></g>' },
  { lines: ['FREE', 'MEETING ROOM'], art: '<path d="M-100-150H100V130H-100Z" fill="#20283a"/><path d="M-82-132H82V130H-82Z" fill="#c98a4b"/><path d="M-60-108H60V-14H-60Z" fill="#bfe9ff"/><path d="M-60-14 20-108H50L-30-14Z" fill="#fff" opacity=".6"/><circle cx="58" cy="30" r="12" fill="#ffd23f"/><rect x="-62" y="48" width="96" height="46" rx="8" fill="#22a95b"/><text x="-14" y="82" font-size="32" text-anchor="middle">FREE</text>' },
  { lines: ['CHAIR THAT', 'DOES NOT SQUEAK'], art: '<rect x="-74" y="-150" width="148" height="150" rx="34" fill="#e8423f"/><rect x="-52" y="-130" width="104" height="100" rx="22" fill="#ff7a70"/><rect x="-96" y="6" width="192" height="42" rx="21" fill="#c22b2a"/><path d="M-9 48H9V96H-9ZM-84 116-80 100 0 84 80 100 84 116 0 104Z" fill="#20283a"/><path d="M-108-40V10M108-40V10" stroke="#20283a" stroke-width="16" stroke-linecap="round"/><g fill="#20283a"><circle cx="-80" cy="122" r="12"/><circle cy="118" r="12"/><circle cx="80" cy="122" r="12"/></g>' },
]
const BOXES = ['OLD CABLES', 'MORE EMAIL', 'MINUTES', 'MISC.', 'HDMI (MAYBE)', 'FORMS']

const carton = (x, width, height, label, i) => `
  <g transform="translate(${x} 0)"><path d="M0 ${-height}H${width}V0H0Z" fill="${['#a98258', '#8f7355', '#b08d66'][i % 3]}"/><path d="M${width * 0.82} ${-height}H${width}V0H${width * 0.82}Z" fill="#000" opacity=".14"/>
    <path d="M${width / 2 - 16} ${-height}h32v${height * 0.34}h-32Z" fill="#d6bb91"/><path d="M0 ${-height}H${width}v8H0Z" fill="#fff" opacity=".2"/>
    <text x="${width / 2}" y="-52" font-size="${fitSize(label, 40, width - 30)}" text-anchor="middle" style="fill:#3d2b18">${label}</text></g>`

export function run(container, { winner } = {}) {
  const name = (winner || 'The finder').toUpperCase()
  const loot = LOOT[Math.floor(Math.random() * LOOT.length)]
  // The stage takes the shape of the window: x 0 is the middle, y 0 is the top of the belt.
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const top = -H * 0.76
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const travel = 1500
  const spacing = 330
  // The picture has a wide empty margin: its crate is 252 of the 653 pixels across.
  const crate = 1120
  const slip = { x: wide ? 250 : 0, y: wide ? top + H * 0.36 : top + 720 }
  const prize = { x: wide ? -390 : 0, y: wide ? top + H * 0.38 : top + 330 }
  const rack = (y) => `<path d="M${-W} ${y}H${W}v22H${-W}Z" fill="#39465c"/>${every(14, (i) => carton(-W + i * 236 + ((i * 53) % 40), 150 + ((i * 37) % 60), 90 + ((i * 71) % 70), '', i).replace('translate(', `translate(0 ${y}) translate(`))}`

  // An animated picture only runs while some of it is on screen, so a speck of the crate sits in
  // the middle from the start. That way it opens on time however wide the window is.
  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <radialGradient id="crate-glow"><stop offset="0" stop-color="#fff6cf"/><stop offset=".35" stop-color="#ffc53d" stop-opacity=".6"/><stop offset="1" stop-color="#ff8a00" stop-opacity="0"/></radialGradient>
        <linearGradient id="crate-lamp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3cf" stop-opacity=".45"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></linearGradient>
        <pattern id="crate-links" width="80" height="60" patternUnits="userSpaceOnUse"><path d="M0 0H80V60H0Z" fill="#2a303b"/><path d="M0 0H72V60H0Z" fill="#3c4553"/></pattern>
        <pattern id="crate-hazard" width="80" height="40" patternUnits="userSpaceOnUse"><path d="M0 0H80V40H0Z" fill="#ffc53d"/><path d="M0 40 40 0H80L40 40Z" fill="#20242c"/></pattern>
      </defs>
      <path d="M${-W} ${top - 50}H${W}V${H}H${-W}Z" fill="#273142"/>
      <g opacity=".5">${every(Math.ceil(-top / 260), (i) => rack(-190 - i * 260))}</g>
      ${(wide ? [-560, 0, 560] : [0]).map((x) => `<path d="M${x - 60} ${top}H${x + 60}L${x + 330} 0H${x - 330}Z" fill="url(#crate-lamp)"/><path d="M${x - 80} ${top - 20}H${x + 80}L${x + 60} ${top + 26}H${x - 60}Z" fill="#11161f"/>`).join('')}
      <path d="M${-W} 50H${W}V${H}H${-W}Z" fill="#171c26"/>
      <g class="crate-belt"><path d="M${-W - travel * 2} 0H${W + travel * 2}V60H${-W - travel * 2}Z" fill="url(#crate-links)"/></g>
      <path d="M${-W} 60H${W}V104H${-W}Z" fill="url(#crate-hazard)"/>
      ${every(9, (i) => `<circle cx="${(i - 4) * 200}" cy="140" r="26" fill="#3c4553"/><circle cx="${(i - 4) * 200}" cy="140" r="9" fill="#171c26"/>`)}
      <g class="crate-boxes">${BOXES.map((label, i) => carton((i < 3 ? i - 3 : i - 2) * spacing - 125 + (i < 3 ? -60 : 60), 250, 180 + ((i * 47) % 80), label, i)).join('')}
        <circle class="crate-light" cy="-190" r="420" fill="url(#crate-glow)"/></g>
      <image href="/images/loot-crate.webp" y="-60" width="4" height="4"/>
      <g class="crate-shade"><path d="M${-W} ${top - 50}H${W}V${H}H${-W}Z" fill="#0b0e15" opacity=".72"/></g>
      <g transform="translate(0 -210)"><g class="crate-rays">${every(16, (i) => `<path d="M0 0-90-1700H90Z" fill="#ffc53d" opacity="${i % 2 ? 0.28 : 0.14}" transform="rotate(${i * 22.5})"/>`)}<circle r="520" fill="url(#crate-glow)"/></g></g>
      <g class="crate-boxes"><g class="crate-gold"><image href="/images/loot-crate.webp" x="${-crate * 0.513}" y="${-crate * 0.805}" width="${crate}" height="${crate * 0.937}" style="image-rendering:pixelated"/></g></g>
      <g class="crate-prize"><circle r="300" fill="url(#crate-glow)"/><circle r="205" fill="#fff6dc"/>${loot.art}</g>
      <g class="crate-slip"><g transform="translate(${slip.x} ${slip.y}) rotate(-2)" text-anchor="middle">
        <path d="M-390-190H390V170${every(13, () => `l-30 26-30-26`)}Z" fill="#fffdf3"/><path d="M-390-190H390V-122H-390Z" fill="#e8423f"/>
        <text y="-141" font-size="46" letter-spacing="8">PACKING SLIP</text>
        <text y="-52" font-size="58" style="fill:#20283a">ONE (1)</text>
        ${loot.lines.map((line, i) => `<text y="${28 + i * 78}" font-size="${fitSize(line, 84, 740)}" style="fill:#c22b2a">${line}</text>`).join('')}
        <text class="crate-name" y="160" font-size="${fitSize(`FOR ${name}`, 44, 700)}" style="fill:#20283a"></text></g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${top} ${W} ${H}`)
  write('.crate-name', `FOR ${name}`)

  // The belt brings the crate to the middle, stops for the opening, then carries everything off.
  move('.crate-boxes, .crate-belt', [{ transform: `translateX(${-travel}px)` }, { transform: 'none' }], { ms: ARRIVE, easing: 'cubic-bezier(.3,.3,.5,1)' })
  move('.crate-boxes, .crate-belt', [{ transform: 'none' }, { transform: `translateX(${travel}px)` }], { ms: 450, at: LEAVE, easing: 'ease-in', fill: 'forwards' })
  move('.crate-light', [{ opacity: 0.55 }, { opacity: 1 }], { ms: 300, repeat: 4, alternate: true })
  move('.crate-gold', [{ transform: 'none' }, { transform: 'translate(-7px, -4px)' }], { ms: 45, at: ARRIVE, repeat: 8, alternate: true, fill: 'none' })

  move('.crate-shade', [{ opacity: 0 }, { opacity: 1 }], { ms: 250, at: ARRIVE })
  move('.crate-rays', [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)', offset: 0.12 }, { opacity: 1, transform: 'rotate(40deg)' }], { ms: duration - OPEN, at: OPEN })
  // The prize jumps out of the crate and goes to its place beside the slip.
  move('.crate-prize', [{ opacity: 0, transform: 'translate(0px, -200px) scale(.1)' }, { opacity: 1, transform: `translate(0px, ${top * 0.72}px) scale(.8)`, offset: 0.45 }, { opacity: 1, transform: `translate(${prize.x}px, ${prize.y}px) scale(${wide ? 1.15 : 1})` }], { ms: 520, at: OPEN })
  move('.crate-slip', [{ opacity: 0, transform: `translateY(${-H / 2}px)` }, { opacity: 1, transform: 'translateY(18px)', offset: 0.75 }, { opacity: 1, transform: 'none' }], { ms: 380, at: LABEL })

  for (let i = 0; i < 4; i++) later(playCountdownBlip, 80 + i * 210)
  later(() => {
    playThump()
    playRiser((OPEN - ARRIVE) / 1000)
  }, ARRIVE)
  later(() => {
    flash(container, { color: '#fff0b8', duration: 240 })
    screenShake(container, { duration: 300 })
    confettiBurst({ colors: ['#ffc53d', '#fff3b8', '#e8423f'], particleCount: 140 })
    playPowerUp()
  }, OPEN)
  later(playChaChing, LABEL + 300)
}
