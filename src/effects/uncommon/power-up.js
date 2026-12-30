// Power Up: a mug is fitted with hero armor and charged with coffee, well past the end of the meter.
import { confettiBurst, flash, screenShake } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playClink, playPowerUp, playRiser, playRumble, playThump } from '../sound'

export const duration = 3700
export const assets = []
export const stage = '#07131f'

const PLATES = [200, 380, 560, 740] // when each piece of armor locks on
const [CHARGE, OVER, BURST] = [900, 1750, 2050]
const RINGS = 5
const LEVELS = ['ASLEEP', 'POLITE', 'AWAKE', 'HEROIC']

const mug = `
  <path d="M120-190H190Q250-190 250-120T190-50H120V-88H182Q208-88 208-120T182-152H120Z" fill="#c9d3e0"/>
  <path d="M-140-240H140V-30Q140 0 110 0H-110Q-140 0-140-30Z" fill="#f4f7fb"/><path d="M80-240H140V-30Q140 0 110 0H50Q80 0 80-30Z" fill="#c9d3e0"/>
  <ellipse cy="-240" rx="140" ry="34" fill="#dfe6ef"/><ellipse cy="-238" rx="118" ry="25" fill="#3b1d0d"/><ellipse cx="-20" cy="-234" rx="70" ry="11" fill="#7a4423"/>`

// Drawn in place on the mug; each flies in from its own side.
const ARMOR = [
  ['translateY(420px)', '<path d="M-156-74H156L146-10Q142 14 116 14H-116Q-142 14-146-10Z" fill="#b3131f"/><path d="M-156-74H156L153-54H-153Z" fill="#ffc83d"/><path d="M-60-54H60L44 14H-44Z" fill="#7d0b15"/>'],
  ['translateX(-900px)', '<path d="M-168-236-60-222-84-70H-160Z" fill="#d81e2c"/><path d="M-168-236-60-222-63-202-166-215Z" fill="#ffc83d"/><path d="M-196-250Q-120-280-110-206L-128-160Q-200-160-210-206Z" fill="#b3131f" stroke="#ffc83d" stroke-width="8"/>'],
  ['translateX(900px)', '<path d="M168-236 60-222 84-70H160Z" fill="#b3131f"/><path d="M168-236 60-222 63-202 166-215Z" fill="#ffc83d"/><path d="M196-250Q120-280 110-206L128-160Q200-160 210-206Z" fill="#8f0e19" stroke="#ffc83d" stroke-width="8"/>'],
  ['translateY(-700px)', '<path d="M-150-262Q-140-330 0-338T150-262L136-226Q0-196-136-226Z" fill="#d81e2c"/><path d="M-26-336H26L18-212H-18Z" fill="#ffc83d"/><path d="M-112-266-34-250-40-230-104-242ZM112-266 34-250 40-230 104-242Z" fill="#eaffff"/>'],
]

export function run(container, { winner } = {}) {
  const name = (winner || 'The champ').toUpperCase()
  // The stage takes the shape of the window: x 0 is the middle, y 0 is the top of the platform.
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  const top = -H * (wide ? 0.63 : 0.62)
  const x0 = wide ? -60 : -70
  // The meter ends at 9,000, some way below the top of the screen.
  const meter = { x: wide ? 470 : 300, y: 50, height: wide ? 400 : 620 }
  const room = -top + meter.y - meter.height
  const bolt = (angle, i) => `<g transform="rotate(${angle})"><path class="pwr-bolt${i % 2}" d="M0-230 24-320-14-340 20-450-6-460 30-590" fill="none" stroke="#c8fbff" stroke-width="10" stroke-linejoin="round"/></g>`

  const { root, move, write } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <radialGradient id="pwr-glow"><stop offset="0" stop-color="#e6ffff"/><stop offset=".25" stop-color="#4deaff" stop-opacity=".75"/><stop offset="1" stop-color="#0a8cff" stop-opacity="0"/></radialGradient>
        <radialGradient id="pwr-aura"><stop offset="0" stop-color="#fffbe0"/><stop offset=".3" stop-color="#ffd23f" stop-opacity=".85"/><stop offset="1" stop-color="#ff6a00" stop-opacity="0"/></radialGradient>
        <linearGradient id="pwr-fill" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#35d07f"/><stop offset=".6" stop-color="#ffd23f"/><stop offset="1" stop-color="#ff4b2b"/></linearGradient>
        <pattern id="pwr-wall" width="200" height="200" patternUnits="userSpaceOnUse"><path d="M0 0H200V200H0Z" fill="#0c2033"/><path d="M6 6H194V194H6Z" fill="#10293f"/><path d="M20 20h8v8h-8ZM172 20h8v8h-8ZM20 172h8v8h-8ZM172 172h8v8h-8Z" fill="#24506f"/></pattern>
      </defs>
      <path d="M${-W} ${top - 100}H${W}V60H${-W}Z" fill="url(#pwr-wall)"/>
      <path d="M${-W} 60H${W}V${H}H${-W}Z" fill="#081624"/><path d="M${-W} 60H${W}" stroke="#2f6f96" stroke-width="6"/>
      <g fill="none" stroke="#1d4f70" stroke-width="16"><circle cx="${x0}" cy="-170" r="330"/><circle cx="${x0}" cy="-170" r="290" stroke-width="5" stroke-dasharray="40 24"/></g>
      <circle class="pwr-glow" cx="${x0}" cy="-150" r="520" fill="url(#pwr-glow)"/>
      <g transform="translate(${x0} -150)"><g class="pwr-aura">
        ${Array.from({ length: 16 }, (_, i) => `<path d="M-60-150 0-1300 60-150Z" fill="#ffd23f" opacity="${i % 2 ? 0.35 : 0.18}" transform="rotate(${i * 22.5})"/>`).join('')}<circle r="560" fill="url(#pwr-aura)"/></g></g>
      <g transform="translate(${x0} 0)">
        <path d="M-300 40H300L340 150H-340Z" fill="#17384f"/><ellipse cy="40" rx="300" ry="52" fill="#24506f"/><ellipse cy="32" rx="262" ry="42" fill="#0c2033"/><ellipse class="pwr-pad" cy="32" rx="240" ry="36" fill="#4deaff"/>
        <g class="pwr-mug"><g transform="translate(0 34)">${mug}${ARMOR.map(([, art], i) => `<g class="pwr-plate${i}">${art}</g>`).join('')}
          <g class="pwr-core"><circle cy="-128" r="78" fill="url(#pwr-glow)"/><circle cy="-128" r="42" fill="#eaffff" stroke="#ffc83d" stroke-width="10"/><path d="M8-160-20-122H-2L-8-96 20-134H2Z" fill="#0a8cff"/></g></g></g>
        ${Array.from({ length: RINGS }, (_, i) => `<ellipse class="pwr-ring${i}" cy="40" rx="290" ry="54" fill="none" stroke="#8df6ff" stroke-width="14"/>`).join('')}
        <g transform="translate(0 -150)"><g class="pwr-bolts">${[20, 95, 160, 215, 285, 335].map(bolt).join('')}</g></g>
      </g>
      <g transform="translate(${meter.x} ${meter.y})" text-anchor="end">
        <rect x="-10" y="${-meter.height - 10}" width="100" height="${meter.height + 20}" rx="16" fill="#050d16" stroke="#7fb4d3" stroke-width="8"/>
        <rect class="pwr-fill" y="${-meter.height}" width="80" height="${meter.height}" rx="8" fill="url(#pwr-fill)" style="transform-box:fill-box;transform-origin:50% 100%"/>
        ${LEVELS.map((level, i) => `<path d="M${wide ? 104 : -36} ${(-meter.height * (i + 0.5)) / 4}h22" stroke="#7fb4d3" stroke-width="7"/>${wide ? `<text x="140" y="${(-meter.height * (i + 0.5)) / 4 + 13}" font-size="38" text-anchor="start" style="fill:#bfe6ff">${level}</text>` : ''}`).join('')}
        <g class="pwr-over"><rect y="${-meter.height - room - 60}" width="80" height="${room + 62}" fill="#ff4b2b" class="pwr-spill" style="transform-box:fill-box;transform-origin:50% 100%"/><path d="M-26 ${-meter.height + 6}-6 ${-meter.height - 34} 2 ${-meter.height + 6}ZM106 ${-meter.height + 6} 88 ${-meter.height - 34} 78 ${-meter.height + 6}Z" fill="#7fb4d3"/></g>
      </g>
      <g text-anchor="middle" stroke="#04101b" stroke-linejoin="round" paint-order="stroke">
        <g><text class="pwr-count" x="${wide ? -W / 2 + 270 : x0}" y="${wide ? -330 : top + 150}" font-size="${wide ? 130 : 150}" stroke-width="16" style="fill:#8df6ff"></text>
          <text x="${wide ? -W / 2 + 270 : x0}" y="${wide ? -270 : top + 210}" font-size="44" stroke-width="10">MG OF CAFFEINE</text></g>
        <g class="pwr-title"><text class="pwr-name" y="${wide ? 185 : 310}" font-size="${fitSize(name, 150, W * 0.84)}" stroke-width="26"></text>
          <text y="${wide ? 312 : 425}" font-size="${wide ? 140 : 104}" stroke-width="26" style="fill:#ffd23f">IS CAFFEINATED</text></g>
      </g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `${-W / 2} ${top} ${W} ${H}`)
  write('.pwr-name', name)
  const count = (n) => write('.pwr-count', n.toLocaleString('en-US'))
  count(0)

  ARMOR.forEach(([from], i) => {
    move(`.pwr-plate${i}`, [{ transform: from }, { transform: 'none' }], { ms: 260, at: PLATES[i] - 260, easing: 'ease-in' })
    move('.pwr-mug', [{ transform: 'none' }, { transform: i % 2 ? 'translateX(12px)' : 'translateY(8px)' }, { transform: 'none' }], { ms: 90, at: PLATES[i], fill: 'none' })
    later(playClink, PLATES[i])
  })
  move('.pwr-core', [{ opacity: 0 }, { opacity: 1 }], { ms: 120, at: CHARGE - 60 })
  move('.pwr-glow, .pwr-pad', [{ opacity: 0.12 }, { opacity: 1 }], { ms: BURST - CHARGE, at: CHARGE, easing: 'ease-in' })
  // Rings of light climb the mug, closer and closer together.
  for (let i = 0; i < RINGS; i++)
    move(`.pwr-ring${i}`, [{ opacity: 0, transform: 'none' }, { opacity: 1, offset: 0.2 }, { opacity: 0, transform: 'translateY(-400px)' }], { ms: 560, at: CHARGE + 190 * i })
  move('.pwr-bolts', [{ opacity: 0 }, { opacity: 0 }], { ms: 1 })
  move('.pwr-bolts', [{ opacity: 0 }, { opacity: 1 }], { ms: 200, at: BURST, fill: 'forwards' })
  move('.pwr-bolt0', [{ opacity: 1 }, { opacity: 0.1 }], { ms: 260, at: BURST, repeat: 7, alternate: true })
  move('.pwr-bolt1', [{ opacity: 0.1 }, { opacity: 1 }], { ms: 260, at: BURST, repeat: 7, alternate: true })
  move('.pwr-mug', [{ transform: 'none' }, { transform: 'translateX(5px)' }], { ms: 50, at: CHARGE + 300, repeat: 16, alternate: true, fill: 'none' })

  move('.pwr-fill', [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { ms: OVER - CHARGE, at: CHARGE, easing: 'ease-in' })
  move('.pwr-over', [{ opacity: 0 }, { opacity: 1 }], { ms: 1, at: OVER })
  move('.pwr-spill', [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { ms: BURST - OVER, at: OVER, easing: 'ease-in' })
  for (let i = 1; i <= 18; i++) later(() => count(Math.round(9001 * (i / 18) ** 2)), CHARGE + ((OVER - CHARGE) * i) / 18)

  move('.pwr-aura', [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.15)', offset: 0.3 }, { opacity: 0.9, transform: 'scale(1) rotate(25deg)' }], { ms: duration - BURST, at: BURST })
  move('.pwr-mug', [{ transform: 'none' }, { transform: 'translateY(-50px)' }], { ms: 350, at: BURST, fill: 'forwards' })
  move('.pwr-title', [{ opacity: 0, transform: 'translateY(160px)' }, { opacity: 1, transform: 'translateY(-16px)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { ms: 320, at: BURST + 80 })

  later(() => playRiser((BURST - CHARGE) / 1000), CHARGE)
  later(() => {
    flash(container, { color: '#fff3b0', duration: 260 })
    screenShake(container, { duration: 400 })
    playThump()
    playRumble(0.7)
  }, BURST)
  later(() => {
    playPowerUp()
    confettiBurst({ colors: ['#ffd23f', '#4deaff', '#d81e2c', '#ffffff'], particleCount: 120 })
  }, BURST + 200)
}
