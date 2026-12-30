// Rick Rolled: a boring Common turns up, the drums knock it apart, and it was him all along.
import { flash, screenShake } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playPop, playSample } from '../sound'

const RICK = '/images/rick-roll.webp'
const SONG = '/sounds/rickroll.mp3'

// Measured from the clip: a drum fill of eight hits, then the band, with a beat every 531 ms.
const SONG_AT = 1350
const FILL = [170, 575, 710, 850, 1110, 1240, 1375]
const DROP = SONG_AT + 1500
const BEAT = 531

export const duration = 6900
export const assets = [RICK, SONG]
export const stage = 'black'

const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const scatter = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1

// The first is the wheel's real winner card, line for line (App.css is not there on the test page,
// so the look is copied). The other is for the people who have been here before.
const FAKES = [
  `<div class="rk-fake rk-card">
    <p>NEXT UP</p><h2 class="rk-who"></h2>
    <div class="rk-badge">COMMON<i>+1</i></div>
    <p class="rk-tag">Rubber Duck Debug</p>
    <b class="rk-go">Start turn</b>
    <div class="rk-pills"><span>Come back to me</span><span>Not here</span></div>
    <p>Skipped turns score no points.</p>
  </div>`,
  `<div class="rk-fake rk-slide">
    <p>Q3 VELOCITY REVIEW</p><h2>Story points, by story point</h2>
    <svg viewBox="0 0 600 250">
      ${times(4, (i) => `<path d="M0 ${20 + i * 60}h600" stroke="#dfe3ea" stroke-width="2"/>`)}
      ${times(8, (i) => `<rect x="${18 + i * 73}" y="${200 - 150 * (0.5 + scatter(i + 3) * 0.4)}" width="48" height="${150 * (0.5 + scatter(i + 3) * 0.4)}" fill="${i === 7 ? '#3b6fd4' : '#a9b8d4'}"/>
      <text x="${42 + i * 73}" y="234" text-anchor="middle">S${i + 17}</text>`)}
    </svg>
    <p class="rk-by">Presented by <span class="rk-who"></span></p>
    <p class="rk-page">Slide 1 of 94</p>
  </div>`,
]

const CSS = `
  .rk-bait { position: fixed; inset: 0; z-index: 43; display: flex; align-items: center; justify-content: center; }
  .rk-fake { width: min(88vw, 440px); padding: 36px 30px; text-align: center; border-radius: 20px; transform-origin: 50% 100%; }
  .rk-fake p { margin: 0; font-size: 13px; color: var(--text-dim); }
  .rk-fake h2 { margin: 8px 0 14px; line-height: 1.15; overflow-wrap: anywhere; }
  .rk-card { color: var(--text); background: linear-gradient(150deg, #232328, #101014); border: 1px solid #444; box-shadow: 0 20px 60px #0008; }
  .rk-card h2 { font-size: 48px; color: var(--accent); }
  .rk-card p:first-child { letter-spacing: 1.5px; }
  .rk-badge { display: inline-flex; gap: 10px; margin: 4px 0 10px; padding: 5px 16px; border: 2px solid var(--tier-common); border-radius: 99px; color: var(--tier-common); background: #a8a4c829; font-size: 14px; font-weight: 800; letter-spacing: 1.5px; }
  .rk-badge i { padding-left: 10px; border-left: 1px solid #a8a4c880; font-style: normal; }
  .rk-card .rk-tag { margin-bottom: 20px; font-size: 14px; }
  .rk-go { display: inline-block; padding: 10px 28px; border-radius: 99px; background: var(--accent); color: #1b1b2f; font-size: 16px; }
  .rk-pills { display: flex; justify-content: center; gap: 10px; margin: 18px 0 8px; font-size: 14px; }
  .rk-pills span { padding: 6px 14px; border: 1px solid #fff4; border-radius: 99px; }
  .rk-slide { width: min(94vw, 900px); padding: 30px 5%; border-radius: 4px; background: #fff; text-align: left; font-family: Calibri, Arial, sans-serif; }
  .rk-slide p { color: #6b7484; font-size: 17px; }
  .rk-slide h2 { color: #22304a; font-size: clamp(26px, 4vw, 44px); }
  .rk-slide svg { width: 100%; }
  .rk-slide text { fill: #6b7484; font: 17px Arial; }
  .rk-slide .rk-by { margin-top: 12px; color: #22304a; }
  .rk-slide .rk-page { text-align: right; font-size: 13px; }
  /* The clip has an empty strip along its bottom edge. */
  .rk-man { position: absolute; bottom: -4vh; }
  .rk-man img { display: block; width: 100%; height: 100%; }
  .rk-shadow img { filter: brightness(0); }
  .rk-layer { position: absolute; inset: 0; }
  .rk-lights { overflow: hidden; }
  .rk-beam { position: absolute; top: 0; width: 34vh; height: 92vh; margin-left: -17vh; transform-origin: 50% 0; clip-path: polygon(46% 0, 54% 0, 100% 100%, 0 100%); will-change: transform; }
  .rk-beam0 { background: linear-gradient(#4fc3ffd9, #4fc3ff00); }
  .rk-beam1 { background: linear-gradient(#ff4fb8d9, #ff4fb800); }
  .rk-lamp { position: absolute; top: 0; width: min(9vh, 15vw); height: min(6vh, 10vw); translate: -50%; background: radial-gradient(50% 18% at 50% 88%, #fff 90%, #fff0), #1c1030; clip-path: polygon(18% 0, 82% 0, 100% 100%, 0 100%); }
  .rk-smoke { position: absolute; inset: 60% -12% -6%; background: radial-gradient(30% 45% at 15% 65%, #e6a8ff80, #0000), radial-gradient(34% 40% at 48% 80%, #ffb0e870, #0000), radial-gradient(30% 50% at 84% 62%, #b8a0ff80, #0000); will-change: transform; }
  .rk-lines { background: repeating-linear-gradient(#0000 0 3px, #0002 3px 5px); }
  .wheel-fx-scene .rk-neon { fill: #fff; stroke-linejoin: round; paint-order: stroke; font-style: italic; }`

// A glow made of strokes: a blur this size would drop frames.
const neon = (className, x, y, size, color, text = '') =>
  `<g class="${className}">${[[0.36, 0.2], [0.2, 0.45], [0.09, 1]]
    .map(([width, opacity]) => `<text class="rk-neon" x="${x}" y="${y}" text-anchor="middle" font-size="${size}" style="stroke:${color};stroke-width:${size * width};stroke-opacity:${opacity}">${text}</text>`)
    .join('')}</g>`

// An archway with a tall window behind it, light coming through the blinds.
const arch = (x, width, floor, color) => {
  const [half, top] = [width / 2, floor - width * 1.75]
  const shape = `M${x - half} ${floor}V${top + half}a${half} ${half} 0 0 1 ${width} 0V${floor}z`
  const stones = 13
  return `<path d="${shape}" fill="url(#rk-${color})"/>
    <clipPath id="rk-clip${x}"><path d="${shape}"/></clipPath>
    <g clip-path="url(#rk-clip${x})">
      ${times(Math.ceil((width * 1.75) / 30), (i) => `<path d="M${x - half} ${top + i * 30}h${width}v11h${-width}z" fill="#12082e" opacity=".5"/>`)}
      <path d="M${x} ${top}V${floor}M${x - half} ${top + half}h${width}" stroke="#12082e" stroke-width="12"/>
      <path d="M${x - half} ${floor}V${top + half}a${half} ${half} 0 0 1 ${half} ${-half}h30a${half} ${half} 0 0 0 ${-half} ${half}V${floor}z" fill="#0c0522" opacity=".6"/>
    </g>
    ${times(stones, (i) => `<rect x="${x - 17}" y="${top - 46}" width="${(Math.PI * (half + 20)) / stones - 5}" height="42" rx="3" fill="${['#8a3f6e', '#74325f', '#9a4a78'][i % 3]}" transform="rotate(${-90 + ((i + 0.5) * 180) / stones} ${x} ${top + half})"/>`)}
    ${[-1, 1].map((side) => times(Math.ceil((width * 1.25) / 40), (i) => `<rect x="${side < 0 ? x - half - 46 : x + half + 4}" y="${top + half + 2 + i * 40}" width="42" height="35" rx="3" fill="${['#74325f', '#8a3f6e', '#662a55'][i % 3]}"/>`)).join('')}`
}

function setting(w, h, narrow) {
  const floor = h * (narrow ? 0.66 : 0.7)
  const mid = w / 2
  const bricks = times(Math.ceil(floor / 40), (row) =>
    times(Math.ceil(w / 90) + 1, (i) => {
      const shade = scatter(row * 37 + i)
      return shade > 0.45 ? `<rect x="${i * 90 - (row % 2) * 45}" y="${row * 40}" width="85" height="35" rx="3" fill="${shade > 0.8 ? '#7a3468' : '#4a1e55'}"/>` : ''
    }),
  )
  const arches = narrow
    ? arch(150, 330, floor, 'blue') + arch(710, 330, floor, 'pink')
    : arch(230, 320, floor, 'blue') + arch(mid, 400, floor, 'pink') + arch(w - 230, 320, floor, 'blue')
  // Squares that get longer toward the viewer.
  const rows = 7
  const depth = (i) => floor + (h - floor) * (i / rows) ** 1.7
  const spread = (i) => 0.62 + 1.5 * (i / rows) ** 1.7
  const tiles = times(rows, (row) =>
    times(16, (i) => {
      if ((row + i) % 2) return ''
      const at = (col, line) => `${mid + (col - 8) * (narrow ? 130 : 170) * spread(line)} ${depth(line)}`
      return `<path d="M${at(i, row)}L${at(i + 1, row)}L${at(i + 1, row + 1)}L${at(i, row + 1)}z" fill="#f4d9ff"/>`
    }),
  )
  return `<defs>
      <linearGradient id="rk-blue" x2="0" y2="1"><stop stop-color="#d8f6ff"/><stop offset=".45" stop-color="#3fa9ff"/><stop offset="1" stop-color="#2a2fd0"/></linearGradient>
      <linearGradient id="rk-pink" x2="0" y2="1"><stop stop-color="#ffe3f4"/><stop offset=".45" stop-color="#ff5fc0"/><stop offset="1" stop-color="#9a1fb8"/></linearGradient>
      <linearGradient id="rk-floor" x2="0" y2="1"><stop stop-color="#2a0f4a" stop-opacity=".85"/><stop offset="1" stop-color="#2a0f4a" stop-opacity=".25"/></linearGradient>
      <radialGradient id="rk-dark" cy=".45" r=".75"><stop offset=".45" stop-color="#0a0320" stop-opacity="0"/><stop offset="1" stop-color="#0a0320" stop-opacity=".85"/></radialGradient>
    </defs>
    <rect width="${w}" height="${floor}" fill="#5c2660"/>${bricks}${arches}
    <rect y="${floor}" width="${w}" height="${h - floor}" fill="#1a0a33"/>${tiles}
    <rect y="${floor}" width="${w}" height="${h - floor}" fill="url(#rk-floor)"/>
    <rect y="${floor - 16}" width="${w}" height="20" fill="#2a0f3a"/>
    <rect width="${w}" height="${h}" fill="url(#rk-dark)"/>`
}

function bait(container, winner) {
  const root = document.createElement('div')
  root.className = 'rk-bait'
  root.setAttribute('aria-hidden', 'true')
  root.innerHTML = `${FAKES[Math.random() < 0.6 ? 0 : 1]}`
  root.querySelector('.rk-who').textContent = winner
  spawn(container, root, DROP + 300)
  const card = root.querySelector('.rk-fake')
  // The slide fills a big screen the way a shared one does; the card matches the real one.
  if (card.matches('.rk-slide')) card.style.zoom = Math.max(1, Math.min(window.innerWidth / 1150, window.innerHeight / 620))
  card.animate([{ opacity: 0, transform: 'translateY(14px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out', fill: 'both' })
  if (prefersReducedMotion()) return later(() => root.remove(), DROP)

  // Every drum knocks it a bit further, and the last one throws it out.
  const poses = ['rotate(-2deg)', 'rotate(3deg) scale(1.02)', 'rotate(-5deg)', 'rotate(6deg) scale(1.04)', 'translateY(20px) rotate(-10deg)', 'translateY(30px) rotate(12deg)', 'translateY(40px) rotate(-16deg)']
  FILL.forEach((at, i) =>
    later(() => {
      card.animate([{ transform: `${poses[i]} scale(1.07)` }, { transform: poses[i] }], { duration: 110, easing: 'ease-out', fill: 'forwards' })
    }, SONG_AT + at),
  )
  later(() => card.animate([{ transform: poses.at(-1) }, { transform: 'translate(70vw, -120vh) rotate(500deg) scale(.7)' }], { duration: 280, easing: 'ease-in', fill: 'forwards' }), DROP - 30)
}

export function run(container, { winner, names } = {}) {
  const name = winner ?? 'YOU'
  const narrow = window.innerHeight > window.innerWidth
  const [w, h] = narrow ? [860, Math.round((860 * window.innerHeight) / window.innerWidth)] : [stageWidth(), Math.round((stageWidth() * window.innerHeight) / window.innerWidth)]
  const fill = (svg, className) =>
    `<svg class="${className}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${svg}</svg>`

  // Apart from the card, because the stage needs it too after the card is gone.
  const style = document.createElement('style')
  style.textContent = CSS
  spawn(container, style, duration)
  bait(container, name)
  playPop()
  later(() => playSample(SONG, { maxDuration: duration - SONG_AT }), SONG_AT)

  later(() => {
    const length = duration - SONG_AT
    const { root, move, write } = scene(container, { duration: length, background: '#0a0320' })
    const at = DROP - SONG_AT
    // Percent of the screen's height for sizes, and of its width for places.
    const man = (className, x, size, mirrored) =>
      `<div class="rk-man ${className}" style="left:calc(${x}% - ${size / 2}vh);width:${size}vh;height:${size}vh"><img src="${RICK}" alt="" style="${mirrored ? 'transform:scaleX(-1)' : ''}"></div>`
    const lead = narrow ? 92 : 98
    const words = ['NEVER', 'GONNA', 'GIVE', 'YOU', 'UP']
    const lines = narrow ? [[0, 1], [2, 3, 4]] : [[0, 1, 2, 3, 4]]
    const size = 94
    const beams = [0.12, 0.38, 0.62, 0.88]
    const others = (names ?? []).filter((person) => person.name !== winner).length
    const counted = others ? `AND ${others} ${others === 1 ? 'OTHER' : 'OTHERS'}` : ''

    root.insertAdjacentHTML(
      'beforeend',
      `${fill(setting(w, h, narrow), 'rk-set')}
      <div class="rk-layer rk-backup">
        ${narrow ? man('rk-shadow rk-b0', 14, 74, true) + man('rk-shadow rk-b1', 86, 74) : man('rk-shadow rk-b0', 14, 80, true) + man('rk-shadow rk-b1', 86, 80) + man('rk-shadow rk-b2', 30, 66) + man('rk-shadow rk-b3', 70, 66, true)}
      </div>
      <div class="rk-layer rk-lights">
        ${beams.map((x, i) => `<div class="rk-beam rk-beam${i % 2}" style="left:${x * 100}%"></div><div class="rk-lamp" style="left:${x * 100}%"></div>`).join('')}
        <div class="rk-smoke"></div>
      </div>
      <div class="rk-layer rk-night" style="background:#060214"></div>
      <div class="rk-layer rk-silhouette">${man('rk-shadow', 50, lead)}</div>
      <div class="rk-layer rk-lead">${man('', 50, lead)}</div>
      ${fill(
        `<defs><linearGradient id="rk-foot" x2="0" y2="1"><stop stop-color="#0a0320" stop-opacity="0"/><stop offset=".6" stop-color="#0a0320" stop-opacity=".85"/></linearGradient></defs>
        <rect class="rk-foot" y="${h - (narrow ? 480 : 300)}" width="${w}" height="${narrow ? 480 : 300}" fill="url(#rk-foot)"/>
        <g class="rk-karaoke">${words.map((word, i) => `<g class="rk-spot${i}"><g opacity=".55">${neon('', 0, 0, size, '#5b4a86', word)}</g>${neon(`rk-word${i}`, 0, 0, size, '#ff2f9e', word)}</g>`).join('')}</g>
        <g class="rk-count">
          ${narrow ? neon('rk-name', w / 2, h - 290, fitSize(name, 120, 640), '#ff2f9e') + neon('rk-others', w / 2, h - 185, 84, '#2f9eff') + neon('', w / 2, h - 95, 60, '#ff2f9e', 'JUST GOT RICKROLLED') : neon('rk-name', w / 2, h - 165, fitSize(`${name} ${counted}`, 110, 1200), '#2f9eff') + neon('', w / 2, h - 48, 92, '#ff2f9e', 'JUST GOT RICKROLLED')}
        </g>
        <g class="rk-tape" style="font-family:'Courier New',monospace"><text x="40" y="${narrow ? 150 : 120}" font-size="${narrow ? 44 : 40}">PLAY ▶</text><text x="${w - 40}" y="${narrow ? 150 : 120}" text-anchor="end" font-size="${narrow ? 44 : 40}">JUL 27 1987</text></g>`,
        'rk-words',
      )}
      <div class="rk-layer rk-lines"></div>`,
    )
    // Every phone and laptop has its own font, so the words are set out by their real widths.
    lines.forEach((line, row) => {
      const widths = line.map((i) => root.querySelector(`.rk-word${i} text`).getComputedTextLength())
      let x = (w - widths.reduce((a, b) => a + b, (line.length - 1) * 42)) / 2
      line.forEach((i, k) => {
        root.querySelector(`.rk-spot${i}`).setAttribute('transform', `translate(${x + widths[k] / 2} ${h - (narrow ? 215 - row * 125 : 62)})`)
        x += widths[k] + 42
      })
    })
    const shown = name.toUpperCase()
    write('.rk-name text', narrow ? shown : `${shown} ${counted}`)
    write('.rk-others text', counted)

    // During the drums he stands there as a shadow while the lights come on one drum at a time.
    move('.rk-night', [
      { opacity: 1, offset: 0, easing: 'steps(1)' },
      ...[0.95, 0.8, 0.72, 0.62, 0.45, 0.32, 0.18].map((opacity, i) => ({ opacity, offset: FILL[i] / at, easing: 'steps(1)' })),
      { opacity: 0, offset: 1 },
    ], { ms: at, easing: 'linear' })
    move('.rk-silhouette', [{ opacity: 0, transform: 'translateY(100%)' }, { opacity: 1, transform: 'none' }], { ms: 300, at: FILL[1], easing: 'cubic-bezier(.2,1.2,.4,1)' })
    move('.rk-silhouette .rk-man', [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: at + 60 })
    move('.rk-lead', [{ opacity: 0 }, { opacity: 1 }], { ms: 40, at })
    move('.rk-lead .rk-man', [{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { ms: 420, at, easing: 'cubic-bezier(.2,1.5,.5,1)' })
    root.querySelector('.rk-lead .rk-man').style.transformOrigin = '50% 100%'
    ;[0, 1, 2, 3].forEach((i) => move(`.rk-b${i}`, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { ms: 340, at: at + (i < 2 ? 0 : BEAT / 2), easing: 'cubic-bezier(.2,1.3,.4,1)' }))
    move('.rk-beam0', [{ transform: 'rotate(-22deg)' }, { transform: 'rotate(18deg)' }], { ms: BEAT * 2, at, repeat: 5, alternate: true, easing: 'ease-in-out' })
    move('.rk-beam1', [{ transform: 'rotate(20deg)' }, { transform: 'rotate(-20deg)' }], { ms: BEAT * 2, at, repeat: 5, alternate: true, easing: 'ease-in-out' })
    move('.rk-smoke', [{ transform: `translateX(-6%)` }, { transform: `translateX(6%)` }], { ms: length, easing: 'linear' })
    move('.rk-tape', [{ opacity: 0 }, { opacity: 1 }], { ms: 60, at })

    // One word for each half beat, then the damage.
    const count = at + BEAT * 3
    move('.rk-foot', [{ opacity: 0 }, { opacity: 1 }], { ms: 150, at })
    move('.rk-karaoke', [{ opacity: 0 }, { opacity: 1 }], { ms: 100, at })
    words.forEach((_, i) => move(`.rk-word${i}`, [{ opacity: 0 }, { opacity: 1 }], { ms: 70, at: at + (i * BEAT) / 2 }))
    later(() => root.querySelector('.rk-karaoke').remove(), count)
    root.querySelector('.rk-count').style.cssText = 'transform-box:fill-box;transform-origin:center'
    move('.rk-count', [{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'none' }], { ms: 220, at: count, easing: 'cubic-bezier(.2,1.4,.5,1)' })
  }, SONG_AT)

  later(() => {
    flash(container, { color: '#ff9fe0', duration: 220 })
    screenShake(container, { duration: 350 })
  }, DROP)
}
