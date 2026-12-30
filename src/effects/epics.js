// Drawn and filmed scenes for the Epic celebrations, plus the two that made way for them.
// Same idea as scenes.js: each function is one whole scene.
import { prefersReducedMotion, spawn } from './runtime'
import { fitSize, scene } from './scenes'

// Everything on the calendar spirals into a black hole. The winner doesn't.
export function eventHorizon(container, { src, name = 'YOU', duration = 6400 } = {}) {
  const root = document.createElement('div')
  root.className = 'wheel-fx-horizon'
  root.setAttribute('aria-hidden', 'true')
  const img = document.createElement('img')
  img.src = src
  img.alt = ''
  root.appendChild(img)
  // An upright phone starts closer in, or the hole would be a small strip on black.
  const tall = window.innerHeight > window.innerWidth
  const zoom = tall ? 1.9 : 1
  if (tall) {
    // The picture's top and bottom edges melt into the dark.
    const half = (28.125 * window.innerWidth) / window.innerHeight
    img.style.maskImage = `linear-gradient(transparent ${50 - half}%, #000 ${50 - half * 0.6}%, #000 ${50 + half * 0.6}%, transparent ${50 + half}%)`
  }
  root.animate([{ opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.93 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, root, duration)

  const reduced = prefersReducedMotion()
  img.animate([{ transform: `scale(${zoom})` }, { transform: `scale(${zoom * 1.25})`, offset: 0.55 }, { transform: `scale(${zoom * 2.1})` }], {
    duration: reduced ? 1 : duration,
    easing: 'ease-in',
    fill: 'both',
  })

  const junk = ['MEETING', '☕', 'RE: RE: FWD:', '💻', 'QUICK CALL?', '📎', 'JIRA-4096', '⏰', 'ACTION ITEMS', '📅', 'PER MY LAST EMAIL', '🪑', 'TECH DEBT', '📠']
  if (!reduced)
    junk.forEach((text, i) => {
      const el = document.createElement('span')
      el.textContent = text
      if (/[A-Z]/.test(text)) el.className = 'wheel-fx-horizon-note'
      root.appendChild(el)
      const start = i * 2.4
      const path = Array.from({ length: 25 }, (_, k) => {
        const t = k / 24
        const angle = start + t * t * 9
        const radius = 78 * (1 - t) ** 0.8
        return {
          transform: `translate(-50%, -50%) translate(${Math.cos(angle) * radius * 1.1}vmin, ${Math.sin(angle) * radius * (tall ? 1.3 : 0.55)}vmin) rotate(${angle * 40}deg) scale(${1.15 * (1 - t) + 0.02}, ${1.15 * (1 - t * t) + 0.02})`,
          opacity: t > 0.92 ? 0 : 1,
        }
      })
      el.animate(path, { duration: 2500, delay: i * 130, easing: 'linear', fill: 'both' })
    })

  const { move, write, root: words } = scene(container, {
    duration,
    background: 'transparent',
    svg: `
      <text class="shout light" x="800" y="${tall ? 1010 : 850}" text-anchor="middle" font-size="${tall ? 58 : 84}" style="fill:#fff">NOT EVEN LIGHT ESCAPES</text>
      <text class="shout out" x="800" y="430" text-anchor="middle" font-size="${fitSize(name, 230, tall ? 800 : 1450)}"></text>
      <text class="shout out" x="800" y="560" text-anchor="middle" font-size="92" style="fill:#fff">MADE IT OUT</text>`,
  })
  if (tall) words.querySelector('svg').setAttribute('viewBox', '370 0 860 900')
  write('.out:not([style])', name)
  move('.light', [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { ms: 2500, at: 1100 })
  move('.out', [{ opacity: 0, transform: 'scale(0) rotate(-200deg)' }, { opacity: 1, transform: 'scale(1) rotate(0deg)' }], { ms: 650, at: 4000, easing: 'cubic-bezier(.2,1.2,.4,1)' })
}

// The same clip on a wall of screens, all bouncing to the beat.
export function danceWall(container, { src, duration = 5600, beat = 517 } = {}) {
  const wall = document.createElement('div')
  wall.className = 'wheel-fx-wall'
  wall.setAttribute('aria-hidden', 'true')
  const reduced = prefersReducedMotion()
  for (let i = 0; i < 5; i++) {
    const img = document.createElement('img')
    img.src = src
    img.alt = ''
    const far = Math.abs(i - 2)
    const turn = `perspective(900px) rotateY(${(2 - i) * 16}deg) scale(${1 - far * 0.14})`
    if (far) img.style.filter = `hue-rotate(${i * 80}deg) saturate(1.8)`
    img.style.zIndex = 3 - far
    img.style.transform = turn
    if (!reduced)
      img.animate([{ transform: `translateY(0) ${turn}` }, { transform: `translateY(-4vh) ${turn}` }], {
        duration: beat / 2,
        delay: far * 60,
        iterations: Infinity,
        direction: 'alternate',
        easing: 'ease-out',
      })
    wall.appendChild(img)
  }
  wall.animate([{ opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 1, offset: 0.94 }, { opacity: 0 }], { duration, fill: 'both' })
  spawn(container, wall, duration)
}

// One small release, and the whole sprint board leaves the wall.
export function boardBlast(container, { blast = 1000, duration = 4600 } = {}) {
  const notes = []
  for (let column = 0; column < 3; column++)
    for (let i = 0; i < 9; i++) notes.push([270 + column * 380 + (i % 3) * 112 + ((i * 17) % 9), 262 + Math.floor(i / 3) * 128 + ((i * 23) % 11), (((i * 37 + column * 11) % 13) - 6) * 1.1])
  const colors = ['#ffe066', '#ff8fab', '#8ce99a', '#7bdff2', '#ffb56b']
  const { move } = scene(container, {
    duration,
    background: 'linear-gradient(#26324d, #151b2e)',
    svg: `
      <g class="board"><rect x="215" y="120" width="1170" height="560" rx="14" fill="#f4f1ea" stroke="#8b6b4a" stroke-width="20"/>
        <path d="M605 135V665M990 135V665" stroke="#c9c2b4" stroke-width="5"/>
        ${['TO DO', 'DOING', 'DONE'].map((t, i) => `<text x="${412 + i * 385}" y="195" text-anchor="middle" font-size="48" style="fill:#3b4a6b">${t}</text>`).join('')}</g>
      ${notes.map(([x, y, r], i) => `<g class="note n${i}"><g transform="translate(${x} ${y}) rotate(${r})"><rect x="-48" y="-48" width="96" height="96" fill="${colors[(i * 7) % 5]}"/><path d="M-30-20H30M-30 2H24M-30 24H8" stroke="#00000055" stroke-width="7"/></g></g>`).join('')}
      <circle class="wave w0" cx="800" cy="420" r="120" fill="none" stroke="#fff" stroke-width="42"/><circle class="wave w1" cx="800" cy="420" r="120" fill="none" stroke="#7bdff2" stroke-width="22"/><circle class="wave w2" cx="800" cy="420" r="120" fill="none" stroke="#ffd166" stroke-width="14"/>
      <g class="button"><circle cx="800" cy="420" r="112" fill="#2a2f3f"/><circle cx="800" cy="408" r="92" fill="#b3001b"/><g class="press"><circle cx="800" cy="394" r="92" fill="#ff1f3d"/><text x="800" y="410" text-anchor="middle" font-size="44">DEPLOY</text></g></g>
      <text class="shout cleared" x="800" y="430" text-anchor="middle" font-size="150">BOARD CLEARED</text>
      <text class="shout cleared" x="800" y="540" text-anchor="middle" font-size="64" style="fill:#fff">TECHNICALLY</text>
      <g class="hotfix"><g transform="translate(800 740) rotate(-5)"><rect x="-125" y="-95" width="250" height="190" fill="#ffe066"/><text y="-8" text-anchor="middle" font-size="56" style="fill:#2a2200">HOTFIX</text><text y="48" text-anchor="middle" font-size="40" style="fill:#b3001b">URGENT!!</text></g></g>`,
  })
  move('.button', [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { ms: 300, at: 150, easing: 'cubic-bezier(.2,1.6,.4,1)' })
  move('.press', [{ transform: 'none' }, { transform: 'translateY(16px)' }], { ms: 90, at: blast - 130 })
  move('.button', [{ opacity: 1 }, { opacity: 0 }], { ms: 80, at: blast, fill: 'forwards' })
  for (let i = 0; i < 3; i++) move(`.w${i}`, [{ transform: 'scale(0)', opacity: 1 }, { transform: 'scale(12)', opacity: 0 }], { ms: 900, at: blast + i * 140 })
  move('.board', [{ transform: 'none' }, { transform: 'rotate(-7deg) translateY(30px)', offset: 0.4 }, { transform: 'rotate(5deg) translateY(900px)', opacity: 1, offset: 0.9 }, { transform: 'rotate(5deg) translateY(1100px)', opacity: 0 }], { ms: 1000, at: blast + 80, easing: 'ease-in', fill: 'forwards' })
  notes.forEach(([x, y], i) => {
    const [dx, dy] = [x - 800, y - 420]
    const far = Math.hypot(dx, dy) || 1
    const reach = 1000 + ((i * 53) % 7) * 80
    move(`.n${i}`, [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.75 }, { transform: `translate(${(dx / far) * reach}px, ${(dy / far) * reach * 0.7}px) rotate(${i % 2 ? 640 : -640}deg) scale(2)`, opacity: 0 }], { ms: 1500, at: blast + far * 0.32, easing: 'cubic-bezier(.15,.5,.6,1)', fill: 'forwards' })
  })
  move('.cleared', [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1)' }], { ms: 280, at: blast + 1000, easing: 'cubic-bezier(.2,1.5,.4,1)' })
  // There is always one more.
  move('.hotfix', [{ transform: 'translate(-260px, -900px) rotate(-30deg)' }, { transform: 'translate(180px, -420px) rotate(24deg)', offset: 0.45 }, { transform: 'translate(-60px, -120px) rotate(-16deg)', offset: 0.8 }, { transform: 'none' }], { ms: 1500, at: blast + 1500, easing: 'ease-in-out' })
}

// All the way across the sky.
export function doubleRainbow(container, { duration = 4200 } = {}) {
  const colors = ['#ff4d5e', '#ff9f1c', '#ffe066', '#4cd964', '#3aa0ff', '#5b5bff', '#b15cff']
  const bow = (cls, outer, width, bands) => bands.map((c, i) => `<path class="${cls}" d="M${800 - outer + i * width} 800A${outer - i * width} ${outer - i * width} 0 0 1 ${800 + outer - i * width} 800" pathLength="1" stroke-dasharray="1" stroke="${c}" stroke-width="${width + 1}" fill="none"/>`).join('')
  const cloud = (cls, x, y, s) => `<g class="${cls}"><g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle r="70"/><circle cx="80" cy="-34" r="86"/><circle cx="176" cy="-6" r="72"/><rect x="-66" y="-4" width="312" height="74" rx="37"/></g></g>`
  const { move } = scene(container, {
    duration,
    background: 'linear-gradient(#2f80ed, #8fd3ff 55%, #dff6ff 78%, #79c75a 78%)',
    svg: `
      <g opacity=".55">${bow('far', 760, 20, [...colors].reverse())}</g>${bow('near', 560, 32, colors)}
      <g class="gallop" style="transform-origin:800px 800px"><g class="hop"><text x="800" y="238" text-anchor="middle" font-size="150">🦄</text></g></g>
      <path d="M-900 780Q-300 640 200 760T1100 750 2500 770V1500H-900Z" fill="#5fb548"/><path d="M-900 860Q0 730 700 840T2500 820V1500H-900Z" fill="#4a9c39"/>
      ${cloud('cloud-a', 150, 770, 1)}${cloud('cloud-b', 1290, 770, 1)}${cloud('cloud-c', 60, 170, 0.7)}${cloud('cloud-c', 1330, 120, 0.8)}
      <text class="shout wow" x="800" y="600" text-anchor="middle" font-size="126" style="fill:#fff;stroke:#1b3f7a">DOUBLE RAINBOW!</text>
      <text class="shout mean" x="800" y="715" text-anchor="middle" font-size="72" style="stroke:#1b3f7a">WHAT DOES IT MEAN?</text>`,
  })
  move('.near', [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { ms: 1000, at: 150, easing: 'ease-in-out' })
  move('.far', [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { ms: 900, at: 1000, easing: 'ease-in-out' })
  move('.gallop', [{ transform: 'rotate(-82deg)' }, { transform: 'rotate(100deg)' }], { ms: 3300, at: 300, easing: 'linear' })
  move('.hop', [{ transform: 'none' }, { transform: 'translateY(-34px)' }], { ms: 170, at: 300, repeat: 20, alternate: true, easing: 'ease-out' })
  move('.cloud-c', [{ transform: 'none' }, { transform: 'translateX(90px)' }], { ms: duration, easing: 'linear' })
  move('.wow', [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)' }], { ms: 350, at: 1700, easing: 'cubic-bezier(.2,1.6,.4,1)' })
  move('.mean', [{ opacity: 0 }, { opacity: 1 }], { ms: 300, at: 2450 })
}
