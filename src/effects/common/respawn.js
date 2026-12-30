// Respawn: eliminated by Monday, back in the game at the only spawn point there is, the coffee machine.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playCountdownBlip, playErrorChord, playPowerUp, playThump } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#17181c'

const [COUNT, STEP, SPAWN] = [450, 330, 1440]
const KILLS = [
  ['MONDAY', 'with a 9:00 alarm'],
  ['REPLY-ALL', 'headshot, 214 emails'],
  ['LOW COFFEE', 'fall damage'],
  ['SMALL TALK', 'from behind, at the elevator'],
]

// Stands on y 0 under the spout.
const MUG = `
  <path d="M58-104h18q30 2 28 38t-46 36" fill="none" stroke="#ff6b4a" stroke-width="16"/><path d="M-66-126H66V-22Q66 0 44 0H-44Q-66 0-66-22Z" fill="#ff6b4a"/><path d="M-54-116h18V-14h-8q-10-2-10-12Z" fill="#fff" opacity=".35"/>
  <ellipse cy="-126" rx="66" ry="15" fill="#ffe3d3"/><ellipse cy="-124" rx="54" ry="10" fill="#5a2f18"/>
  <circle cx="-20" cy="-74" r="8" fill="#2b1220"/><circle cx="24" cy="-74" r="8" fill="#2b1220"/><path d="M-16-54Q2-30 22-54Z" fill="#2b1220"/>`

const machine = `
  <ellipse cy="4" rx="290" ry="18" fill="#000" opacity=".35"/>
  <g fill="#fff"><path d="M-190-436h70v-58h-70ZM-100-436h70v-58h-70Z"/><path d="M60-436h70v-58H60Z" fill="#ffd166"/></g><path d="M-122-484h16v30h-16M-32-484h16v30h-16M128-484h16v30h-16" fill="none" stroke="#e8e2d8" stroke-width="9"/>
  <rect x="-260" y="-440" width="520" height="436" rx="34" fill="url(#rsp-steel)"/><rect x="-260" y="-440" width="520" height="150" rx="34" fill="#d3273e"/><path d="M-236-424H236" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".5"/>
  <circle cx="-180" cy="-362" r="42" fill="#fff" stroke="#5c0f1c" stroke-width="8"/><path d="M-180-362l20-24" stroke="#d3273e" stroke-width="7" stroke-linecap="round"/>
  <text class="rsp-brand" x="56" y="-347" text-anchor="middle" font-size="41">SPAWN-O-MATIC</text>
  <rect x="-196" y="-276" width="392" height="246" rx="18" fill="#20242e"/><path d="M-70-276H70v38H-70Z" fill="#aab3c2"/><path d="M-50-238H50l-10 26h-80Z" fill="#6d7686"/><path d="M50-236h120v18H50Z" fill="#11131a"/><path d="M-26-212h14v16h-14ZM12-212h14v16H12Z" fill="#aab3c2"/>
  <path d="M-210-40H210V-4H-210Z" fill="#8892a3"/><path d="M-190-30H190" stroke="#20242e" stroke-width="7" stroke-dasharray="22 12"/>`

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const name = (winner || 'Player 1').toUpperCase()
  const [killer, how] = KILLS[Math.floor(Math.random() * KILLS.length)]
  const counter = H * (wide ? 0.84 : 0.76)
  const size = wide ? 0.98 : 1.3
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
  const box = `viewBox="${-W / 2} 0 ${W} ${H}"`

  const kitchen = `
    <rect x="${-W}" y="-60" width="${W * 2}" height="${H + 120}" fill="#2fb3a6"/>
    ${every(Math.ceil(counter / 90), (r) => every(Math.ceil(W / 180) + 1, (c) => `<rect x="${-W / 2 + c * 180 - (r % 2 ? 90 : 0) + 4}" y="${counter - (r + 1) * 90 + 4}" width="172" height="82" rx="8" fill="${(r * 3 + c * 5) % 7 ? '#46c9ba' : '#7be0d0'}"/>`))}
    <circle cy="${counter - 160 * size}" r="${wide ? 620 : 640}" fill="url(#rsp-glow)"/>
    ${wide ? `<path d="M-760 ${counter - 330}h330v20h-330ZM430 ${counter - 330}h330v20H430Z" fill="#8a5230"/>
    ${every(3, (i) => `<rect x="${-740 + i * 104}" y="${counter - 440}" width="84" height="110" rx="12" fill="${['#ffd166', '#f7f1e3', '#ff8fa3'][i]}"/><rect x="${-734 + i * 104}" y="${counter - 458}" width="72" height="22" rx="6" fill="#8a5230"/>`)}
    <path d="M560 ${counter - 330}l-14-70h108l-14 70Z" fill="#ff8c5a"/><path d="M600 ${counter - 395}q-90-30-84-100 70 10 84 100 14-90 84-100 6 70-84 100-30-90 0-140 30 50 0 140" fill="#1f8a4c"/>
    <g transform="translate(-560 ${counter})"><rect x="-90" y="-150" width="180" height="150" rx="26" fill="#f7f1e3"/><path d="M-50-150v-40h100v40Z" fill="#d99a4e"/><path d="M-66-40H66" stroke="#c9bfa9" stroke-width="10"/></g>
    <g transform="translate(570 ${counter})"><path d="M-120-60H120Q100 0 40 0H-40Q-100 0-120-60Z" fill="#f7f1e3"/><circle cx="-52" cy="-84" r="42" fill="#e63946"/><circle cx="40" cy="-86" r="44" fill="#ff9f1c"/><circle cx="-4" cy="-112" r="42" fill="#8ac926"/><path d="M-120-60H120l-8 22h-224Z" fill="#fff"/></g>` : ''}
    <rect x="${-W / 2}" y="${counter}" width="${W}" height="${H}" fill="#7a4425"/><rect x="${-W / 2}" y="${counter - 8}" width="${W}" height="40" fill="#f7e7cf"/>
    ${every(5, (i) => `<rect x="${-W / 2 + (i * W) / 5 + 12}" y="${counter + 54}" width="${W / 5 - 24}" height="${H}" rx="12" fill="#8f5530"/><rect x="${-W / 2 + ((i + 0.5) * W) / 5 - 34}" y="${counter + 78}" width="68" height="14" rx="7" fill="#f7e7cf"/>`)}
    <g transform="translate(0 ${counter - 6}) scale(${size})">${machine}<g class="rsp-in"><path d="M-110-240H110V-36H-110Z" fill="url(#rsp-beam)"/><g class="rsp-mug" style="transform-box:fill-box;transform-origin:50% 100%"><g transform="translate(-6 -38) scale(1.12)">${MUG}</g></g></g></g>`
  const layer = (cls, art) => `<svg class="${cls}" ${box} style="position:absolute;inset:0;width:100%;height:100%">${art}</svg>`
  const line = (cls, y, px, text, color = '#fff') => `<text class="${cls}" y="${y}" text-anchor="middle" font-size="${px}" style="fill:${color};stroke:#0d0f16;stroke-width:14px;paint-order:stroke;stroke-linejoin:round">${text}</text>`
  const at = (w, p) => H * (wide ? w : p)

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs><linearGradient id="rsp-steel" x2="0" y2="1"><stop stop-color="#eef2f7"/><stop offset="1" stop-color="#9aa5b5"/></linearGradient>
        <radialGradient id="rsp-glow"><stop stop-color="#fff6c9"/><stop offset="1" stop-color="#fff6c9" stop-opacity="0"/></radialGradient>
        <linearGradient id="rsp-beam" x2="0" y2="1"><stop stop-color="#7df9ff" stop-opacity="0"/><stop offset="1" stop-color="#b8fcff" stop-opacity=".85"/></linearGradient></defs>
      <g class="rsp-dead">${line('', at(0.17, 0.17), wide ? 58 : 56, 'YOU WERE ELIMINATED BY')}${line('', at(0.4, 0.275), fitSize(killer, wide ? 210 : 170, W - 90), killer, '#ff3b4e')}${line('', at(0.49, 0.32), 50, how)}
        ${line('', at(0.66, 0.565), 54, 'RESPAWNING IN')}${[3, 2, 1].map((n) => line(`rsp-n${n}`, at(0.88, 0.68), 190, n)).join('')}</g>
      <g class="rsp-back" style="transform-box:fill-box;transform-origin:center">${line('rsp-name', at(0.14, 0.17), fitSize(name, wide ? 120 : 130, W - 90), '', '#ffe14d')}${line('', at(0.255, 0.235), 84, 'HAS RESPAWNED')}</g>`,
  })
  const front = root.querySelector('svg')
  front.setAttribute('viewBox', `${-W / 2} 0 ${W} ${H}`)
  front.style.cssText = 'position:absolute;inset:0'
  // The same kitchen twice: dead and gray behind, alive in front and let in through a growing circle.
  front.insertAdjacentHTML('beforebegin', layer('rsp-gray', kitchen) + layer('rsp-color', kitchen))
  root.querySelector('.rsp-gray').style.filter = 'grayscale(1) brightness(.36)'
  root.querySelectorAll('.rsp-gray :is(.rsp-in, .rsp-brand)').forEach((el) => el.remove())
  write('.rsp-name', name)

  move('.rsp-dead', [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], { ms: 160 })
  ;[3, 2, 1].forEach((n, i) => {
    const from = COUNT + i * STEP
    // The 3 is there from the start, so nothing is missing while the joke is read.
    if (i) move(`.rsp-n${n}`, [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: from })
    if (i < 2) move(`.rsp-n${n}`, [{ opacity: 1 }, { opacity: 0 }], { ms: 1, at: from + STEP, fill: 'forwards' })
    later(playCountdownBlip, from)
  })
  const middle = `at 50% ${((counter - 100 * size) / H) * 100}%`
  move('.rsp-dead', [{ opacity: 1 }, { opacity: 0 }], { ms: 90, at: SPAWN, fill: 'forwards' })
  move('.rsp-color', [{ clipPath: `circle(0% ${middle})` }, { clipPath: `circle(130% ${middle})` }], { ms: 480, at: SPAWN, easing: 'ease-in' })
  move('.rsp-mug', [{ opacity: 0, transform: 'translateY(-90px) scale(.6,1.5)' }, { opacity: 1, transform: 'scale(1.2,.8)', offset: 0.55 }, { opacity: 1, transform: 'none' }], { ms: 380, at: SPAWN + 60 })
  move('.rsp-back', [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1.07)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 300, at: SPAWN + 180 })

  playErrorChord()
  later(() => {
    playThump()
    playPowerUp()
  }, SPAWN)
}
