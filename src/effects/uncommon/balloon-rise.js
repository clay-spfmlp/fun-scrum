// Up Next: enough balloons to lift the whole office off its foundations, with everybody still in it.
import { screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playChime, playFanfare, playPop, playRumble } from '../sound'

export const duration = 3800
export const assets = []
export const stage = '#6cc3f5'

const LIFT = 750
const COLORS = [['#ff9d9d', '#e8192c', '#8f0618'], ['#ffe9a0', '#ffb703', '#b06a00'], ['#a8e4ff', '#1593e6', '#07437f'], ['#c5f5a8', '#3fb84a', '#12652a'], ['#e3c2ff', '#8e44e8', '#47168a'], ['#ffc9e6', '#ff4fa3', '#9c1259']]

// One balloon around 0,0, about 100 wide, its knot at 0,68.
const balloon = (i) => `<g id="blr-${i}"><path d="M-9 74 0 60 9 74Z" fill="${COLORS[i][2]}"/><path d="M0 64C-30 52-50 22-50-8A50 54 0 0 1 50-8C50 22 30 52 0 64Z" fill="url(#blr-c${i})"/><ellipse cx="-20" cy="-32" rx="10" ry="17" transform="rotate(32 -20 -32)" fill="#fff" opacity=".85"/><path d="M36 14Q26 38 8 50" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35"/></g>`
const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle cx="-90" cy="0" r="50"/><circle cx="-25" cy="-34" r="70"/><circle cx="60" cy="-16" r="58"/><rect x="-140" y="-8" width="270" height="58" rx="29"/></g>`

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const zoom = wide ? 1 : 1.3
  const name = (winner || 'You').toUpperCase()
  const half = wide ? 520 : 310
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')

  // A round bunch: balloons spread like seeds in a sunflower, the back ones drawn first.
  const bunch = Array.from({ length: 46 }, (_, i) => {
    const reach = Math.sqrt((46 - i) / 46)
    return [Math.cos(i * 2.4) * reach * 290, -265 + Math.sin(i * 2.4) * reach * 115, i % COLORS.length]
  })
  const windows = every(10, (i) => {
    const [x, y] = [-138 + (i % 5) * 58, 34 + Math.floor(i / 5) * 62]
    return `<rect x="${x}" y="${y}" width="44" height="42" fill="${i % 3 ? '#bfe9ff' : '#ffe9a0'}"/><path d="M${x} ${y + 42}V${y}H${x + 44}L${x + 12} ${y + 42}Z" fill="#fff" opacity=".35"/>`
  })

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="blr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8fe0"/><stop offset="1" stop-color="#c9efff"/></linearGradient>
        <linearGradient id="blr-wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6d9b4"/><stop offset="1" stop-color="#c98f5e"/></linearGradient>
        <radialGradient id="blr-sun"><stop offset=".25" stop-color="#fffbe0"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient>
        ${COLORS.map(([light, mid, dark], i) => `<radialGradient id="blr-c${i}" cx=".35" cy=".28" r=".8"><stop offset="0" stop-color="${light}"/><stop offset=".45" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`).join('')}
        ${COLORS.map((_, i) => balloon(i)).join('')}
      </defs>
      <path d="M${-W} ${-H}H${W}V${H}H${-W}Z" fill="url(#blr-sky)"/>
      <circle cx="${W * 0.36}" cy="${-H * 0.34}" r="190" fill="url(#blr-sun)"/>
      <g class="blr-clouds">${every(9, (i) => cloud(((i * 0.618) % 1) * W - W / 2, H * (0.36 - i * 0.2), 0.8 + (i % 3) * 0.35))}</g>
      <g class="blr-ground"><g transform="translate(0 ${H / 2 - 70})">
        ${every(16, (i) => { const h = 90 + ((i * 73) % 170); return `<path d="M${-W / 2 + i * (W / 15) - 60} 0V${-h}h${W / 17}V0Z" fill="${i % 2 ? '#7fb0d6' : '#93c0e2'}"/>` })}
        <path d="M${-W} 0H${W}V600H${-W}Z" fill="#5aa845"/><path d="M${-W} 0H${W}V14H${-W}Z" fill="#7ccb5c"/>
        <path d="M${-170 * zoom} 0H${170 * zoom}L${150 * zoom} 60H${-150 * zoom}Z" fill="#5b3a22"/>
      </g></g>
      <g class="blr-lift"><g transform="translate(0 ${wide ? 0 : -60}) scale(${zoom})"><g class="blr-sway" style="transform-origin:0 -260px">
        <g stroke="#fff" stroke-width="2" opacity=".85">${bunch.map(([x, y]) => `<path d="M${x} ${y + 60}Q${x * 0.4} -60 0 -18" fill="none"/>`).join('')}</g>
        ${bunch.map(([x, y, c]) => `<use href="#blr-${c}" transform="translate(${x} ${y}) rotate(${x * 0.07})"/>`).join('')}
        <g class="blr-roots" stroke-linecap="round" fill="none"><path d="M-110 175v44q0 16 18 16M95 175v62" stroke="#8b97a8" stroke-width="13"/><path d="M-20 175q-14 30 4 58t-6 46M40 175q18 26 2 50" stroke="#2a2f3d" stroke-width="6"/></g>
        <path d="M-150 172H150L118 196 70 186 20 204-40 188-100 200Z" fill="#5b3a22"/>
        <path d="M-150 0H150V178H-150Z" fill="url(#blr-wall)"/><path d="M-166-20H166V8H-166Z" fill="#8c4a2f"/><path d="M-22-44H22V-18H-22Z" fill="#a85b3b"/>${windows}
      </g></g></g>
      <g class="blr-banner"><g transform="translate(0 ${wide ? 330 : H * 0.29})">
        <path d="M${-half + 40}-80L-120-${wide ? 150 : 190}M${half - 40}-80L120-${wide ? 150 : 190}" stroke="#fff" stroke-width="5"/>
        <path d="M${-half - 70}-50H${-half + 40}V106H${-half - 70}L${-half - 30} 28ZM${half + 70}-50H${half - 40}V106H${half + 70}L${half + 30} 28Z" fill="#a30f22"/>
        <path d="M${-half}-86Q0-60 ${half}-86V82Q0 108 ${-half} 82Z" fill="#e8192c"/><path d="M${-half}-72Q0-46 ${half}-72M${-half} 68Q0 94 ${half} 68" fill="none" stroke="#ffd166" stroke-width="5"/>
        <text class="blr-name" y="20" text-anchor="middle" font-size="${fitSize(name, 92, half * 1.85)}"></text><text y="72" text-anchor="middle" font-size="46" style="fill:#ffd166">${winner ? 'IS' : 'ARE'} UP NEXT</text>
      </g></g>
      ${every(9, (i) => `<g class="blr-loose${i}"><g transform="translate(${(i % 2 ? 1 : -1) * W * (0.3 + ((i * 0.37) % 0.19))} ${H / 2 + 130}) scale(${1 + (i % 3) * 0.45})"><path d="M0 70q14 50-4 90t6 80" fill="none" stroke="#fff" stroke-width="2"/><use href="#blr-${i % COLORS.length}"/></g></g>`)}`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${-H / 2} ${W} ${H}`)
  write('.blr-name', name)

  // The office starts with its floor on the ground, pulls twice, and comes loose.
  const start = H / 2 - 70 - 178 * zoom + (wide ? 0 : 60)
  const up = (y) => ({ transform: `translateY(${y}px)` })
  move('.blr-roots', [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: LIFT })
  move('.blr-lift', [up(start), { ...up(start - 14), offset: 0.3 }, { ...up(start), offset: 0.5 }, { ...up(start - 20), offset: 0.8 }, up(start)], { ms: LIFT - 150, at: 150, easing: 'ease-in-out' })
  move('.blr-lift', [up(start), up(wide ? 14 : 0)], { ms: 1100, at: LIFT, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'forwards' })
  move('.blr-sway', [{ transform: 'rotate(0deg)' }, { transform: 'rotate(2.5deg)', offset: 0.3 }, { transform: 'rotate(-2deg)', offset: 0.7 }, { transform: 'rotate(1deg)' }], { ms: duration - LIFT, at: LIFT, easing: 'ease-in-out' })
  move('.blr-ground', [up(0), up(H * 0.75)], { ms: 1500, at: LIFT + 250, easing: 'ease-in' })
  move('.blr-clouds', [up(0), up(H * 0.5)], { ms: duration - LIFT, at: LIFT, easing: 'ease-in' })
  move('.blr-banner', [{ transform: 'translateY(-120px) scaleY(0)', opacity: 0 }, { transform: 'translateY(10px) scaleY(1.05)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { ms: 380, at: LIFT + 800 })
  for (let i = 0; i < 9; i++) move(`.blr-loose${i}`, [up(0), up(-H * 1.6)], { ms: 2300 + (i % 4) * 300, at: 100 + i * 230, easing: 'linear' })

  later(() => playRumble(1.1), 150)
  later(() => {
    playPop()
    screenShake(container, { duration: 260 })
  }, LIFT)
  later(() => playChime([392, 523.25, 659.25, 783.99]), LIFT + 250)
  later(playFanfare, LIFT + 1000)
}
