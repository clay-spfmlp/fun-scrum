// Camera Flash: an instant photo of the next speaker, who was not quite there.
import { flash } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playPop, playRiser, playTypewriter, playWhoosh } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#f4a259'

const [SNAP, OUT, SHOW] = [420, 560, 1050]
const HAND = "font-family:'Segoe Print','Bradley Hand','Comic Sans MS',cursive"

const office = `<path d="M-250-250H250V250H-250Z" fill="#cfe3e6"/><path d="M-250 130H250V250H-250Z" fill="#a9825c"/><path d="M-250 122H250V136H-250Z" fill="#fff"/><path d="M70-210H220V-50H70Z" fill="#fff"/><path d="M80-200H210V-60H80Z" fill="#8fd0f5"/><path d="M80-110l40-40 36 34 24-22 30 32v46H80Z" fill="#6cbf6a"/>`
// The pictures: 500 by 500 around 0,0, each with its excuse.
const SHOTS = [
  // An empty chair, still turning.
  ['back in 5', `${office}<ellipse cx="-20" cy="222" rx="150" ry="17" fill="#0003"/><g stroke="#2b2f3d" stroke-width="17" stroke-linecap="round"><path d="M-20 90V180M-20 180-120 212M-20 180 80 212M-20 180V218"/></g><g fill="#2b2f3d"><circle cx="-120" cy="216" r="13"/><circle cx="80" cy="216" r="13"/><circle cx="-20" cy="222" r="13"/></g><rect x="-112" y="-176" width="184" height="206" rx="38" fill="#e2503f"/><rect x="-96" y="-160" width="60" height="172" rx="26" fill="#f47c68"/><rect x="-130" y="46" width="220" height="50" rx="24" fill="#b93426"/><path d="M-138 52V-28M98 52V-28" stroke="#2b2f3d" stroke-width="17" stroke-linecap="round"/><g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"><path d="M-172-130q-40 50 0 100M132-30q40-50 0-100M-202-108q-22 28 0 56"/></g>`],
  // A thumb right over the lens.
  ['nice thumb', `${office}<path d="M-250 250V-60C-190-190 30-240 130-120C220-10 170 130 60 250Z" fill="url(#cfl-thumb)"/><path d="M-60-100C20-190 130-140 128-50C126 20 50 50-10 10C-60-20-90-60-60-100Z" fill="#ffd9cc"/><path d="M-30-92C20-150 90-126 98-70" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".8"/><g fill="none" stroke="#c9705a" stroke-width="6" stroke-linecap="round" opacity=".7"><path d="M-150 60q70 50 150 40M-170 90q80 56 176 40"/></g>`],
  // The ceiling, by somebody who was sure they had the camera the right way up.
  ['great ceiling', `<path d="M-250-250H250V250H-250Z" fill="#e9e6da"/><path d="M-250-90H250M-250 90H250M-90-250V250M90-250V250" stroke="#b9b4a2" stroke-width="9"/><path d="M-82-82H82V82H-82Z" fill="#fffef2" stroke="#fff" stroke-width="16"/><path d="M-60-40H60M-60 0H60M-60 40H60" stroke="#ffe99a" stroke-width="16"/><circle cx="170" cy="-168" r="46" fill="#fff" stroke="#c9c4b2" stroke-width="7"/><circle cx="170" cy="-168" r="9" fill="#e8192c"/><path d="M-232 118q40-26 66 6t62 14-20 58-70 22-38-100Z" fill="#c9a968" opacity=".6"/>`],
]

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const name = winner || 'You'
  const [excuse, picture] = SHOTS[Math.floor(Math.random() * SHOTS.length)]
  const rest = wide ? 1.18 : 1.3

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="cfl-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf5"/><stop offset="1" stop-color="#d9d2c0"/></linearGradient>
        <radialGradient id="cfl-lens" cx=".36" cy=".3"><stop offset="0" stop-color="#9ad7ff"/><stop offset=".3" stop-color="#2b4a8f"/><stop offset="1" stop-color="#090b1c"/></radialGradient>
        <radialGradient id="cfl-thumb" cx=".55" cy=".35" r=".8"><stop offset="0" stop-color="#ffb79c"/><stop offset="1" stop-color="#c9583f"/></radialGradient>
        <clipPath id="cfl-slot"><path d="M-2000 190H2000V3000H-2000Z"/></clipPath>
      </defs>
      <path d="M${-W} ${-H}H${W}V${H}H${-W}Z" fill="#f4a259"/>
      ${['#f7c873', '#ef7f5a', '#d9536f', '#4fa3a5'].map((c, i) => `<path d="M${-W} ${H * 0.1 + i * 64}L${W} ${-H * 0.28 + i * 64}v66L${-W} ${H * 0.1 + i * 64 + 66}Z" fill="${c}"/>`).join('')}
      <g class="cfl-camera"><g transform="translate(0 -40) scale(${wide ? 1.25 : 1.3})">
        <ellipse cy="262" rx="330" ry="24" fill="#0003"/>
        <path d="M-300-90Q-290-250-200-256H200Q290-250 300-90V200Q300 246 254 246H-254Q-300 246-300 200Z" fill="url(#cfl-body)" stroke="#a89f8a" stroke-width="5"/>
        <path d="M-300 128H300V200Q300 246 254 246H-254Q-300 246-300 200Z" fill="#2a2d3a"/><rect x="-236" y="176" width="472" height="22" rx="11" fill="#05060c"/>
        ${['#e8192c', '#ff8a1f', '#ffd23f', '#36c95f', '#19a5f5'].map((c, i) => `<path d="M${-40 + i * 16} 60h16v68h-16Z" fill="${c}"/>`).join('')}
        <rect x="-250" y="-222" width="180" height="104" rx="16" fill="#2a2d3a"/><rect class="cfl-bulb" x="-236" y="-208" width="152" height="76" rx="8" fill="#fff"/>
        <rect x="130" y="-216" width="110" height="82" rx="14" fill="#2a2d3a"/><rect x="146" y="-200" width="78" height="50" rx="6" fill="#6d8fc4"/>
        <circle cy="-24" r="142" fill="#2a2d3a"/><circle cy="-24" r="116" fill="#4a4e60"/><circle cy="-24" r="92" fill="url(#cfl-lens)"/><ellipse cx="-34" cy="-60" rx="26" ry="17" fill="#fff" opacity=".85" transform="rotate(-30 -34 -60)"/>
        <circle cx="-226" cy="40" r="36" fill="#a30f22"/><circle class="cfl-button" cx="-226" cy="32" r="34" fill="#e8192c"/>
      </g></g>
      <g class="cfl-slot"><g class="cfl-photo"><g transform="translate(0 -20)">
        <rect x="-290" y="-290" width="580" height="710" rx="10" fill="#0004" transform="translate(12 16)"/><rect x="-290" y="-290" width="580" height="710" rx="10" fill="#fffdf7"/>
        <svg x="-250" y="-250" width="500" height="500" viewBox="-250 -250 500 500" style="overflow:hidden;position:static">${picture}<rect class="cfl-undeveloped" x="-250" y="-250" width="500" height="500" fill="#39424a"/></svg>
        <g text-anchor="middle"><text class="cfl-name" y="330" font-size="${fitSize(name, 74, 500)}" style="${HAND};fill:#23315e"></text><text y="392" font-size="42" style="${HAND};fill:#d0243c">9:00 AM, ${excuse}</text></g>
      </g></g></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${-H / 2} ${W} ${H}`)
  write('.cfl-name', name)

  move('.cfl-button', [{ transform: 'none' }, { transform: 'translateY(9px)', offset: 0.5 }, { transform: 'none' }], { ms: 160, at: SNAP - 90 })
  move('.cfl-bulb', [{ fill: '#8f97a8' }, { fill: '#fff6b0' }], { ms: SNAP })
  // Out of the slot in jerks, like the real ones, and then up to the front.
  const small = wide ? 0.78 : 0.8
  const hidden = `translateY(${-190}px) scale(${small})`
  move('.cfl-slot', [{ clipPath: 'url(#cfl-slot)' }, { clipPath: 'none' }], { ms: 1, at: SHOW })
  move('.cfl-photo', [{ transform: hidden }, { transform: `translateY(20px) scale(${small})`, offset: 0.4 }, { transform: `translateY(60px) scale(${small})`, offset: 0.6 }, { transform: `translateY(250px) scale(${small})` }], { ms: SHOW - OUT, at: OUT })
  move('.cfl-photo', [{ transform: `translateY(250px) scale(${small})` }, { transform: `translateY(${wide ? -50 : -60}px) rotate(-4deg) scale(${rest})` }], { ms: 380, at: SHOW, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'forwards' })
  move('.cfl-camera', [{ transform: 'none' }, { transform: `translateY(${-H * 0.95}px)` }], { ms: 420, at: SHOW, easing: 'ease-in' })
  move('.cfl-undeveloped', [{ opacity: 1 }, { opacity: 0 }], { ms: 650, at: SHOW + 150, easing: 'ease-in-out' })

  playRiser(SNAP / 1000)
  later(() => {
    flash(container, { color: '#ffffff', duration: 260 })
    playPop()
    playTypewriter(0.1)
  }, SNAP)
  later(() => playWhoosh(0.45), OUT)
  later(playChime, SHOW + 550)
}
