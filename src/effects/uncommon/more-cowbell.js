// More Cowbell: a 70s recording studio, one very large slider, and the only note the producer has.
import { screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playSample } from '../sound'

const LINE = '/sounds/gotta-have-more-cowbell.mp3'
const BELL = '/sounds/cowbell.mp3'

export const duration = 3800
export const assets = [LINE, BELL]
export const stage = '#2b160b'

// "Gotta have more cowbell": where each word starts, once the silence ahead of it is skipped.
const LINE_SKIP = 0.3
const SYLLABLES = [119, 268, 438, 777, 947, 1216]
// The hits in the cowbell clip, in ms, and where in the clip we come in.
const BELL_AT = 1480
const BELL_SKIP = 0.4
const HITS = [508, 668, 838, 997, 1167, 1336, 1506, 1656, 1815, 1945, 2105, 2224, 2384, 2534].map((ms) => BELL_AT + ms - BELL_SKIP * 1000)

const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const screw = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#8d8a84"/><path d="M${x - 6} ${y + 3}l12-6" stroke="#3a3835" stroke-width="3"/>`

const COWBELL = `
  <path d="M-34-196V-226Q-34-250 0-250T34-226V-196" fill="none" stroke="#6d737e" stroke-width="16"/><path d="M-34-196V-226Q-34-250 0-250T34-226V-196" fill="none" stroke="#e8ecf3" stroke-width="5"/>
  <path d="M96-190 128-172 196 150 158 170Z" fill="url(#cowbx-side)"/>
  <path d="M-96-190Q0-206 96-190L158 170Q0 200-158 170Z" fill="url(#cowbx-metal)"/>
  <path d="M-96-190Q0-206 96-190L128-172Q20-186-62-178Z" fill="#f4f7fb"/>
  <path d="M-158 170Q0 200 158 170L196 150Q30 122-158 170Z" fill="#17181c"/><path d="M-158 170Q0 200 158 170" fill="none" stroke="#fff" stroke-width="7"/>
  <path d="M-62-170-106 148" stroke="#fff" stroke-width="20" stroke-linecap="round" opacity=".75"/><path d="M52-172 88 150" stroke="#2c3038" stroke-width="16" opacity=".25"/>
  ${[-130, -20, 90].map((y) => `<circle cx="${100 + (y + 130) * 0.17}" cy="${y}" r="9" fill="#5b606b"/><circle cx="${98 + (y + 130) * 0.17}" cy="${y - 3}" r="4" fill="#fff"/>`).join('')}`

const vu = (i) => `
  <rect width="300" height="190" rx="14" fill="#141210"/><rect x="12" y="12" width="276" height="166" rx="6" fill="url(#cowbx-face)"/>
  <path d="M45 108A150 150 0 0 1 190 60" fill="none" stroke="#231a10" stroke-width="6"/><path d="M190 60A150 150 0 0 1 258 108" fill="none" stroke="#d11a1a" stroke-width="15"/>
  ${every(9, (n) => `<path d="M0-112V-126" transform="translate(150 178) rotate(${-48 + n * 12})" stroke="${n > 5 ? '#d11a1a' : '#231a10'}" stroke-width="5"/>`)}
  <text x="150" y="132" font-size="34" text-anchor="middle" style="fill:#231a10">VU</text>
  <g transform="translate(150 178)"><g class="cowbx-needle cowbx-needle${i}"><path d="M0 0V-128" stroke="#111" stroke-width="5"/></g></g><path d="M100 178a50 34 0 0 1 100 0Z" fill="#141210"/>
  <circle class="cowbx-peak" cx="258" cy="40" r="13" fill="#ff2a1a"/>`

export function run(container, { winner } = {}) {
  const who = `${(winner || 'You').toUpperCase()}’S CODE REVIEW:`
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const desk = wide ? H * 0.72 : H * 0.55
  const middle = wide ? 450 + (W - 500) / 2 : W / 2
  const view = wide ? [450, 268, W - 500, desk - 268 + 10] : [40, 400, 780, desk - 400 + 10]
  const bell = wide ? [middle, 268 + (desk - 268) * 0.56, 0.86] : [390, 400 + (desk - 400) * 0.56, 1.15]
  // The slider: its panel, and the travel of its cap from 0 to 10. The last hits go on from there.
  const [px, py, pw, ph] = wide ? [50, 210, 330, H - 240] : [40, desk + 40, 330, H - desk - 80]
  const [low, high] = [py + ph - 150, py + 110]
  const past = high - (wide ? 190 : 230)
  const title = wide ? 140 : 96
  const line = wide ? [92, 226] : [170, 300]

  const { root, move, write } = scene(container, {
    duration,
    background: 'repeating-linear-gradient(90deg, #0000 0 88px, #1d0e06 88px 92px), linear-gradient(90deg, #6b3a1c, #8a4d26 30%, #6b3a1c 60%, #7c4522)',
    svg: `
      <defs>
        <linearGradient id="cowbx-metal"><stop offset="0" stop-color="#7c828f"/><stop offset=".22" stop-color="#eef1f6"/><stop offset=".5" stop-color="#9aa1ae"/><stop offset=".72" stop-color="#d9dee7"/><stop offset="1" stop-color="#6a707c"/></linearGradient>
        <linearGradient id="cowbx-side"><stop offset="0" stop-color="#565b66"/><stop offset="1" stop-color="#2f323a"/></linearGradient>
        <radialGradient id="cowbx-face" cx=".5" cy=".9" r=".9"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#e8b95a"/></radialGradient>
        <radialGradient id="cowbx-room"><stop offset="0" stop-color="#ffb347"/><stop offset=".45" stop-color="#b5501c"/><stop offset="1" stop-color="#34120a"/></radialGradient>
        <linearGradient id="cowbx-steel" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4c4844"/><stop offset="1" stop-color="#26231f"/></linearGradient>
        <linearGradient id="cowbx-cap" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff7a5c"/><stop offset=".45" stop-color="#d11a1a"/><stop offset=".55" stop-color="#8d0d0d"/><stop offset="1" stop-color="#e8402c"/></linearGradient>
        <linearGradient id="cowbx-stick"><stop offset="0" stop-color="#f3d9a6"/><stop offset="1" stop-color="#b98a4a"/></linearGradient>
        <clipPath id="cowbx-glass"><rect x="${view[0]}" y="${view[1]}" width="${view[2]}" height="${view[3]}" rx="18"/></clipPath>
      </defs>
      <rect x="${view[0] - 18}" y="${view[1] - 18}" width="${view[2] + 36}" height="${view[3] + 36}" rx="30" fill="#1b0d06"/>
      <g clip-path="url(#cowbx-glass)">
        <rect x="${view[0]}" y="${view[1]}" width="${view[2]}" height="${view[3]}" fill="url(#cowbx-room)"/>
        ${every(Math.ceil(view[2] / 142), (i) => `<path d="M${view[0] + 14 + i * 142} ${view[1]}h114v${view[3]}h-114Z" fill="#2a0e06" opacity=".22"/>`)}
        <g transform="translate(${bell[0]} ${bell[1]}) scale(${bell[2]})">
          <path d="M0-250V-900" stroke="#1a1411" stroke-width="12"/>
          <g class="cowbx-rings">${[230, 300, 370].map((r) => `<path d="M${-r * 0.8} ${-r * 0.6}A${r} ${r} 0 0 0 ${-r * 0.8} ${r * 0.6}M${r * 0.8} ${-r * 0.6}A${r} ${r} 0 0 1 ${r * 0.8} ${r * 0.6}" fill="none" stroke="#ffe9a8" stroke-width="12" stroke-linecap="round"/>`).join('')}</g>
          <g class="cowbx-bell" style="transform-origin:0 -250px">${COWBELL}</g>
          <g class="cowbx-stick" style="transform-origin:520px 160px"><path d="M126 40 520 146V178L122 62Q106 48 126 40Z" fill="url(#cowbx-stick)" stroke="#6d4a1d" stroke-width="3"/></g>
        </g>
        <path d="M${view[0]} ${view[1] + 260}L${view[0] + 330} ${view[1]}h110L${view[0]} ${view[1] + 350}Z" fill="#fff" opacity=".12"/>
      </g>
      <path d="M-900 ${desk}H${W + 900}V${H + 900}H-900Z" fill="#3b1d0d"/><path d="M-900 ${desk + 22}H${W + 900}V${H + 900}H-900Z" fill="url(#cowbx-steel)"/>
      ${every(3, (i) => (wide || i < 2 ? `<g transform="translate(${wide ? middle - 180 + (i - 1) * 500 : 430} ${wide ? desk + 42 : desk + 60 + i * 250}) scale(${wide ? 1.12 : 1.25})">${vu(i)}</g>` : ''))}
      ${wide ? '' : every(4, (i) => `<g transform="translate(${470 + i * 98} ${H - 130})"><circle r="38" fill="#141210"/><circle r="28" fill="#c9b08a"/><path d="M0 0 ${[-14, 10, 18, -20][i]}-24" stroke="#141210" stroke-width="7"/></g>`)}
      <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="14" fill="#c8c2b6" stroke="#6f6a60" stroke-width="6"/>
      ${screw(px + 26, py + 26)}${screw(px + pw - 26, py + 26)}${screw(px + 26, py + ph - 26)}${screw(px + pw - 26, py + ph - 26)}
      <rect x="${px + pw / 2 - 10}" y="${high - 20}" width="20" height="${low - high + 40}" rx="10" fill="#151310"/>
      ${every(11, (n) => `<path d="M${px + pw / 2 + 74} ${low + ((high - low) * n) / 10}h26" stroke="#2b2823" stroke-width="5"/>${n % 5 ? '' : `<text x="${px + pw / 2 + 108}" y="${low + ((high - low) * n) / 10 + 13}" font-size="36" style="fill:${n === 10 ? '#c40f0f' : '#2b2823'}">${n}</text>`}`)}
      <g transform="translate(${px + pw / 2} ${py + ph - 62}) rotate(-2)"><rect x="-128" y="-34" width="256" height="66" fill="#f6ecc4"/><text y="17" font-size="48" text-anchor="middle" style="fill:#1b2f6b">COWBELL</text></g>
      <g class="cowbx-cap"><g transform="translate(${px + pw / 2} 0)"><rect x="-66" y="-42" width="140" height="96" rx="12" opacity=".4"/><rect x="-70" y="-48" width="140" height="96" rx="12" fill="url(#cowbx-cap)" stroke="#4d0606" stroke-width="4"/><path d="M-62 0H62" stroke="#fff" stroke-width="7"/></g></g>
      <g text-anchor="middle" stroke="#1d0e06" stroke-width="16" stroke-linejoin="round" paint-order="stroke">
        <text class="cowbx-who" x="${middle}" y="${line[0]}" font-size="${fitSize(who, wide ? 58 : 50, wide ? 1100 : 820)}"></text>
        <g class="cowbx-more" text-anchor="end"><text x="${middle - title * 1.02}" y="${line[1]}" font-size="${title}" style="fill:#ffb52e">MORE</text></g>
        <g class="cowbx-word" text-anchor="start"><text x="${middle - title * 0.72}" y="${line[1]}" font-size="${title}" style="fill:#ffb52e">COWBELL</text></g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.cowbx-who', who)

  // Up a little on every syllable, then past the end of the scale on the first few hits.
  const stops = [low, ...SYLLABLES.map((_, i) => low + ((high - low) * (i + 1)) / 6), ...HITS.slice(0, 8).map((_, i) => high + ((past - high) * (i + 1)) / 8)]
  ;[...SYLLABLES, ...HITS.slice(0, 8)].forEach((at, i) =>
    move('.cowbx-cap', [{ transform: `translateY(${stops[i]}px)` }, { transform: `translateY(${stops[i + 1]}px)` }], { ms: 100, at, fill: i ? 'forwards' : 'both' }),
  )
  const pop = (selector, at) => move(selector, [{ opacity: 0, transform: 'translateY(-26px)' }, { opacity: 1, transform: 'none' }], { ms: 110, at })
  pop('.cowbx-more', SYLLABLES[3])
  pop('.cowbx-word', SYLLABLES[4])

  // Before the first hit the needles only follow the voice.
  move('.cowbx-needle', [{ transform: 'rotate(-50deg)' }, { transform: 'rotate(-14deg)' }], { ms: 230, repeat: 6, alternate: true, easing: 'ease-in-out' })
  move('.cowbx-peak', [{ opacity: 0.2 }, { opacity: 0.2 }], { ms: 1 })
  move('.cowbx-peak', [{ opacity: 1 }, { opacity: 1 }], { ms: 1, at: HITS[0], fill: 'forwards' })
  move('.cowbx-rings', [{ opacity: 0 }, { opacity: 0 }], { ms: 1 })
  HITS.forEach((at, i) => {
    const gap = (HITS[i + 1] ?? at + 150) - at
    move('.cowbx-stick', [{ transform: 'none' }, { transform: 'rotate(14deg)', offset: 0.5 }, { transform: 'none' }], { ms: gap, at, easing: 'ease-in-out', fill: 'none' })
    move('.cowbx-bell', [{ transform: 'none' }, { transform: `rotate(${i % 2 ? 4 : 7}deg)`, offset: 0.25 }, { transform: 'none' }], { ms: gap, at, fill: 'none' })
    move('.cowbx-rings', [{ opacity: 0.9, transform: 'scale(.9)' }, { opacity: 0, transform: 'scale(1.12)' }], { ms: gap, at, fill: 'none' })
    for (let n = 0; n < 3; n++) move(`.cowbx-needle${n}`, [{ transform: 'rotate(50deg)' }, { transform: `rotate(${30 - n * 6}deg)` }], { ms: gap, at, fill: 'forwards' })
  })

  playSample(LINE, { start: LINE_SKIP, maxDuration: BELL_AT })
  later(() => playSample(BELL, { start: BELL_SKIP, maxDuration: duration - BELL_AT }), BELL_AT)
  later(() => screenShake(container, { duration: 300 }), HITS[7])
}
