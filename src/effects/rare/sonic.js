// Ring Dash: rings, a loop, and the score card at the end of the act.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChaChing, playCountdownBlip, playSample, playWhoosh } from '../sound'

export const duration = 4900
export const assets = ['/images/sonic.gif', '/sounds/sonic-ring.mp3']
export const stage = '#2f7bff'

const [FIRST_RING, RING_MS, LOOP, LOOP_MS, EXIT, CARD, TALLY] = [600, 105, 1550, 750, 2550, 2800, 3500]
const RINGS = 7
const R = 270 // the loop, on the inside

const ring = (x, y, i) => `<g class="ringd-r${i}"><g transform="translate(${x} ${y})"><g class="ringd-spin"><circle r="40" fill="none" stroke="#8a5200" stroke-width="24"/><circle r="40" fill="none" stroke="#ffc21a" stroke-width="16"/><path d="M-37-16A40 40 0 0 1-6-40" fill="none" stroke="#fff6c2" stroke-width="9" stroke-linecap="round"/></g></g></g>`
const leaf = (angle, length, color) => `<path transform="rotate(${angle})" d="M0 0Q${length * 0.45} ${-length * 0.42} ${length} ${length * 0.16} ${length * 0.5} ${-length * 0.08} 0 0Z" fill="${color}"/>`
const palm = (x, h) =>
  `<g transform="translate(${x} 0)">${Array.from({ length: Math.floor(h / 44) }, (_, i) => `<path d="M${-26 + i * 3} ${-i * 44}H${26 + i * 3}L${20 + i * 3} ${-i * 44 - 44}H${-20 + i * 3}Z" fill="${i % 2 ? '#b8692a' : '#e09a4a'}"/>`).join('')}
    <g transform="translate(${(h / 44) * 3} ${-h})">${leaf(28, 210, '#0f8a2e')}${leaf(-10, 230, '#16a83a')}${leaf(-48, 190, '#3fd24f')}<g transform="scale(-1 1)">${leaf(28, 210, '#0f8a2e')}${leaf(-10, 230, '#16a83a')}${leaf(-48, 190, '#3fd24f')}</g><circle cx="-14" cy="14" r="19" fill="#8a4a1c"/><circle cx="18" cy="18" r="19" fill="#a55c26"/></g></g>`
const flower = (x) =>
  `<g transform="translate(${x} 0)"><path d="M-6 0H6V-110H-6Z" fill="#0f8a2e"/><path d="M0-30Q50-70 70-36 40-10 0-30Q-50-70-70-36-40-10 0-30Z" fill="#16a83a"/>${[0, 45, 90, 135].map((a) => `<ellipse cy="-140" rx="58" ry="19" transform="rotate(${a} 0 -140)" fill="${a % 90 ? '#ffe04a' : '#fff'}"/>`).join('')}<circle cy="-140" r="23" fill="#d6521c"/></g>`

export function run(container, { winner } = {}) {
  const name = (winner ?? 'The speaker').toUpperCase()
  // The stage takes the shape of the window: x 0 is the middle, y 0 is the ground.
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth()
  const H = (W * window.innerHeight) / window.innerWidth
  const top = -H * 0.8
  const middle = top + H / 2
  // A wide screen stands further back, to show the whole loop and what is coming. The words don't
  // shrink with it. `span` and `sky` are how wide the level is, and how high, in its own units.
  const zoom = wide ? 0.58 : 1
  const [span, sky] = [W / zoom, top / zoom]
  const SPEED = wide ? 3.3 : 2.4 // level units a millisecond, for the ground
  const loopX = SPEED * LOOP
  const end = loopX + SPEED * (EXIT - LOOP - LOOP_MS)
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const ringX = (i) => SPEED * (FIRST_RING + i * RING_MS)
  const half = wide ? 420 : 350
  const score = (cls, label, y) => `<g class="ringd-row ringd-${cls}"><text x="${-half}" y="${y}" font-size="58" style="fill:#ffe04a">${label}</text><text class="ringd-${cls}n" x="${half}" y="${y}" text-anchor="end" font-size="58"></text></g>`
  const stat = (label, cls, y) => `<text x="${-W / 2 + 45}" y="${top + y}" font-size="52" style="fill:#ffe04a">${label}</text><text class="${cls}" x="${-W / 2 + 390}" y="${top + y}" text-anchor="end" font-size="52"></text>`

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <style>.ringd text { paint-order: stroke; stroke: #10205c; stroke-width: 10px; stroke-linejoin: round; font-style: italic; }</style>
      <defs>
        <pattern id="ringd-check" width="140" height="140" patternUnits="userSpaceOnUse"><path d="M0 0H140V140H0Z" fill="#e8923a"/><path d="M0 0H70V70H0ZM70 70H140V140H70Z" fill="#8f4312"/><path d="M0 0H70V12H0ZM70 70H140V82H70Z" fill="#b8622a"/></pattern>
        <pattern id="ringd-grass" width="56" height="64" patternUnits="userSpaceOnUse"><path d="M0 0H56V26L42 58 28 26 14 58 0 26Z" fill="#0f8a2e"/><path d="M0 0H56V16L42 42 28 16 14 42 0 16Z" fill="#4fe04a"/></pattern>
        <linearGradient id="ringd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f5cf0"/><stop offset="1" stop-color="#8fd8ff"/></linearGradient>
      </defs>
      <g class="ringd">
      <g transform="scale(${zoom})">
      <path d="M${-span} ${sky}H${span}V0H${-span}Z" fill="url(#ringd-sky)"/>
      <g class="ringd-far">
        ${every(Math.ceil(span / 330) + 3, (i) => `<g transform="translate(${-span / 2 + i * 330} ${sky * (0.62 + (i % 3) * 0.13)})" fill="#fff"><rect width="230" height="30" rx="15"/><rect x="40" y="-24" width="130" height="34" rx="17"/><rect x="60" y="22" width="210" height="22" rx="11" opacity=".7"/></g>`)}
        ${every(Math.ceil(span / 240) + 4, (i) => `<path d="M${-span / 2 - 160 + i * 240}-170L${-span / 2 + i * 240} ${-330 - (i % 3) * 70} ${-span / 2 + 160 + i * 240}-170Z" fill="${i % 2 ? '#3a8f8a' : '#2f7a9a'}"/><path d="M${-span / 2 - 34 + i * 240} ${-296 - (i % 3) * 70}L${-span / 2 + i * 240} ${-330 - (i % 3) * 70} ${-span / 2 + 34 + i * 240} ${-296 - (i % 3) * 70}Z" fill="#d6f4ff"/>`)}
      </g>
      <path d="M${-span}-175H${span}V0H${-span}Z" fill="#1c63e8"/>
      <g class="ringd-sea" stroke="#9fe4ff" stroke-width="8" stroke-linecap="round">${every(wide ? 90 : 48, (i) => `<path d="M${-span / 2 + ((i * 197) % (span + 2140))} ${-155 + (i % 5) * 32}h${40 + (i % 4) * 26}"/>`)}</g>
      <g class="ringd-near">
        ${every(Math.ceil((span + end) / 760), (i) => palm(-span / 2 + 130 + i * 760, 360 + (i % 3) * 70))}
        ${every(Math.ceil((span + end) / 560), (i) => flower(-span / 2 + 420 + i * 560))}
        <circle cx="${loopX}" cy="${-R}" r="${R + 52}" fill="none" stroke="url(#ringd-check)" stroke-width="104"/>
        <circle cx="${loopX}" cy="${-R}" r="${R + 8}" fill="none" stroke="#0f8a2e" stroke-width="26"/><circle cx="${loopX}" cy="${-R}" r="${R + 4}" fill="none" stroke="#4fe04a" stroke-width="12"/>
        <path d="M${-span} 0H${end + span}V${H}H${-span}Z" fill="url(#ringd-check)"/><path d="M${-span} 0H${end + span}V60H${-span}Z" fill="url(#ringd-grass)"/>
        ${every(RINGS, (i) => ring(ringX(i) + 40, -150, i))}
      </g>
      <g class="ringd-runner"><g class="ringd-loop"><image href="/images/sonic.gif" x="-300" y="-334" width="555" height="416"/></g></g>
      </g>
      <g class="ringd-hud">${stat('SCORE', 'ringd-points', 75)}${stat('TIME', 'ringd-clock', 140)}${stat('RINGS', 'ringd-rings', 205)}</g>
      <g class="ringd-card">
        <g class="ringd-blob"><circle cx="${wide ? 330 : 190}" cy="${middle - 190}" r="${wide ? 230 : 210}" fill="#ffd21f" stroke="#10205c" stroke-width="14"/></g>
        <g class="ringd-band"><path d="M${-W / 2 - 30} ${middle - 150}H${W / 2 + 30}V${middle - 40}H${-W / 2 - 30}Z" fill="#e8203a" stroke="#10205c" stroke-width="12"/></g>
        <g class="ringd-line1"><text class="ringd-name" x="0" y="${middle - 185}" text-anchor="middle" font-size="${fitSize(name, 128, W * 0.76)}" style="fill:#ffe04a"></text></g>
        <g class="ringd-line2"><text x="0" y="${middle - 68}" text-anchor="middle" font-size="${wide ? 84 : 58}">GOT THROUGH STAND-UP</text></g>
        ${score('time', 'TIME BONUS', middle + 65)}${score('ring', 'RING BONUS', middle + 145)}${score('talk', 'NO FOLLOW-UPS', middle + 225)}
      </g>
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${top} ${W} ${H}`)
  write('.ringd-name', name)

  // The ground stops while he goes round the loop, then carries on.
  const world = (selector, share) =>
    move(selector, [{ transform: 'none' }, { transform: `translateX(${-loopX * share}px)`, offset: LOOP / EXIT }, { transform: `translateX(${-loopX * share}px)`, offset: (LOOP + LOOP_MS) / EXIT }, { transform: `translateX(${-end * share}px)` }], { ms: EXIT, easing: 'linear' })
  world('.ringd-near', 1)
  world('.ringd-sea', 0.2)
  world('.ringd-far', 0.07)
  move('.ringd-runner', [{ transform: `translateX(${-span}px)` }, { transform: 'none' }], { ms: 550 })
  move('.ringd-loop', [{ transform: `translateY(${-R}px) rotate(0deg) translateY(${R}px)` }, { transform: `translateY(${-R}px) rotate(-360deg) translateY(${R}px)` }], { ms: LOOP_MS, at: LOOP, easing: 'cubic-bezier(.35,.1,.65,.9)', fill: 'none' })
  move('.ringd-runner', [{ transform: 'none' }, { transform: `translateX(${span}px)` }], { ms: 380, at: EXIT - 100, easing: 'ease-in', fill: 'forwards' })
  root.querySelectorAll('.ringd-spin').forEach((el, i) => el.classList.add(`ringd-s${i}`))

  const status = (points, rings) => {
    write('.ringd-points', String(points))
    write('.ringd-rings', String(rings))
  }
  status(0, 0)
  for (let t = 0; t <= 19; t++) later(() => write('.ringd-clock', `0:${String(t).padStart(2, '0')}`), (t * EXIT) / 19)
  for (let i = 0; i < RINGS; i++) {
    const at = FIRST_RING + i * RING_MS
    move(`.ringd-s${i}`, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.12)' }], { ms: 190, repeat: 12, alternate: true, easing: 'ease-in-out' })
    move(`.ringd-r${i}`, [{ opacity: 1 }, { opacity: 0 }], { ms: 1, at })
    later(() => {
      status((i + 1) * 100, i + 1)
      // The sample is most of a second long, so only the first and last rings get it.
      if (i % (RINGS - 1) === 0) playSample('/sounds/sonic-ring.mp3')
    }, at)
  }
  later(() => playWhoosh(0.7), LOOP)
  later(() => playWhoosh(0.4), EXIT - 100)

  move('.ringd-hud', [{ opacity: 1 }, { opacity: 0 }], { ms: 150, at: CARD })
  // The card comes in from both sides, a piece at a time.
  const slide = (selector, from, at) => move(selector, [{ transform: `translateX(${from * W * 1.2}px)` }, { transform: 'none' }], { ms: 320, at, easing: 'cubic-bezier(.1,.7,.3,1)' })
  slide('.ringd-blob', 1, CARD)
  slide('.ringd-band', -1, CARD + 60)
  slide('.ringd-line1', -1, CARD + 140)
  slide('.ringd-line2', 1, CARD + 220)
  ;['time', 'ring', 'talk'].forEach((row, i) => slide(`.ringd-${row}`, i % 2 ? -1 : 1, CARD + 300 + i * 80))
  const totals = { time: 50000, ring: RINGS * 100, talk: 10000 }
  for (let step = 0; step <= 12; step++)
    later(() => {
      for (const [row, total] of Object.entries(totals)) write(`.ringd-${row}n`, String(Math.round((total * step) / 1200) * 100))
      if (step % 3 === 0 && step < 12) playCountdownBlip()
      if (step === 12) playChaChing()
    }, step ? TALLY + step * 50 : 0)
}
