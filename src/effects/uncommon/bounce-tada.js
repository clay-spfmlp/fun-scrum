// A magic hat outside the circus at night. It finds a cable, then a sock, and then the winner.
import { confettiBurst } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playFanfare, playPop, playSqueak, playWhoosh } from '../sound'

export const duration = 3800
export const assets = []
export const stage = '#0c1038'

const TAPS = [300, 1150, 2050]
const STAR = 'M0-50 12-16 48-15 19 6 30 41 0 20-30 41-19 6-48-15-12-16Z'

const CABLE = `<path d="M-20 40C-150-60 130-120 20-200S-130-250-30-330" fill="none" stroke="#10131f" stroke-width="34"/><path d="M-20 40C-150-60 130-120 20-200S-130-250-30-330" fill="none" stroke="#5f6b8c" stroke-width="22"/>
  <g transform="translate(-30 -330) rotate(28)"><path d="M-34 6V-70H34V6Q0 26-34 6Z" fill="#2b3350" stroke="#10131f" stroke-width="7"/><path d="M-24-70V-116H24V-70Z" fill="#dfe5f2" stroke="#10131f" stroke-width="7"/><path d="M-12-100h9v12h-9ZM4-100h9v12H4Z" fill="#10131f"/></g>`
const SOCK = `<path d="M-62-330H48V-150Q48-120 82-96L122-68Q160-36 128-2T44 8L-34-50Q-62-72-62-110Z" transform="translate(-14 10)" fill="#ff7eb6" stroke="#3a0f33" stroke-width="8"/>
  <path d="M-76-320H34V-276H-76ZM-76-236H34V-204H-76ZM-76-166H34V-134H-76Z" fill="#fff4d6"/><path d="M50-90Q104-60 118-34" fill="none" stroke="#fff4d6" stroke-width="20" stroke-linecap="round"/><path d="M-20-80l24 24M4-80l-24 24" stroke="#3a0f33" stroke-width="7"/><path d="M-76-320H34V-276H-76Z" fill="none" stroke="#3a0f33" stroke-width="8"/>`

export function run(container, { winner } = {}) {
  const name = (winner || 'You').toUpperCase()
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // x 0 is the middle and y 0 the grass. The hat's opening is at RIM.
  const top = -H * (wide ? 0.88 : 0.82)
  const RIM = -430
  const every = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')

  // The tent: a striped roof and wall behind the table, cut from wedges that meet at the top.
  const [half, peak, eave] = wide ? [640, top + 76, -400] : [520, -1150, -560]
  const wedges = 14
  const at = (i, spread) => -spread + (2 * spread * i) / wedges
  const tent = every(wedges, (i) => {
    const color = i % 2 ? '#f6e6c8' : '#c3243f'
    return `<path d="M0 ${peak}L${at(i, half)} ${eave}Q${(at(i, half) + at(i + 1, half)) / 2} ${eave + 46} ${at(i + 1, half)} ${eave}Z" fill="${color}"/><path d="M${at(i, half * 0.94)} ${eave}H${at(i + 1, half * 0.94)}V10H${at(i, half * 0.94)}Z" fill="${i % 2 ? '#cdb892' : '#8c1730'}"/>`
  })
  const bulbs = (x1, y1, x2, y2, n) => {
    const sag = 90
    return `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag * 2} ${x2} ${y2}" fill="none" stroke="#05061a" stroke-width="5"/>${every(n, (i) => {
      const t = (i + 0.5) / n
      const [x, y] = [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + 4 * sag * t * (1 - t)]
      return `<g class="btd-bulb${i % 2}"><circle cx="${x}" cy="${y + 10}" r="34" fill="#ffcf5c" opacity=".22"/><circle cx="${x}" cy="${y + 10}" r="12" fill="#fff1b8"/></g>`
    })}`
  }
  const board = wide ? 1240 : 800
  const boardY = wide ? RIM - 175 : RIM - 330

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <linearGradient id="btd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a26"/><stop offset="1" stop-color="#4a2a7c"/></linearGradient>
        <linearGradient id="btd-shade" x1="0" x2="1"><stop offset="0" stop-color="#0a0628" stop-opacity=".75"/><stop offset=".45" stop-color="#0a0628" stop-opacity="0"/><stop offset="1" stop-color="#0a0628" stop-opacity=".8"/></linearGradient>
        <linearGradient id="btd-silk" x1="0" x2="1"><stop offset="0" stop-color="#0b0c14"/><stop offset=".25" stop-color="#4a5070"/><stop offset=".42" stop-color="#191b28"/><stop offset=".8" stop-color="#11121c"/><stop offset="1" stop-color="#363b55"/></linearGradient>
        <clipPath id="btd-inside"><path d="M-400 ${RIM - 700}H400V${RIM + 110}H-400Z"/></clipPath>
        <radialGradient id="btd-glow"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset=".4" stop-color="#ffb63d" stop-opacity=".45"/><stop offset="1" stop-color="#ffb63d" stop-opacity="0"/></radialGradient>
      </defs>
      <style>.btd-star,.btd-spark,.btd-glow{transform-box:fill-box;transform-origin:center}.btd-hat{transform-box:fill-box;transform-origin:50% 100%}.btd-board{transform-origin:0 ${RIM}px}.btd-wand{transform-origin:520px ${RIM - 60}px}</style>
      <path d="M${-W / 2} ${top}H${W / 2}V60H${-W / 2}Z" fill="url(#btd-sky)"/>
      ${every(60, () => `<circle cx="${Math.round((Math.random() - 0.5) * W)}" cy="${Math.round(top + Math.random() * H * 0.7)}" r="${(2 + Math.random() * 4).toFixed(1)}" fill="#fff" opacity="${(0.3 + Math.random() * 0.7).toFixed(2)}"/>`)}
      <circle cx="${W * 0.39}" cy="${top + (wide ? 120 : 190)}" r="${wide ? 66 : 80}" fill="#fff3cf"/>
      ${tent}<path d="M0 ${peak}L${half} ${eave + 14}H${half * 0.94}V10H${-half * 0.94}V${eave + 14}H${-half}Z" fill="url(#btd-shade)"/>
      <path d="M-210 10V${eave + 60}Q-150-120-250 10ZM210 10V${eave + 60}Q150-120 250 10Z" fill="#f2c14e"/>
      <path d="M0 ${peak}V${peak - 66}L64 ${peak - 44}L0 ${peak - 24}" fill="#ffd166" stroke="#ffd166" stroke-width="7"/>
      ${bulbs(-W / 2 - 20, eave - 210, -half * 0.42, eave - 130, wide ? 7 : 4)}${bulbs(half * 0.42, eave - 130, W / 2 + 20, eave - 210, wide ? 7 : 4)}
      <path d="M${-W / 2} 0Q0-46 ${W / 2} 0V${H}H${-W / 2}Z" fill="#123a35"/><path d="M${-W / 2} 40Q0-6 ${W / 2} 40V${H}H${-W / 2}Z" fill="#0c2927"/>
      <ellipse cy="34" rx="330" ry="36" fill="#04100f" opacity=".7"/>
      <path d="M-236-140H236L262 24Q220 46 176 22T88 26 0 24-88 26-176 22-262 24Z" fill="#3b2a8f"/><path d="M-236-140H-120L-140 26Q-200 46-262 24Z" fill="#2a1d6b"/>
      ${[[-150, -50], [0, -66], [150, -50]].map(([x, y]) => `<path transform="translate(${x} ${y}) scale(.6)" d="${STAR}" fill="#ffd166"/>`).join('')}
      <ellipse cy="-140" rx="246" ry="34" fill="#5a45c4"/>
      <circle class="btd-glow" cy="${RIM}" r="${wide ? 620 : 560}" fill="url(#btd-glow)"/>
      <g class="btd-hat">
        <ellipse cy="${RIM}" rx="236" ry="46" fill="#2a2d40"/><ellipse cy="${RIM}" rx="176" ry="29" fill="#03030a"/>
        <g clip-path="url(#btd-inside)"><g class="btd-cable"><g transform="translate(0 ${RIM + 40}) scale(${wide ? 0.82 : 1})">${CABLE}</g></g><g class="btd-sock"><g transform="translate(0 ${RIM + 30}) scale(${wide ? 0.95 : 1})">${SOCK}</g></g></g>
        <path d="M-176 ${RIM}Q0 ${RIM + 58} 176 ${RIM}L150-140Q0-112-150-140Z" fill="url(#btd-silk)"/><path d="M-174 ${RIM + 20}Q0 ${RIM + 78} 174 ${RIM + 20}L168 ${RIM + 76}Q0 ${RIM + 132}-168 ${RIM + 76}Z" fill="#d42a4c"/>
        <path d="M-236 ${RIM}A236 46 0 0 0 236 ${RIM}H176A176 29 0 0 1-176 ${RIM}Z" fill="#3c415c"/><path d="M-236 ${RIM}A236 46 0 0 0 236 ${RIM}" fill="none" stroke="#7b84ab" stroke-width="5"/>
      </g>
      ${every(12, (i) => `<g class="btd-spark btd-s${i}"><path transform="translate(0 ${RIM - 20}) scale(${0.6 + (i % 3) * 0.35})" d="${STAR}" fill="${['#ffd166', '#ff7eb6', '#8fe3ff'][i % 3]}"/></g>`)}
      <g class="btd-wand"><path d="M215 ${RIM - 26}L520 ${RIM - 190}" stroke="#05061a" stroke-width="34" stroke-linecap="round"/><path d="M215 ${RIM - 26}L520 ${RIM - 190}" stroke="#23263a" stroke-width="22" stroke-linecap="round"/><path d="M215 ${RIM - 26}L262 ${RIM - 51}M474 ${RIM - 165}L520 ${RIM - 190}" stroke="#fff" stroke-width="22" stroke-linecap="round"/></g>
      ${['That’s a cable.', 'That’s a sock.'].map((text, i) => `<text class="btd-say${i}" x="${wide ? -260 : 0}" y="${wide ? RIM - 170 : RIM - 480}" text-anchor="${wide ? 'end' : 'middle'}" style="font-size:${wide ? 64 : 88}px;stroke:#0a0628;stroke-width:16px;paint-order:stroke">${text}</text>`).join('')}
      <g class="btd-board"><rect x="${-board / 2}" y="${boardY - 170}" width="${board}" height="340" rx="40" fill="#8c1730" stroke="#ffd166" stroke-width="14"/><rect x="${-board / 2 + 22}" y="${boardY - 148}" width="${board - 44}" height="296" rx="26" fill="#1a0b3c"/>
        <text y="${boardY - 6}" text-anchor="middle" style="fill:#fff;font-size:${wide ? 150 : 140}px">TA-DA!</text>
        <text class="btd-name" y="${boardY + 112}" text-anchor="middle" style="fill:#ffd166;font-size:${fitSize(name, 108, board - 110)}px"></text></g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${top} ${W} ${H}`)
  write('.btd-name', name)

  move('.btd-bulb0', [{ opacity: 1 }, { opacity: 0.45 }], { ms: 420, repeat: 9, alternate: true })
  move('.btd-bulb1', [{ opacity: 0.45 }, { opacity: 1 }], { ms: 420, repeat: 9, alternate: true })
  TAPS.forEach((tap, i) => {
    move('.btd-wand', [{ transform: 'rotate(22deg)' }, { transform: 'rotate(-7deg)', offset: 0.55 }, { transform: 'rotate(22deg)' }], { ms: 300, at: tap - 165, fill: i ? 'none' : 'backwards' })
    move('.btd-hat', [{ transform: 'none' }, { transform: 'scale(1.08,.88)', offset: 0.3 }, { transform: 'scale(.95,1.07)', offset: 0.6 }, { transform: 'none' }], { ms: 260, at: tap, fill: 'none' })
    later(playPop, tap)
  })
  // Up out of the hat, a moment to be recognized, and back in.
  ;['.btd-cable', '.btd-sock'].forEach((thing, i) => {
    const [up, down] = [TAPS[i] + 90, TAPS[i + 1] - 190]
    move(thing, [{ transform: 'translateY(600px)' }, { transform: 'translateY(-26px)', offset: 0.7 }, { transform: 'none' }], { ms: 240, at: up })
    move(thing, [{ transform: 'none' }, { transform: 'translateY(600px)' }], { ms: 130, at: down, easing: 'ease-in', fill: 'forwards' })
    move(`.btd-say${i}`, [{ opacity: 0 }, { opacity: 1 }], { ms: 80, at: up + 130 })
    move(`.btd-say${i}`, [{ opacity: 1 }, { opacity: 0 }], { ms: 80, at: down, fill: 'forwards' })
  })
  later(() => playWhoosh(0.25), TAPS[0] + 90)
  later(playSqueak, TAPS[1] + 90)

  const reveal = TAPS[2] + 100
  move('.btd-glow', [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'none' }], { ms: 350, at: reveal })
  move('.btd-wand', [{ opacity: 1 }, { opacity: 0 }], { ms: 150, at: reveal + 60, fill: 'forwards' })
  move('.btd-board', [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1.1)', offset: 0.55 }, { opacity: 1, transform: 'scale(.97)', offset: 0.8 }, { opacity: 1, transform: 'none' }], { ms: 480, at: reveal })
  for (let i = 0; i < 12; i++) {
    const angle = Math.PI * (1.04 + (0.92 * i) / 11)
    const far = 620 + (i % 3) * 170
    move(`.btd-s${i}`, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.7 }, { opacity: 0, transform: `translate(${Math.cos(angle) * far}px, ${Math.sin(angle) * far}px) rotate(200deg)` }], { ms: 1100, at: reveal })
  }
  later(() => {
    playFanfare()
    confettiBurst({ colors: ['#ffd166', '#ff7eb6', '#8fe3ff', '#ffffff'], particleCount: 160, origin: { x: 0.5, y: 0.5 } })
  }, reveal)
}
