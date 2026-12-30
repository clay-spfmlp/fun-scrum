// Guitar Solo: a night arena, a guitar up close, and an amplifier with one number more than it needs.
import { flash, screenShake } from '../primitives'
import { later, prefersReducedMotion } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playPop, playSample, playThump } from '../sound'

const SHRED = '/sounds/guitar-shred.mp3'

export const duration = 3600
export const assets = [SHRED]
export const stage = '#0a0616'

// The shred is 1.3s of steady sound, so it is played twice, as any guitarist would.
const [TURN, SOLO, AGAIN, END] = [300, 700, 1980, 3260]

// The guitar lies along x, with its bridge at -190 and its nut at 990.
const [BRIDGE, NUT] = [-190, 990]
const fret = (n) => NUT - (NUT - BRIDGE) * (1 - 2 ** (-n / 12))
const BODY = 'M-345 8C-350-125-280-212-175-210C-92-208-62-152 8-152C72-152 92-216 172-238C236-254 284-226 268-190C252-158 196-140 178-58V62C190 118 226 138 232 168C238 202 198 216 148 194C90 168 70 152 10 157C-60 163-82 220-175 220C-280 220-341 142-345 8Z'
const LICK = [17, 20, 15, 22, 17, 19, 12, 20, 15, 17, 22, 14]
const stringY = (i) => -25 + i * 10
const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')

const pickup = (x) =>
  `<rect x="${x - 21}" y="-46" width="42" height="92" rx="9" fill="#0b0b0d" stroke="#4a4a52" stroke-width="2"/><rect x="${x - 16}" y="-41" width="15" height="82" rx="6" fill="#26262c"/><rect x="${x + 1}" y="-41" width="15" height="82" rx="6" fill="#26262c"/>${every(6, (i) => `<circle cx="${x - 8.5}" cy="${stringY(i)}" r="3.6" fill="url(#shredx-chrome)"/><circle cx="${x + 8.5}" cy="${stringY(i)}" r="3.6" fill="url(#shredx-chrome)"/>`)}`
const knob = (x, y) => `<ellipse cx="${x + 4}" cy="${y + 8}" rx="25" ry="24" opacity=".45"/><circle cx="${x}" cy="${y}" r="23" fill="#17171b"/><circle cx="${x}" cy="${y}" r="17" fill="url(#shredx-knob)"/><path d="M${x} ${y}l10-13" stroke="#fff" stroke-width="3"/>`

const GUITAR = `
  <path d="${BODY}" transform="translate(10 20)" opacity=".5"/>
  <path d="${BODY}" fill="url(#shredx-burst)" stroke="#1a0503" stroke-width="7"/>
  <path d="${BODY}" transform="translate(-3 0) scale(.955 .95)" fill="none" stroke="#ffe0a3" stroke-opacity=".35" stroke-width="4"/>
  <path d="M-318-30C-300-140-240-188-170-186C-96-184-64-128 8-128C80-128 104-190 176-212C120-150 90-92 6-92C-80-92-110-150-180-146C-250-142-290-100-318-30Z" fill="#fff" opacity=".3"/>
  <path d="M-60 60C-30 120 20 90 90 118C150 142 196 188 212 172C206 140 178 124 166 60Z" fill="#f4efe2" stroke="#9a937f" stroke-width="2"/>
  <path d="M120-38 1160-27V27L120 38Z" transform="translate(0 12)" opacity=".5"/>
  <path d="M120-38 1160-27V27L120 38Z" fill="url(#shredx-wood)" stroke="#120804" stroke-width="3"/>
  ${every(22, (i) => `<path d="M${fret(i + 1)}-36V36" stroke="url(#shredx-fret)" stroke-width="5"/>`)}
  ${[3, 5, 7, 9, 15, 17, 19, 21].map((n) => `<circle cx="${(fret(n) + fret(n - 1)) / 2}" r="7" fill="#f1ece0"/>`).join('')}
  <circle cx="${(fret(12) + fret(11)) / 2}" cy="-17" r="7" fill="#f1ece0"/><circle cx="${(fret(12) + fret(11)) / 2}" cy="17" r="7" fill="#f1ece0"/>
  ${pickup(-120)}${pickup(-30)}${pickup(65)}
  <rect x="-222" y="-46" width="50" height="92" rx="7" fill="url(#shredx-chrome)" stroke="#3b3d45" stroke-width="2"/>
  ${every(6, (i) => `<rect x="-214" y="${stringY(i) - 4}" width="32" height="8" rx="2" fill="#8b8f9c" stroke="#33353c"/>`)}
  <path d="M-222-40C-262-50-262-110-190-120L-60-112" fill="none" stroke="url(#shredx-chrome)" stroke-width="9" stroke-linecap="round"/>
  ${knob(-120, 118)}${knob(-190, 142)}${knob(-255, 112)}
  ${every(6, (i) => `<path d="M${BRIDGE} ${stringY(i)}H1160" stroke="#dfe3ee" stroke-width="${3.4 - i * 0.4}"/>`)}`

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const [x0, y0, tilt, zoom] = wide ? [620, H * 0.62, -15, 1.3] : [330, H * 0.55, -52, 1.25]
  const amp = wide ? [W - 560, H - 330, 520] : [90, H - 400, 680]
  const angle = (n) => -150 + n * 27

  const { root, move, write } = scene(container, {
    duration,
    background: 'linear-gradient(#0a0616, #2a0d3d 60%, #120618)',
    svg: `
      <defs>
        <radialGradient id="shredx-burst" gradientUnits="userSpaceOnUse" cx="-60" cy="0" r="330"><stop offset="0" stop-color="#ffc64a"/><stop offset=".4" stop-color="#f0801c"/><stop offset=".72" stop-color="#b3200e"/><stop offset="1" stop-color="#2b0505"/></radialGradient>
        <linearGradient id="shredx-chrome" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#8c919e"/><stop offset=".55" stop-color="#e9ecf4"/><stop offset="1" stop-color="#5a5e69"/></linearGradient>
        <linearGradient id="shredx-wood" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#6b3d22"/><stop offset=".5" stop-color="#3f2112"/><stop offset="1" stop-color="#21100a"/></linearGradient>
        <linearGradient id="shredx-fret"><stop offset="0" stop-color="#777"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#777"/></linearGradient>
        <radialGradient id="shredx-knob" cx=".35" cy=".3"><stop offset="0" stop-color="#85858f"/><stop offset="1" stop-color="#1c1c21"/></radialGradient>
        <linearGradient id="shredx-gold" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f3d58a"/><stop offset=".5" stop-color="#c99a3f"/><stop offset="1" stop-color="#a87a28"/></linearGradient>
        <pattern id="shredx-cloth" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0H10V10H0Z" fill="#17151a"/><path d="M0 0H5V5H0ZM5 5H10V10H5Z" fill="#2c2932"/></pattern>
      </defs>
      <g transform="translate(${amp[0]} ${amp[1]}) scale(${amp[2] / 520})">
        <rect width="520" height="700" rx="22" fill="#121014" stroke="#3a3640" stroke-width="5"/><rect x="20" y="222" width="480" height="460" fill="url(#shredx-cloth)" stroke="#c99a3f" stroke-width="4"/>
        <rect x="20" y="18" width="480" height="192" rx="8" fill="url(#shredx-gold)"/>
        <text x="60" y="80" font-size="42" style="fill:#2a1a05">VOLUME</text>
        <circle class="shredx-lamp" cx="82" cy="142" r="20" fill="#ff2a1a" stroke="#4a3208" stroke-width="7"/>
        <g transform="translate(355 124)" text-anchor="middle">
          ${every(12, (n) => `<text x="${Math.sin((angle(n) * Math.PI) / 180) * 84}" y="${-Math.cos((angle(n) * Math.PI) / 180) * 80 + 9}" font-size="${n === 11 ? 46 : 25}" style="fill:${n === 11 ? '#c40f0f' : '#2a1a05'}">${n}</text>`)}
          <circle r="54" fill="#0f0e11"/><g class="shredx-dial"><circle r="46" fill="url(#shredx-knob)"/><path d="M0-10V-50" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g></g></g>
      <g class="shredx-title" ${wide ? '' : 'text-anchor="middle"'} stroke="#17051f" stroke-width="18" stroke-linejoin="round" paint-order="stroke">
        <text class="shredx-name" x="${wide ? 60 : W / 2}" y="${wide ? 150 : 170}" font-size="${fitSize(name, wide ? 130 : 110, wide ? 1080 : 800)}" style="fill:#ffd166"></text>
        <text x="${wide ? 60 : W / 2}" y="${wide ? 250 : 270}" font-size="${wide ? 84 : 78}">GOES TO ELEVEN</text></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  write('.shredx-name', name)

  // Three layers of their own, so that only the two canvases are drawn again for each frame:
  // the light and fire, the guitar, and its strings.
  const addCanvas = (parent, width, height) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
    parent.appendChild(canvas)
    return canvas.getContext('2d')
  }
  const guitar = document.createElement('div')
  guitar.className = 'shredx-guitar'
  guitar.style.cssText = 'position:absolute;inset:0;will-change:transform'
  guitar.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><g transform="translate(${x0} ${y0}) rotate(${tilt}) scale(${zoom})">${GUITAR}</g></svg>`
  const strings = addCanvas(guitar, window.innerWidth, window.innerHeight)
  root.prepend(guitar)
  // The light is soft, so a quarter of the size is plenty.
  const [cw, ch] = [Math.round(W / 4), Math.round(H / 4)]
  const light = addCanvas(root, cw, ch)
  root.prepend(light.canvas)
  light.globalCompositeOperation = 'lighter'

  // A soft round glow, made once for each color and stamped from then on.
  const glow = (...colors) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const ctx = canvas.getContext('2d')
    const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
    colors.forEach((color, i) => fade.addColorStop(i / colors.length, color))
    fade.addColorStop(1, 'transparent')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 64, 64)
    return canvas
  }
  const heat = Array.from({ length: 6 }, (_, i) => glow(`hsl(${44 - i * 7} 100% ${52 - i * 4}%)`, `hsl(${32 - i * 5} 100% ${40 - i * 3}% / .5)`))
  const hot = glow('#fff', '#8fe3ffcc', '#3a7bff55')
  const jets = (wide ? [0.02, 0.5, 0.63, 0.98] : [0.05, 0.62, 0.95]).map((x) => x * cw)
  const loud = (ms) => (ms > SOLO && ms < END ? 1 : ms >= END ? Math.max(0, 1 - (ms - END) / 300) : 0)

  const drawLight = (ms) => {
    light.clearRect(0, 0, cw, ch)
    const power = loud(ms)
    for (let i = 0; i < 8; i++) {
      const x = (cw * (i + 0.5)) / 8
      const lean = Math.sin(ms / 420 + i * 1.3) * cw * 0.28
      const beam = light.createLinearGradient(x, 0, x + lean, ch)
      beam.addColorStop(0, ['#ff3d9a', '#5b7cff', '#ffb52e', '#9b4dff'][i % 4])
      beam.addColorStop(1, 'transparent')
      light.globalAlpha = 0.22 + power * 0.33
      light.fillStyle = beam
      light.beginPath()
      light.moveTo(x - 3, 0)
      light.lineTo(x + lean - 30, ch)
      light.lineTo(x + lean + 30, ch)
      light.lineTo(x + 3, 0)
      light.fill()
    }
    if (!power) return
    // Each tongue of fire is a trail of glows that climbs, cools and shrinks.
    const height = ch * (wide ? 0.95 : 0.8) * Math.min(1, (ms - SOLO) / 160) * power
    for (const [j, x] of jets.entries())
      for (let i = 0; i < 34; i++) {
        const age = (i / 34 + ms / 460) % 1
        const r = 6 + (1 - age) * 32 * (0.45 + Math.min(0.55, age * 3))
        light.globalAlpha = (1 - age) ** 0.7 * 0.6
        light.drawImage(heat[Math.floor(age * 6)], x + Math.sin(i * 7.3 + j) * (3 + age * 15) + Math.sin(ms / 90 + age * 9 + j) * age * 9 - r, ch - age * height - r, r * 2, r * 2)
      }
  }

  const drawStrings = (ms) => {
    strings.resetTransform()
    strings.clearRect(0, 0, strings.canvas.width, strings.canvas.height)
    const power = loud(ms)
    if (!power) return
    const unit = strings.canvas.width / W
    strings.scale(unit, unit)
    strings.translate(x0, y0)
    strings.rotate((tilt * Math.PI) / 180)
    strings.scale(zoom, zoom)
    const note = Math.floor((ms - SOLO) / 107)
    const string = 5 - ((note * 5) % 3)
    const x = fret(LICK[note % LICK.length]) + 14
    strings.fillStyle = '#ffffff80'
    for (let i = 0; i < 6; i++) {
      // The string being played swings wide, the others shiver along with it.
      const swing = power * (i === string ? 20 : 6) * (0.6 + 0.4 * Math.random())
      const [end, y] = [i === string ? x : fret(9 + i), stringY(i)]
      strings.beginPath()
      strings.moveTo(BRIDGE, y)
      strings.quadraticCurveTo((BRIDGE + end) / 2, y - swing, end, y)
      strings.quadraticCurveTo((BRIDGE + end) / 2, y + swing, BRIDGE, y)
      strings.fill()
    }
    strings.globalAlpha = power
    strings.drawImage(hot, x - 60, stringY(string) - 60, 120, 120)
    strings.globalAlpha = 1
  }

  const began = performance.now()
  const frame = (now) => {
    // Being removed from the page, by the timer or by a skip, is what ends the loop.
    if (!root.isConnected) return
    drawLight(now - began)
    drawStrings(now - began)
    requestAnimationFrame(frame)
  }
  if (prefersReducedMotion()) {
    drawLight(SOLO + 400)
    drawStrings(SOLO + 400)
  } else requestAnimationFrame(frame)

  move('.shredx-dial', [{ transform: `rotate(${angle(3)}deg)` }, { transform: `rotate(${angle(10)}deg)`, offset: 0.5 }, { transform: `rotate(${angle(10)}deg)`, offset: 0.8 }, { transform: `rotate(${angle(11)}deg)` }], { ms: SOLO - 60, at: 0, easing: 'linear' })
  move('.shredx-lamp', [{ opacity: 0.3 }, { opacity: 1 }], { ms: 60, at: TURN })
  move('.shredx-guitar', [{ transform: 'none' }, { transform: 'rotate(-1.6deg) scale(1.025)' }], { ms: 214, at: SOLO, repeat: 12, alternate: true, easing: 'ease-in-out' })
  move('.shredx-title', [{ opacity: 0, transform: 'translateX(-90px)' }, { opacity: 1, transform: 'none' }], { ms: 220, at: AGAIN - 380 })

  later(playPop, TURN)
  later(() => {
    playSample(SHRED)
    playThump()
    flash(container, { color: '#ffd9a0', duration: 220 })
    screenShake(container, { duration: 350 })
  }, SOLO)
  later(() => playSample(SHRED), AGAIN)
  later(playThump, END)
}
