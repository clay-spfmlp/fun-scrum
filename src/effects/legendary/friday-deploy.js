// The Magic Word: a 1993 computer refuses, a smug figure wags his finger, and good manners win.
// The team supplied the picture and the sound; both play as they are.
import { fireworksBurst, screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playErrorChord, playFanfare, playSample, playTypewriter } from '../sound'

const FIGURE = '/images/magic-word.webp'
const VOICE = '/sounds/magic-word.mp3'

export const duration = 7500
export const assets = [FIGURE, VOICE]
export const stage = '#0d1626'

const [DENIED, NAG, PLEASE, GRANTED] = [1050, 1750, 4500, 5500]
// The loud syllables in the clip, in ms from its start: a window opens on each.
const HITS = [100, 380, 660, 1550, 1800, 2200]
const NAGGING = "YOU DIDN'T SAY THE MAGIC WORD!"
const GREETING = ['STAND-UP SECURITY SYSTEM', 'VERSION 4.0.5, 1993', '', 'COFFEE MACHINE.... ONLINE', 'RAPTOR FENCE...... ONLINE', 'STAND-UP.......... LOCKED', '']

const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
// Looks random, but is the same every time.
const scatter = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1

// The outline of a picture tube: every side bows out a little.
const tube = ({ x, y, w, h }, r = 46, bow = 13) =>
  `M${x + r} ${y}Q${x + w / 2} ${y - bow} ${x + w - r} ${y}Q${x + w} ${y} ${x + w} ${y + r}Q${x + w + bow} ${y + h / 2} ${x + w} ${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}Q${x + w / 2} ${y + h + bow} ${x + r} ${y + h}Q${x} ${y + h} ${x} ${y + h - r}Q${x - bow} ${y + h / 2} ${x} ${y + r}Q${x} ${y} ${x + r} ${y}Z`

const LIGHTS = ['#39ff7a', '#ffc53d', '#39ff7a', '#4dd8ff', '#ff5a4d']
const rack = (x, height, n) => `<g transform="translate(${x})">
  <path d="M4-20H226V${height}H4Z" fill="#1c2940"/><path d="M4-20H14V${height}H4ZM216-20H226V${height}H216Z" fill="#34476a"/>
  ${times(Math.ceil(height / 62), (i) => {
    const y = i * 62
    // One reel-to-reel tape drive in each rack, among the plain units.
    if (i % 8 === (n * 3 + 2) % 8)
      return `<path d="M20 ${y + 4}H210V${y + 120}H20Z" fill="#46597d"/>${[70, 160].map((cx) => `<circle cx="${cx}" cy="${y + 62}" r="41" fill="#0c1322"/><g transform="translate(${cx} ${y + 62})"><g class="magic-reel"><circle r="36" fill="#a9b8d3"/><path d="M0-28a11 11 0 1 1-.1 0ZM22 4a11 11 0 1 1-.1 0ZM-22 4a11 11 0 1 1-.1 0Z" fill="#22304c"/></g><circle r="6" fill="#e9effa"/></g>`).join('')}`
    if (i % 8 === (n * 3 + 3) % 8) return ''
    return `<path d="M20 ${y + 4}H210V${y + 56}H20Z" fill="#101a2c"/><path d="M116 ${y + 16}H200M116 ${y + 26}H200M116 ${y + 36}H200M116 ${y + 46}H200" stroke="#2b3c5c" stroke-width="4"/>
      ${times(6, (k) => {
        const seed = n * 50 + i * 7 + k
        return scatter(seed) < 0.2 ? '' : `<rect class="magic-led${seed % 4}" x="${32 + (k % 3) * 25}" y="${y + 17 + Math.floor(k / 3) * 18}" width="15" height="9" rx="2" fill="${LIGHTS[Math.floor(scatter(seed + 0.5) * 5)]}"/>`
      })}`
  })}</g>`

const can = (x, y, body, label) => `<g transform="translate(${x} ${y})">
  <ellipse cy="4" rx="58" ry="11" fill="#000" opacity=".4"/>${body}
  <path d="M-46-138H46V0Q0 14-46 0Z" fill="url(#magic-round)"/><ellipse cy="-138" rx="46" ry="11" fill="#dfe6ee"/><ellipse cy="-138" rx="37" ry="7" fill="#8d98a8"/>${label}</g>`
const soda = (x, y, color) =>
  can(x, y, `<path d="M-46-138H46V0Q0 14-46 0Z" fill="${color}"/><path d="M-46-46Q0-96 46-70V-40Q0-62-46-16Z" fill="#fff"/>`, '<path d="M-4-141q8-7 16 0" fill="none" stroke="#5b6675" stroke-width="4"/>')
// Nothing suspicious about a can of shaving cream.
const cream = (x, y) =>
  can(
    x,
    y,
    `<path d="M-46-138H46V0Q0 14-46 0Z" fill="#f5f7fb"/><path d="M-46-118 46-138V-112L-46-84ZM-46-34 46-62V-34L-46-4Z" fill="#d62839"/><path d="M-46-76 46-104V-88L-46-58Z" fill="#2456b8"/>`,
    '<path d="M-22-176H22V-140H-22Z" fill="#d62839"/><path d="M-22-176H-8V-140H-22Z" fill="#ff7a86"/>',
  )
const wrapper = (x, y, color, light, turn) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})"><ellipse cy="20" rx="66" ry="10" fill="#000" opacity=".35"/><path d="M-60 6-44-22-20-14-4-38 22-24 48-30 62 0 44 20 10 14-22 24-46 18Z" fill="${color}"/><path d="M-44-22-20-14-26 8-60 6ZM-4-38 22-24 8-4-20-14ZM48-30 62 0 34 0 22-24Z" fill="${light}"/><path d="M-26 8 8-4 10 14-22 24ZM34 0 44 20 10 14 8-4Z" fill="#000" opacity=".22"/></g>`

const keyboard = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
  <path d="M-300 104H300L306 122H-306Z" fill="#6f6a58"/><path d="M-270 0H270L300 104H-300Z" fill="#d9d2bd"/>
  ${times(4, (r) => {
    const [y0, half] = [9 + r * 23, 256 + r * 7]
    const step = (half * 2) / 15
    if (r === 3) return `<path d="M${-half} ${y0}H${-half + step * 3}v17H${-half}ZM${-half + step * 3.4} ${y0}H${half - step * 3.4}v17H${-half + step * 3.4}ZM${half - step * 3} ${y0}H${half}v17H${half - step * 3}Z" fill="#f7f2e2"/>`
    return times(15, (k) => `<path d="M${-half + k * step + 2} ${y0}h${step - 5}v17h${5 - step}Z" fill="${k === 0 || k === 14 ? '#b3ab95' : '#f7f2e2'}"/>`)
  })}</g>`

export function run(container, { winner } = {}) {
  const name = winner ?? 'SOMEBODY'
  const wide = window.innerWidth > window.innerHeight
  // A tall screen has room for a long name on two lines, which keeps it large.
  const words = name.split(/\s+/)
  const names = !wide && name.length > 12 && words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)] : [name]
  const W = stageWidth()
  const H = (W * window.innerHeight) / window.innerWidth
  const desk = wide ? H - 112 : H - 262
  // The case, and the glass in it.
  const caseW = Math.min(W - 472, 1500)
  const box = wide ? { x: (W - caseW) / 2, y: 74, w: caseW, h: desk - 100 } : { x: 14, y: 190, w: 832, h: desk - 206 }
  const rim = wide ? 58 : 46
  const glass = { x: box.x + rim, y: box.y + rim - 6, w: box.w - rim * 2, h: box.h - rim * 2 - 16 }
  const [cx, cy] = [glass.x + glass.w / 2, glass.y + glass.h / 2]
  const font = Math.min(52, (glass.w * 0.93) / (NAGGING.length * 0.602))
  const line = font * 1.26
  const rows = Math.floor((glass.h - 44) / line)

  // Each window: middle (as a share of the glass), and width. The last is too big for the monitor.
  const spots = wide
    ? [[0.3, 0.5, 440], [0.72, 0.3, 330], [0.8, 0.72, 330], [0.13, 0.3, 300], [0.52, 0.72, 330], [0.5, 0.5, 800]]
    : [[0.5, 0.42, 600], [0.27, 0.16, 370], [0.7, 0.8, 440], [0.24, 0.72, 360], [0.76, 0.18, 380], [0.5, 0.45, 856]]
  const popup = ([px, py, w], i) => {
    const big = i === spots.length - 1
    const bar = big ? 62 : 44
    const picture = (w - 20) * (wide && big ? 0.84 : 1)
    const h = bar + picture * (385 / 372) + (big ? 86 : 10)
    return `<g transform="translate(${glass.x + glass.w * px} ${big ? Math.max(h / 2 + 10, cy) : glass.y + glass.h * py})"><g class="magic-win${i}">
      <rect x="${-w / 2 + 16}" y="${-h / 2 + 18}" width="${w}" height="${h}" fill="#000" opacity=".45"/>
      <path d="M${-w / 2} ${-h / 2}h${w}v${h}h${-w}Z" fill="#c9ccd3"/><path d="M${-w / 2} ${h / 2}v${-h}h${w}l-6 6H${-w / 2 + 6}V${h / 2 - 6}Z" fill="#fff"/><path d="M${w / 2} ${-h / 2}v${h}h${-w}l6-6H${w / 2 - 6}V${-h / 2 + 6}Z" fill="#6c7078"/>
      <rect x="${-w / 2 + 9}" y="${-h / 2 + 9}" width="${w - 18}" height="${bar - 8}" fill="#10218b"/>
      <text x="${-w / 2 + 24}" y="${-h / 2 + bar * 0.74}" font-size="${bar * 0.6}">AH AH AH!</text>
      <g transform="translate(${w / 2 - bar * 0.62} ${-h / 2 + bar / 2 + 5}) scale(${bar / 44})"><rect x="-15" y="-14" width="30" height="28" fill="#c9ccd3"/><path d="M-7-7 7 7M7-7-7 7" stroke="#111" stroke-width="5"/></g>
      <rect x="${-w / 2 + 9}" y="${-h / 2 + bar + 4}" width="${w - 18}" height="${picture * (385 / 372) - 2}" fill="${['#0a7f82', '#5a2a86', '#0a7f82', '#8a5a12', '#27468f', '#0a7f82'][i]}"/>
      <image href="${FIGURE}" x="${-picture / 2}" y="${-h / 2 + bar + 2}" width="${picture}" height="${picture * (385 / 372)}"/>
      ${big ? `<text y="${h / 2 - 28}" font-size="${(w - 50) / (NAGGING.length * 0.68)}" text-anchor="middle" style="fill:#c1121f">${NAGGING}</text>` : ''}
    </g></g>`
  }

  const lamp = wide ? [150, 372, `M96 ${desk + 6} 42 560 128 330`] : [196, 66, 'M-30 170 60 20 170 34']
  const beacon = wide ? box.x + box.w - 244 : 500
  const note = wide ? [box.x + box.w - 128, 26] : [658, 128]
  const cover = 'M-1700-1700H1700V1700H-1700Z'

  const { root, move } = scene(container, {
    duration,
    background: stage,
    svg: `
      <style>.magic-row{font-family:'Courier New',ui-monospace,monospace!important;white-space:pre}.magic-reel,.magic-beams{transform-origin:0 0}
        ${[0, 1, 2, 3, 4, 5].map((i) => `.magic-win${i}`).join(',')}{transform-origin:0 0;opacity:0}.magic-center{transform-box:fill-box;transform-origin:center}</style>
      <defs>
        <clipPath id="magic-glass"><path d="${tube(glass)}"/></clipPath>
        <pattern id="magic-scan" width="8" height="7" patternUnits="userSpaceOnUse"><path d="M0 0H8V2.6H0Z" fill="#000" opacity=".34"/></pattern>
        <radialGradient id="magic-tube" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#0d4a2c"/><stop offset=".6" stop-color="#052616"/><stop offset="1" stop-color="#010c07"/></radialGradient>
        <radialGradient id="magic-hot" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#6d0f17"/><stop offset="1" stop-color="#1b0206"/></radialGradient>
        <radialGradient id="magic-win" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#17a354"/><stop offset="1" stop-color="#04381d"/></radialGradient>
        <radialGradient id="magic-edge" cx=".5" cy=".5" r=".72"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
        <radialGradient id="magic-red"><stop offset="0" stop-color="#e00020" stop-opacity=".4"/><stop offset="1" stop-color="#8c0016" stop-opacity=".62"/></radialGradient>
        <radialGradient id="magic-warm"><stop offset="0" stop-color="#ffd58a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
        <radialGradient id="magic-spill"><stop offset="0" stop-color="#5dffa0" stop-opacity=".55"/><stop offset="1" stop-color="#5dffa0" stop-opacity="0"/></radialGradient>
        <linearGradient id="magic-beam"><stop offset="0" stop-color="#ff5a5a" stop-opacity=".75"/><stop offset="1" stop-color="#ff2a3c" stop-opacity="0"/></linearGradient>
        <linearGradient id="magic-case" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ece5d0"/><stop offset="1" stop-color="#a89f87"/></linearGradient>
        <linearGradient id="magic-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a34"/><stop offset="1" stop-color="#3f2516"/></linearGradient>
        <linearGradient id="magic-round"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".3" stop-color="#fff" stop-opacity=".35"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
      </defs>
      <path d="M-200-200H${W + 200}V${H + 200}H-200Z" fill="#0d1626"/>
      ${times(wide ? Math.ceil(W / 230) : 4, (i) => rack(-6 + i * 230 - (wide ? 0 : 20), desk, i))}
      <circle cx="${lamp[0] + 40}" cy="${lamp[1] + 70}" r="${wide ? 420 : 330}" fill="url(#magic-warm)"/>
      <path d="M-200 ${desk}H${W + 200}V${H + 200}H-200Z" fill="url(#magic-wood)"/><path d="M-200 ${desk}H${W + 200}v9H-200Z" fill="#c58d56"/>
      <path d="${lamp[2]}" fill="none" stroke="#e0a52c" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>
      ${wide ? `<path d="M30 ${desk + 24}q66-44 132 0Z" fill="#b57d14"/>` : ''}
      <path d="M${cx - 170} ${desk - 34}H${cx + 170}L${cx + 230} ${desk + 22}H${cx - 230}Z" fill="#7d765f"/>
      <rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="58" fill="url(#magic-case)"/><rect x="${box.x + 5}" y="${box.y + 5}" width="${box.w - 10}" height="${box.h - 10}" rx="54" fill="none" stroke="#fffaf0" stroke-width="5" opacity=".6"/>
      <path d="${tube({ x: glass.x - 20, y: glass.y - 20, w: glass.w + 40, h: glass.h + 40 }, 62)}" fill="#4a4537"/>
      <circle cx="${box.x + box.w - 76}" cy="${box.y + box.h - 25}" r="9" fill="#39ff7a"/><path d="M${box.x + box.w - 190} ${box.y + box.h - 25}h84" stroke="#7d765f" stroke-width="10" stroke-linecap="round"/>
      <text x="${cx}" y="${box.y + box.h - 16}" font-size="26" text-anchor="middle" letter-spacing="5" style="fill:#6b6450">MANNERS 486</text>
      <ellipse class="magic-pool" cx="${cx}" cy="${desk + 40}" rx="${W * 0.42}" ry="90" fill="url(#magic-spill)"/>
      ${keyboard(cx, wide ? desk + 14 : desk + 62, wide ? 0.78 : 0.94)}
      ${
        wide
          ? soda(W - 176, desk + 34, '#d62839') + cream(W - 60, desk + 46) + soda(226, desk + 60, '#2456b8') + wrapper(W - 310, desk + 62, '#e8a21c', '#ffd45e', -8) + wrapper(376, desk + 64, '#7b3fc4', '#b98bf0', 10)
          : soda(74, desk + 66, '#d62839') + cream(784, desk + 74) + wrapper(150, desk + 214, '#e8a21c', '#ffd45e', -8) + wrapper(706, desk + 220, '#7b3fc4', '#b98bf0', 12)
      }
      <g transform="translate(${beacon} ${box.y + 4})"><g class="magic-alarm"><g class="magic-beams"><path d="M0-46 1500-330V230Z" fill="url(#magic-beam)"/><path d="M0-46 1500-330V230Z" fill="url(#magic-beam)" transform="rotate(180 0 -46)"/></g></g>
        <path d="M-44-18Q-44-92 0-92T44-18Z" fill="#a3142a"/><path class="magic-alarm" d="M-44-18Q-44-92 0-92T44-18Z" fill="#ff6a5e"/><path d="M-28-30Q-28-74-6-80" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/><rect x="-58" y="-20" width="116" height="24" rx="6" fill="#39465e"/></g>
      <g transform="translate(${lamp[0]} ${lamp[1]}) rotate(${wide ? -14 : -8})"><path d="M-30-52H30L82 36H-82Z" fill="#ffc53d"/><path d="M8-52H30L82 36H34Z" fill="#c98a12"/><ellipse cy="36" rx="82" ry="17" fill="#fff6d6"/></g>
      <g class="magic-alarm"><path class="magic-pulse" d="${cover}" transform="translate(${W / 2} ${H / 2})" fill="url(#magic-red)"/></g>
      <path class="magic-good" d="${cover}" transform="translate(${W / 2} ${H / 2})" fill="#2bff88" opacity="0"/>
      <g clip-path="url(#magic-glass)">
        <path d="${tube(glass)}" fill="url(#magic-tube)"/><path class="magic-hot" d="${tube(glass)}" fill="url(#magic-hot)" opacity="0"/>
        ${times(rows, (i) => `<text class="magic-row" x="${cx - glass.w * 0.465}" y="${glass.y + 34 + line * (i + 0.72)}" font-size="${font}" style="fill:#4dff8e"></text>`)}
        ${spots.slice(0, -1).map(popup).join('')}
        <g class="magic-end" opacity="0"><path d="${tube(glass)}" fill="url(#magic-win)"/>
          ${wide ? '' : `<g transform="translate(${cx} ${glass.y + 190}) scale(1.35)"><path class="magic-shackle" d="M-52 60V-46a52 52 0 0 1 104 0V60" fill="none" stroke="#e9effa" stroke-width="22"/><rect x="-84" y="-6" width="168" height="126" rx="18" fill="#ffd166"/><path d="M0 34a18 18 0 0 1 10 33l6 28H-16l6-28A18 18 0 0 1 0 34Z" fill="#5a3b00"/></g>`}
          <g class="magic-access magic-center">${
            wide
              ? `<text x="${cx}" y="${glass.y + glass.h * 0.28}" font-size="108" text-anchor="middle" style="fill:#eafff2">ACCESS GRANTED</text>`
              : ['ACCESS', 'GRANTED'].map((word, i) => `<text x="${cx}" y="${glass.y + 520 + i * 140}" font-size="146" text-anchor="middle" style="fill:#eafff2">${word}</text>`).join('')
          }</g>
          <g class="magic-who magic-center">${names.map((_, i) => `<text class="magic-name shout" x="${cx}" y="${glass.y + glass.h * (wide ? 0.61 : names.length > 1 ? 0.715 + i * 0.092 : 0.79)}" font-size="${Math.min(...names.map((part) => fitSize(part, wide ? 170 : 150, glass.w * 0.98)))}" text-anchor="middle"></text>`).join('')}
            <text x="${cx}" y="${glass.y + glass.h * (wide ? 0.86 : 0.925)}" font-size="${wide ? 98 : 96}" text-anchor="middle" style="fill:#fff">SAID PLEASE</text></g>
        </g>
        <path d="${tube(glass)}" fill="url(#magic-scan)"/><path class="magic-roll" d="M${glass.x - 20} ${glass.y - 170}h${glass.w + 40}v150h${-glass.w - 40}Z" fill="#fff" opacity=".07"/>
        <path d="${tube(glass)}" fill="url(#magic-edge)"/>
      </g>
      <path d="M${glass.x + 34} ${glass.y + glass.h * 0.42}Q${glass.x + 26} ${glass.y + 28} ${glass.x + glass.w * 0.5} ${glass.y + 22}Q${glass.x + 130} ${glass.y + 80} ${glass.x + 34} ${glass.y + glass.h * 0.42}Z" fill="#fff" opacity=".1"/>
      <g transform="translate(${note}) rotate(5)"><path d="M6 8H176V160H6Z" fill="#000" opacity=".3"/><path d="M0 0H170V126L144 152H0Z" fill="#ffe066"/><path d="M170 126 144 152V126Z" fill="#c9a62a"/><text x="85" y="62" font-size="46" text-anchor="middle" style="fill:#3a3200">HINT:</text><text x="83" y="112" font-size="40" text-anchor="middle" style="fill:#c1121f">be nice</text></g>
      ${popup(spots.at(-1), spots.length - 1)}`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  root.querySelectorAll('.magic-name').forEach((el, i) => { el.textContent = names[i] })
  // The room is lit from the first frame; only the end fades.
  root.getAnimations()[0]?.cancel()
  root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: duration - 260, fill: 'forwards' })

  // --- The terminal
  const rowEls = [...root.querySelectorAll('.magic-row')]
  let lines = [...GREETING]
  const show = () => {
    const seen = lines.slice(-rows)
    rowEls.forEach((el, i) => {
      const text = seen[i] ?? ''
      if (el.textContent !== text) el.textContent = text
      el.style.fill = text === NAGGING || text.includes('DENIED') ? '#ff6b5e' : '#4dff8e'
    })
  }
  const say = (text, at) => later(() => { lines.push(text); show() }, at)
  const type = (text, at, ms) => [...text].forEach((c, i) => later(() => {
    if (i === 0) lines.push('')
    lines[lines.length - 1] += c
    show()
  }, at + i * ms))
  show()
  type('> access stand-up', 120, 44)
  say('access: PERMISSION DENIED', DENIED)
  say('....and....', DENIED + 350)
  for (let at = NAG; at < PLEASE - 100; at += 85) say(NAGGING, at)
  later(() => { lines = [...GREETING] }, PLEASE)
  type('> access stand-up --please', PLEASE, 28)

  // --- The room
  ;[430, 610, 370, 790].forEach((ms, i) => move(`.magic-led${i}`, [{ opacity: 1 }, { opacity: 0.15 }], { ms, repeat: Math.ceil(duration / ms), alternate: true, easing: 'steps(2, jump-none)' }))
  move('.magic-reel', [{ transform: 'rotate(0deg)' }, { transform: 'rotate(1080deg)' }], { ms: duration, easing: 'linear' })
  move('.magic-roll', [{ transform: 'translateY(0)' }, { transform: `translateY(${glass.h + 200}px)` }], { ms: 2500, repeat: 3, easing: 'linear' })
  for (const [part, on] of [['.magic-alarm', 1], ['.magic-hot', 1]]) {
    move(part, [{ opacity: 0 }, { opacity: on }], { ms: 120, at: DENIED })
    move(part, [{ opacity: on }, { opacity: 0 }], { ms: 160, at: PLEASE, fill: 'forwards' })
  }
  move('.magic-pool', [{ opacity: 1 }, { opacity: 0 }], { ms: 120, at: DENIED })
  move('.magic-pool', [{ opacity: 0 }, { opacity: 1 }], { ms: 160, at: PLEASE, fill: 'forwards' })
  move('.magic-beams', [{ transform: 'translateY(-46px) rotate(0deg) translateY(46px)' }, { transform: 'translateY(-46px) rotate(360deg) translateY(46px)' }], { ms: 1500, at: DENIED, repeat: 3, easing: 'linear' })
  // A slow swell, under one a second, so it lights the room without strobing.
  move('.magic-pulse', [{ opacity: 1 }, { opacity: 0.3 }], { ms: 575, at: DENIED, repeat: 6, alternate: true, easing: 'ease-in-out' })

  // --- The windows, on the beat of the clip, and shut again as it ends
  HITS.forEach((hit, i) => {
    move(`.magic-win${i}`, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)' }], { ms: i === 5 ? 260 : 170, at: NAG + hit, easing: 'cubic-bezier(.2,1.5,.4,1)' })
    move(`.magic-win${i}`, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1,.02)' }], { ms: 110, at: PLEASE - 60 + (5 - i) * 24, fill: 'forwards' })
  })

  move('.magic-end', [{ opacity: 0 }, { opacity: 1 }], { ms: 120, at: GRANTED })
  move('.magic-good', [{ opacity: 0 }, { opacity: 0.2 }], { ms: 300, at: GRANTED })
  move('.magic-access', [{ opacity: 0, transform: 'scale(1.8)' }, { opacity: 1, transform: 'none' }], { ms: 220, at: GRANTED })
  move('.magic-shackle', [{ transform: 'none' }, { transform: 'translateY(-34px)' }], { ms: 200, at: GRANTED + 200, easing: 'cubic-bezier(.2,1.8,.4,1)' })
  move('.magic-who', [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { ms: 280, at: GRANTED + 260, easing: 'cubic-bezier(.2,1.5,.4,1)' })

  later(() => playTypewriter(0.75), 120)
  later(() => {
    playErrorChord()
    screenShake(container, { duration: 350 })
  }, DENIED)
  later(() => playSample(VOICE, { volume: 1.2 }), NAG)
  later(() => playTypewriter(0.75), PLEASE)
  later(() => {
    playFanfare()
    fireworksBurst({ colors: ['#39ff7a', '#ffd166', '#ffffff'] })
  }, GRANTED)
}
