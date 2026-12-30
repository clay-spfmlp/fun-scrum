// We Have Liftoff: Jira says no, the shuttle goes anyway, and the crew gets a mission patch.
// Discovery's launch on July 4 2006, with the real commentary. Footage and sound: NASA.
import { confettiBurst } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playArpeggio, playErrorChord, playPop, playRumble, playSample, playThump, playWhoosh } from '../sound'

const LAUNCH = '/images/cosmic-ascension-launch.webp'
const CLOUDS = '/images/cosmic-ascension-clouds.webp'
const EARTH = '/images/cosmic-ascension-earth.webp'
const VOICE = '/sounds/shuttle-liftoff.mp3'

export const duration = 7500
export const assets = [LAUNCH, CLOUDS, EARTH, VOICE]
export const stage = '#04060f'

// The commentator says "two" at the start and "one" at 850. The boosters light at 2700.
const [ONE, ZERO, LIFT, CLOUD, SPACE, PATCH] = [850, 1700, 2700, 4450, 5060, 5450]
const FRAME = 578 / 446

const CHECKS = [
  ['COFFEE', 250],
  ['WIFI', 600],
  ['UPDATE', 950],
  ['JIRA', 1450],
]

const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const thousands = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ',')

// The shuttle from its cargo side, nose up, about 230 tall with 0,0 in the middle.
const booster = (x) => `
  <path d="M${x - 11}-66Q${x - 9}-88 ${x}-98 ${x + 9}-88 ${x + 11}-66V84H${x - 11}Z" fill="#f4f6fa"/><path d="M${x + 3}-90Q${x + 10}-80 ${x + 11}-66V84H${x + 3}Z" fill="#b9c3d6"/>
  <path d="M${x - 11}-52H${x + 11}v7H${x - 11}ZM${x - 11} 40H${x + 11}v6H${x - 11}Z" fill="#1c2333"/><path d="M${x - 9} 84H${x + 9}L${x + 15} 98H${x - 15}Z" fill="#5d6880"/>
  <path class="cosm-fire" d="M${x - 13} 98Q${x - 24} 150 ${x} 218 ${x + 24} 150 ${x + 13} 98Z" fill="url(#cosm-fire)"/>`
const SHUTTLE = `
  ${booster(-43)}${booster(43)}
  <path d="M-29-70Q-26-108 0-128 26-108 29-70V74H-29Z" fill="#d9752b"/><path d="M8-122Q27-106 29-70V74H8Z" fill="#a94f1a"/>
  <path d="M-15 14-66 82V97L-15 101ZM15 14 66 82V97L15 101Z" fill="#fff"/><path d="M-66 82V97L-15 101V94ZM66 82V97L15 101V94Z" fill="#1c2333"/>
  <path d="M-17-30Q-16-58 0-68 16-58 17-30V102H-17Z" fill="#fff"/><path d="M7-63Q16-54 17-30V102H7Z" fill="#cdd6e4"/>
  <path d="M-10-46Q0-54 10-46L12-37Q0-43-12-37Z" fill="#1c2333"/><path d="M-12-20H12V56H-12ZM0-20V56" fill="none" stroke="#9aa7bd" stroke-width="2"/>
  <path d="M-4 58H4V104H-4Z" fill="#1c2333"/><path d="M-17 76Q-27 82-26 102H-12V76ZM17 76Q27 82 26 102H12V76Z" fill="#e4e9f2"/>
  <path d="M-13 102H-1L2 112H-16ZM1 102H13L16 112H-2Z" fill="#5d6880"/><path class="cosm-fire" d="M-13 112Q-15 140 0 166 15 140 13 112Z" fill="#bfe6ff"/>`

const dial = (label, field, from, to, y) =>
  `<text class="cosm-label" x="${from}" y="${y}" font-size="32" style="fill:#8fd0ff">${label}</text><text class="cosm-num ${field}" x="${to}" y="${y}" font-size="41" text-anchor="end"></text>`

// An embroidered patch, 1000 across with 0,0 in the middle. The name goes on the ribbon.
const patch = (ribbon) => `
  <circle r="508" fill="#02040c" opacity=".45" cy="16"/>
  <circle r="500" fill="#d99a22"/><circle r="484" fill="none" stroke="#ffe39a" stroke-width="30" stroke-dasharray="5 4"/>
  <circle r="462" fill="#15245c"/><circle r="462" fill="url(#cosm-weave)"/>
  <circle r="342" fill="#ffd166"/><g clip-path="url(#cosm-disc)">
    <circle r="330" fill="url(#cosm-dusk)"/>
    ${times(26, (i) => `<path transform="translate(${((i * 137) % 600) - 300} ${((i * 89) % 420) - 310}) scale(${0.5 + (i % 3) * 0.35})" d="M0-9 2-2 9 0 2 2 0 9-2 2-9 0-2-2Z" fill="#fff"/>`)}
    <circle cx="190" cy="-150" r="62" fill="#fff3c9"/><circle cx="214" cy="-164" r="54" fill="#2a3f96"/>
    <circle cy="620" r="480" fill="#8fd0ff"/><circle cy="634" r="480" fill="#2474c9"/>
    <path d="M-250 236q60-50 120-28t84-20 30 70-90 70-150 0ZM70 190q60-20 110 10t70 60-60 60-110-40Z" fill="#4fae5b"/>
    <path d="M-330 330Q-190 200-40 60L36 130Q-120 220-210 360Z" fill="#fff" opacity=".9"/><path d="M-290 350Q-150 220-24 84L14 112Q-140 230-230 370Z" fill="#ff8a3d"/>
    <circle r="330" fill="url(#cosm-weave)"/>
  </g>
  <g transform="translate(48 -84) rotate(38) scale(1.32)">${SHUTTLE}</g>
  <path id="cosm-over" d="M-374 0A374 374 0 0 1 374 0" fill="none"/><path id="cosm-under" d="M-430 0A430 430 0 0 0 430 0" fill="none"/>
  <text font-size="78" letter-spacing="5" text-anchor="middle" style="fill:#fff"><textPath href="#cosm-over" startOffset="50%">MISSION: STAND-UP</textPath></text>
  <text font-size="45" letter-spacing="3" text-anchor="middle" style="fill:#ffd166"><textPath href="#cosm-under" startOffset="50%">JIRA: STILL NO-GO</textPath></text>
  <g transform="translate(0 205)">
    <path d="M${-ribbon - 70}-70H${-ribbon + 60}V130H${-ribbon - 70}L${-ribbon - 20} 30ZM${ribbon + 70}-70H${ribbon - 60}V130H${ribbon + 70}L${ribbon + 20} 30Z" fill="#a81f33"/>
    <path d="M${-ribbon} 100H${-ribbon + 60}V130ZM${ribbon} 100H${ribbon - 60}V130Z" fill="#5e0d1b"/>
    <path d="M${-ribbon}-104H${ribbon}V100H${-ribbon}Z" fill="#e63950"/><path d="M${-ribbon}-104H${ribbon}V100H${-ribbon}Z" fill="url(#cosm-weave)"/>
    <path d="M${-ribbon + 6}-88H${ribbon - 6}M${-ribbon + 6} 84H${ribbon - 6}" stroke="#ffe39a" stroke-width="7" stroke-dasharray="20 9"/>
    <text y="-46" font-size="38" letter-spacing="16" text-anchor="middle" style="fill:#ffe39a">CREW</text>
    <text class="cosm-crew" text-anchor="middle" dominant-baseline="central"></text><text class="cosm-crew" text-anchor="middle" dominant-baseline="central"></text>
  </g>`

// The same clip twice would pick up where it stopped, so each launch gets a copy of its own.
async function rollFilm(img) {
  try {
    const url = URL.createObjectURL(await (await fetch(LAUNCH)).blob())
    img.onload = () => URL.revokeObjectURL(url)
    img.src = url
  } catch {
    img.src = LAUNCH
  }
}

function starfield(canvas, w, h) {
  const sharp = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = w * sharp
  canvas.height = h * sharp
  const ctx = canvas.getContext('2d')
  ctx.scale(sharp, sharp)
  for (let i = 0; i < 260; i++) {
    ctx.globalAlpha = 0.25 + Math.random() * 0.75
    ctx.fillStyle = ['#ffffff', '#cfe2ff', '#ffe9c9'][i % 3]
    ctx.beginPath()
    ctx.arc(Math.random() * w, Math.random() * h * 0.8, 0.4 + Math.random() ** 4 * 1.9, 0, 7)
    ctx.fill()
  }
}

export function run(container, { winner } = {}) {
  const name = winner ?? 'YOU'
  const reduced = prefersReducedMotion()
  const [w, h] = [window.innerWidth, window.innerHeight]
  const wide = w > h

  // --- The film, the clouds and the sky, back to front
  const root = document.createElement('div')
  root.className = 'cosm'
  root.setAttribute('aria-hidden', 'true')
  root.innerHTML = `<style>
      .cosm{position:fixed;inset:0;overflow:hidden;background:#04060f;pointer-events:none;z-index:41}
      .cosm>*,.cosm-film{position:absolute;max-width:none}.cosm>canvas,.cosm-blue,.cosm-shot{inset:0;width:100%;height:100%}
      .cosm-blue{background:linear-gradient(#0b2a6b,#3f7fd0 60%,#a9d2ff)}
      .cosm-shot{background:linear-gradient(#6d97dc,#a9c6ec 70%,#7b8a5c 95%)}
      .cosm-earth{left:50%;translate:-50% 0}.cosm-sun{width:0;height:0}
      .cosm-sun::before{content:'';position:absolute;inset:-34vmax;background:radial-gradient(closest-side,#fff 0,#fff 6%,#dff1ffcc 9%,#8cc2ff44 30%,transparent)}
      .cosm-cloud{left:0;top:0;width:100%;height:240%;object-fit:cover;mask-image:linear-gradient(transparent,#000 16%,#000 84%,transparent)}
      .cosm-near{left:-30%;width:160%;scale:-1 1}
    </style>
    <canvas></canvas><div class="cosm-blue"></div><div class="cosm-sun"></div><img class="cosm-earth" src="${EARTH}" alt=""/>
    <div class="cosm-shot"><img class="cosm-film" alt=""/></div>
    <img class="cosm-cloud" src="${CLOUDS}" alt=""/><img class="cosm-cloud cosm-near" src="${CLOUDS}" alt=""/>`
  spawn(container, root, duration)
  const find = (selector) => root.querySelector(selector)
  const go = (selector, keyframes, at, ms, easing = 'linear') =>
    find(selector).animate(keyframes, { duration: reduced ? 1 : ms, delay: at, easing, fill: 'both' })
  root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: duration - 260, fill: 'forwards' })
  starfield(find('canvas'), w, h)

  // The film covers the whole screen, with a margin for the shake, and tilts up with the shuttle.
  const film = find('.cosm-film')
  const filmW = Math.max(w * 1.06, h * 1.1 * FRAME)
  const filmH = filmW / FRAME
  const margin = Math.min(w, h) * 0.03
  // It opens on the whole shuttle: a wide window is too short for that and the grass as well.
  const start = Math.min(-margin, Math.max(h - filmH + margin, -filmH * 0.2))
  film.style.cssText = `width:${filmW}px;height:${filmH}px;left:${w / 2 - filmW * 0.515}px;top:0`
  rollFilm(film)
  go('.cosm-film', [{ transform: `translateY(${start}px)` }, { transform: `translateY(${-margin}px)` }], LIFT + 500, 1500, 'ease-in-out')
  find('.cosm-shot').animate([{ visibility: 'visible' }, { visibility: 'hidden' }], { duration: 1, delay: SPACE, fill: 'both', easing: 'step-end' })
  if (!reduced) {
    // Barely there as the engines start, and a proper rattle by the time it clears the tower.
    const steps = 64
    const shake = Array.from({ length: steps }, (_, i) => {
      const force = margin * 0.95 * (i / steps) ** 1.3 * (i === steps - 1 ? 0 : 1)
      return { transform: `translate(${(Math.random() * 2 - 1) * force}px, ${(Math.random() * 2 - 1) * force}px)` }
    })
    find('.cosm-shot').animate(shake, { duration: SPACE - LIFT + 700, delay: LIFT - 700 })
  }

  // 240vh of cloud has enough solid middle to hide the cut from film to space.
  const fall = [{ transform: 'translateY(-100%)' }, { transform: `translateY(${h}px)` }]
  go('.cosm-cloud', fall, CLOUD, 1200)
  go('.cosm-near', fall, CLOUD + 260, 820)
  go('.cosm-blue', [{ opacity: 1 }, { opacity: 0 }], SPACE + 60, 900, 'ease-out')

  const earth = find('.cosm-earth')
  const earthW = Math.max(w * 1.12, h * 1.25)
  const earthTop = h * (wide ? 0.5 : 0.59)
  earth.style.cssText = `width:${earthW}px;top:${earthTop}px`
  // On the limb: 90 of the picture's 1720 down in the middle, and lower to the side.
  const sunX = (wide ? 0.37 : 0.36) * w
  const scale = earthW / 1720
  const off = sunX / scale
  find('.cosm-sun').style.cssText = `left:${w / 2 + sunX}px;top:${earthTop + (90 + 1500 - Math.sqrt(1500 ** 2 - off ** 2)) * scale}px`
  const rise = [{ transform: `translateY(${h * 0.4}px)` }, { transform: 'translateY(0)' }]
  go('.cosm-earth', rise, SPACE - 100, 1500, 'cubic-bezier(.15,.7,.3,1)')
  go('.cosm-sun', [{ transform: `translateY(${h * 0.4}px) scale(.3)`, opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], SPACE - 100, 1500, 'cubic-bezier(.15,.7,.3,1)')

  // --- Mission control, and the patch
  const W = stageWidth()
  const H = (W * h) / w
  const list = wide ? { x: 44, y: 44, w: 500 } : { x: 40, y: H - 500, w: 780 }
  const row = wide ? 66 : 74
  const size = wide ? 42 : 50
  const clock = wide ? { x: W - 504, y: 44, w: 460, h: 262 } : { x: 40, y: 44, w: 780, h: 232 }
  const listH = row * 5 + 118
  const R = wide ? 0.76 : 0.85
  const ribbon = wide ? 640 : 432
  // A long name takes two lines on the short ribbon, which keeps it large.
  const words = name.split(/\s+/)
  const lines = !wide && name.length > 14 && words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)] : [name]

  const { root: hud, move, write } = scene(container, {
    duration,
    background: 'transparent',
    svg: `
      <style>.cosm-num{font-variant-numeric:tabular-nums}.cosm-label{font-weight:700!important;letter-spacing:4px}</style>
      <defs>
        <linearGradient id="cosm-fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffc83d"/><stop offset="1" stop-color="#ff5a1f"/></linearGradient>
        <linearGradient id="cosm-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#131a52"/><stop offset=".7" stop-color="#4057b8"/></linearGradient>
        <linearGradient id="cosm-shine"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <pattern id="cosm-weave" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 1.5H7" stroke="#000" stroke-width="2" opacity=".17"/><path d="M0 4.5H7" stroke="#fff" stroke-width="1.6" opacity=".1"/></pattern>
        <clipPath id="cosm-disc"><circle r="330"/></clipPath><clipPath id="cosm-rim"><circle r="500"/></clipPath>
      </defs>
      <g class="cosm-clock"><g transform="translate(${clock.x} ${clock.y})">
        <rect width="${clock.w}" height="${clock.h}" rx="22" fill="#061027" opacity=".82"/><rect width="${clock.w}" height="${clock.h}" rx="22" fill="none" stroke="#8fd0ff" stroke-width="4" opacity=".7"/>
        <text class="cosm-num cosm-t" x="${clock.w / 2}" y="${wide ? 112 : 124}" font-size="${wide ? 104 : 122}" text-anchor="middle"></text>
        ${wide ? dial('ALT', 'cosm-alt', 34, 430, 176) + dial('SPEED', 'cosm-speed', 34, 430, 234) : dial('ALT', 'cosm-alt', 34, 262, 196) + dial('SPEED', 'cosm-speed', 316, 746, 196)}
      </g></g>
      <g class="cosm-list"><g transform="translate(${list.x} ${list.y})">
        <rect width="${list.w}" height="${listH}" rx="22" fill="#061027" opacity=".82"/><rect width="${list.w}" height="${listH}" rx="22" fill="none" stroke="#8fd0ff" stroke-width="4" opacity=".7"/>
        <text class="cosm-label" x="34" y="58" font-size="34" style="fill:#8fd0ff">MISSION CONTROL</text>
        ${CHECKS.map(([label], i) => {
          const y = 84 + i * row
          const no = label === 'JIRA'
          const pill = no ? 206 : 118
          return `<text x="34" y="${y + row * 0.7}" font-size="${size}">${label}</text>
            <g class="cosm-check${i}"><rect x="${list.w - 30 - pill}" y="${y + 5}" width="${pill}" height="${row - 12}" rx="12" fill="${no ? '#e8243c' : '#1fae54'}"/><text x="${list.w - 30 - pill / 2}" y="${y + row * 0.7}" font-size="${size}" text-anchor="middle">${no ? 'NO-GO' : 'GO'}</text></g>`
        }).join('')}
        <g class="cosm-anyway" style="transform-box:fill-box;transform-origin:center"><rect x="20" y="${92 + row * 4}" width="${list.w - 40}" height="${row + 8}" rx="12" fill="#ffd166"/><text x="${list.w / 2}" y="${92 + row * 4.76}" font-size="${wide ? 37 : 56}" text-anchor="middle" style="fill:#1b1300">WE'RE GOING ANYWAY</text></g>
      </g></g>
      <g class="cosm-shout" style="transform-box:fill-box;transform-origin:center">${
        wide
          ? `<text class="shout" x="${W / 2}" y="838" font-size="142" text-anchor="middle">WE HAVE LIFTOFF</text>`
          : `<text class="shout" x="430" y="${H - 260}" font-size="150" text-anchor="middle">WE HAVE</text><text class="shout" x="430" y="${H - 100}" font-size="172" text-anchor="middle">LIFTOFF</text>`
      }</g>
      <g transform="translate(${wide ? W / 2 - 110 : W / 2} ${wide ? 460 : H * 0.44}) scale(${R})"><g class="cosm-patch" style="transform-origin:0 0">
        ${patch(ribbon)}
        <g clip-path="url(#cosm-rim)"><g transform="rotate(20)"><rect class="cosm-gleam" x="-90" y="-600" width="180" height="1200" fill="url(#cosm-shine)"/></g></g>
      </g></g>`,
  })
  const svg = hud.querySelector('svg')
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
  // The film is there from the first frame, so the controls are too.
  hud.getAnimations()[0]?.cancel()
  hud.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: duration - 260, fill: 'forwards' })
  hud.querySelectorAll('.cosm-crew').forEach((el, i) => {
    el.textContent = lines[i] ?? ''
    el.setAttribute('font-size', Math.min(...lines.map((line) => fitSize(line, lines.length > 1 ? 57 : 100, ribbon * 2 - 90))))
    el.setAttribute('y', lines.length > 1 ? -10 + i * 53 : 16)
  })

  // --- What happens when
  const readout = (t) => {
    const p = Math.max(0, Math.min(1, (t - LIFT) / (6100 - LIFT)))
    const seconds = Math.floor((t - LIFT) / 1000) + 1
    write('.cosm-t', t < ONE ? 'T-00:02' : t < ZERO ? 'T-00:01' : t < LIFT ? 'T-00:00' : `T+00:0${seconds}`)
    write('.cosm-alt', `${thousands(408 * p ** 3)} km`)
    write('.cosm-speed', `${thousands(27600 * p ** 1.8)} km/h`)
  }
  for (let t = 0; t < duration; t += 100) later(() => readout(t), t)
  readout(0)

  const pop = [{ opacity: 0, transform: 'scale(1.6)' }, { opacity: 1, transform: 'scale(1)' }]
  CHECKS.forEach(([label, at], i) => {
    const check = hud.querySelector(`.cosm-check${i}`)
    check.style.cssText = 'transform-box:fill-box;transform-origin:center'
    move(`.cosm-check${i}`, pop, { ms: 160, at })
    later(() => (label === 'JIRA' ? playErrorChord() : playPop()), at)
  })
  move('.cosm-anyway', pop, { ms: 220, at: 2050, easing: 'cubic-bezier(.2,1.5,.4,1)' })
  move('.cosm-list', [{ transform: 'none' }, { transform: wide ? 'translateX(-620px)' : 'translateY(560px)' }], { ms: 380, at: LIFT + 420, easing: 'ease-in' })
  move('.cosm-shout', [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { ms: 260, at: LIFT + (wide ? 200 : 650), easing: 'cubic-bezier(.2,1.5,.4,1)' })
  move('.cosm-shout', [{ opacity: 1 }, { opacity: 0 }], { ms: 200, at: CLOUD + 250, fill: 'forwards' })

  move('.cosm-patch', [{ opacity: 0, transform: 'scale(2.6) rotate(-50deg)' }, { opacity: 1, transform: 'scale(.94) rotate(3deg)', offset: 0.75 }, { opacity: 1, transform: 'none' }], { ms: 480, at: PATCH, easing: 'ease-in' })
  move('.cosm-gleam', [{ transform: 'translateX(-760px)' }, { transform: 'translateX(760px)' }], { ms: 800, at: PATCH + 700, easing: 'ease-in-out' })

  playSample(VOICE, { maxDuration: duration - 50 })
  later(() => playThump(), 2050)
  later(() => playRumble(2.4), LIFT)
  later(() => playWhoosh(0.7), CLOUD + 150)
  later(() => {
    playThump()
    playArpeggio()
    confettiBurst({ colors: ['#ffd166', '#e63950', '#ffffff', '#8fd0ff'], particleCount: 120, origin: { y: 0.45 } })
  }, PATCH + 360)
}
