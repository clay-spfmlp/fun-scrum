// Photo Finish: the official black-and-white picture. A snail, the build and an office chair, all in a rush.
import { flash } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playClink, playCountdownBlip, playTypewriter, playWhoosh } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#d9d9d6'

const [SWEEP, STOP] = [350, 1150]
const REASONS = ['ON EYEBALLS ALONE', 'THE BUILD WANTS A RECOUNT', 'THE CHAIR HAD A BAD WHEEL', 'THE SNAIL SKIPPED LUNCH']

// All of them stand on y 0 with the foremost point at x 0, and are gray because the photo is.
const SNAIL = `
  <path d="M-440-4Q-420-34-330-40L-120-46Q-96-110-70-128-30-140-18-108-10-60-60-20-80 0-120 0H-430Z" fill="#b9b9b6" stroke="#2a2a2c" stroke-width="7"/>
  <path d="M-62-122-34-184M-32-118-12-172" stroke="#2a2a2c" stroke-width="20" stroke-linecap="round"/><path d="M-62-122-34-184M-32-118-12-172" stroke="#b9b9b6" stroke-width="9" stroke-linecap="round"/>
  <circle cx="-38" cy="-190" r="20" fill="#fff" stroke="#2a2a2c" stroke-width="6"/><circle cx="-20" cy="-178" r="20" fill="#fff" stroke="#2a2a2c" stroke-width="6"/><circle cx="-31" cy="-190" r="8"/><circle cx="-12" cy="-178" r="8"/>
  <path d="M-94-112Q-56-90-16-104l-2 20Q-60-68-102-92Z" fill="#fff" stroke="#2a2a2c" stroke-width="5"/><path d="M-52-46Q-36-42-26-58" fill="none" stroke="#2a2a2c" stroke-width="6" stroke-linecap="round"/>
  <circle cx="-230" cy="-122" r="106" fill="#6f6f70" stroke="#2a2a2c" stroke-width="8"/><path d="M-230-122q24-26 38 4t-36 46-68-34 34-80 92 26-14 108" fill="none" stroke="#d6d6d3" stroke-width="13" stroke-linecap="round"/>
  <rect x="-276" y="-82" width="92" height="70" fill="#fff" stroke="#2a2a2c" stroke-width="5" transform="rotate(-4 -230 -47)"/><text x="-230" y="-26" text-anchor="middle" font-size="60" style="fill:#1c1c1e">1</text>`
const shoe = (x, tilt) => `<g transform="translate(${x} 0) rotate(${tilt})"><path d="M-14-60V-34M-20-36H10Q14-22 40-18 52-12 48 0H-22Z" fill="#fff" stroke="#2a2a2c" stroke-width="7"/></g>`
const BUILD = `
  ${shoe(-350, 24)}${shoe(-250, -10)}${shoe(-150, 18)}${shoe(-70, -16)}
  <g transform="skewX(-8)"><rect x="-440" y="-206" width="410" height="156" rx="14" fill="#efefec" stroke="#2a2a2c" stroke-width="8"/><path d="M-436-162H-34V-192q0-10-10-10H-426q-10 0-10 10Z" fill="#4a4a4c"/>
    <circle cx="-412" cy="-182" r="8" fill="#fff"/><circle cx="-386" cy="-182" r="8" fill="#bbb"/><text x="-235" y="-170" text-anchor="middle" font-size="28">THE BUILD</text>
    <rect x="-416" y="-140" width="362" height="42" rx="8" fill="#fff" stroke="#2a2a2c" stroke-width="6"/><rect x="-410" y="-134" width="342" height="30" fill="#7d7d7e"/><text x="-235" y="-62" text-anchor="middle" font-size="32" style="fill:#1c1c1e">99% (still)</text></g>`
const CHAIR = `
  <g stroke="#2a2a2c" stroke-width="8" stroke-linejoin="round"><path d="M-240-20-170-52-100-20M-170-104V-24" fill="none" stroke-width="16"/><g fill="#fff"><circle cx="-240" cy="-14" r="14"/><circle cx="-170" cy="-14" r="14"/><circle cx="-100" cy="-14" r="14"/></g>
    <g transform="rotate(10 -170 -100)"><path d="M-286-120Q-330-220-300-296-240-310-222-292-214-200-236-120Z" fill="#6f6f70"/><rect x="-282" y="-126" width="226" height="38" rx="18" fill="#8d8d8e"/><path d="M-236-190H-110V-126" fill="none" stroke-width="14"/>
    <path d="M-92-190h-14q-18 4-14 26t28 22" fill="none"/><path d="M-94-204h72v64q0 14-14 14h-44q-14 0-14-14Z" fill="#fff"/><path d="M-94-206q36-34 72 0" fill="#4a4a4c"/></g></g><g fill="#2a2a2c"><circle cx="-60" cy="-222" r="9"/><circle cx="-94" cy="-244" r="7"/><circle cx="-128" cy="-232" r="5"/></g>`

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const name = (winner || 'You').toUpperCase()
  const size = wide ? 0.74 : 1.3
  const nose = wide ? 190 : 160
  const strip = wide ? 190 : 400
  const lane = (H - strip - 40) / 3
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  // Behind the line by a hair, a hair more, and a mug's width.
  const racers = [[BUILD, -8, '+0.001'], [SNAIL, 0, ''], [CHAIR, -26, '+0.004']].map(([art, back, gap], i) => {
    const y = 40 + lane * (i + 1) - 22
    // Smeared behind, as a finish camera does with everything that moves.
    return `<rect x="${-W / 2}" y="${y + 8}" width="${W}" height="7" fill="#fff"/><g transform="translate(${nose + back} ${y}) scale(${size})">
      ${every(7, (k) => `<path d="M${-470 - (k % 3) * 40} ${-30 - k * 26}h${-150 - (k % 4) * 90}" stroke="#5c5c5e" stroke-width="${4 + (k % 3) * 3}" opacity=".45"/>`)}<ellipse cx="-220" cy="4" rx="250" ry="13" opacity=".3"/>${art}</g>
      ${gap && `<g class="pf-gap"><path d="M${nose + back} ${y - lane + 40}V${y}" stroke="#111" stroke-width="3" stroke-dasharray="10 7"/><text x="${nose + 34}" y="${y - lane * 0.4}" font-size="${wide ? 50 : 54}" style="fill:#1c1c1e">${gap}</text></g>`}`
  })
  const scale = every(Math.ceil(W / 20), (i) => `<path d="M${-W / 2 + i * 20} ${H - strip}v${i % 5 ? 14 : 28}" stroke="#fff" stroke-width="3"/>`)

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs><linearGradient id="pf-paper" x2="0" y2="1"><stop stop-color="#efefec"/><stop offset="1" stop-color="#a9a9a7"/></linearGradient>
        <radialGradient id="pf-edge" r=".75"><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".55"/></radialGradient></defs>
      <rect x="${-W}" y="-60" width="${W * 2}" height="${H}" fill="url(#pf-paper)"/>
      ${every(70, () => `<rect x="${((Math.random() - 0.5) * W).toFixed()}" width="${(1 + Math.random() * 5).toFixed(1)}" height="${H}" fill="${Math.random() > 0.5 ? '#fff' : '#000'}" opacity="${(Math.random() * 0.09).toFixed(3)}"/>`)}
      ${racers.join('')}
      <rect x="${-W / 2}" width="${W}" height="${H}" fill="url(#pf-edge)"/>
      <rect x="${-W / 2}" y="${H - strip}" width="${W}" height="${strip + 60}" fill="#111113"/>${scale}
      <text x="${-W / 2 + 28}" y="48" font-size="34" style="fill:#1c1c1e">OFFICIAL FINISH CAMERA</text>
      <g class="pf-line"><path d="M${nose} 0V${H - strip + 28}" stroke="#ff1f2f" stroke-width="7"/><path d="M${nose - 24} ${H - strip + 48}h48l-24-34Z" fill="#ff1f2f"/></g>
      <text class="pf-wait" y="${H - strip * 0.36}" text-anchor="middle" font-size="${wide ? 84 : 74}" style="fill:#8d8d90">CHECKING…</text>
      <g class="pf-result" text-anchor="middle"><text class="pf-name" y="${H - strip * (wide ? 0.36 : 0.56)}" font-size="${wide ? fitSize(`${name} BY 0.001 s`, 104, W - 80) : fitSize(name, 120, W - 110)}"></text>
        ${wide ? '' : `<text y="${H - strip * 0.32}" font-size="86" style="fill:#ff4d58">BY 0.001 s</text>`}
        <text y="${H - strip * 0.11}" font-size="${wide ? 36 : 40}" style="fill:#b9b9bc">${REASONS[Math.floor(Math.random() * REASONS.length)]}</text></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} 0 ${W} ${H}`)
  write('.pf-name', wide ? `${name} BY 0.001 s` : name)

  // Past the noses, back again, and then exactly onto the winner's.
  move('.pf-line', [{ transform: `translateX(${W / 2 - nose}px)` }, { transform: 'translateX(-130px)', offset: 0.55 }, { transform: 'translateX(36px)', offset: 0.8 }, { transform: 'none' }], { ms: STOP - SWEEP, at: SWEEP, easing: 'ease-in-out' })
  move('.pf-wait', [{ opacity: 1 }, { opacity: 0 }], { ms: 1, at: STOP })
  move('.pf-result', [{ opacity: 0 }, { opacity: 1 }], { ms: 80, at: STOP })
  move('.pf-gap', [{ opacity: 0 }, { opacity: 1 }], { ms: 120, at: STOP + 250 })

  flash(container, { duration: 260 })
  playClink()
  later(() => playWhoosh(0.6), SWEEP)
  later(() => playCountdownBlip({ last: true }), STOP)
  later(() => playTypewriter(0.2), STOP + 250)
}
