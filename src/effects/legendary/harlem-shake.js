// Harlem Shake: a quiet office where one chair in a helmet dances alone, until the bass drops and
// the whole office joins in around the clip.
import { confettiBurst, flash } from '../primitives'
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playSample } from '../sound'

const CLIP = '/images/harlem-shake.webp'
const MUSIC = '/sounds/the-harlem-shake.mp3'

export const duration = 7200
export const assets = [CLIP, MUSIC]
export const stage = '#33475c'

// Measured from the track, started at 13.5 s: the bass lands at 2300 ms and a beat lasts 429 ms.
const START = 13.5
const DROP = 2300
const BEAT = 429
const NAME = 6 * BEAT

const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
// Looks random, but is the same every time.
const scatter = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5) % 1

// --- Things in the office. Each stands on 0,0 and is at most 400 wide and 460 high. -------------

const WHEELS = `<path d="M0-66L-88-20M0-66L-40-8M0-66L40-8M0-66L88-20" stroke="#20242e" stroke-width="13" stroke-linecap="round"/>
  ${[[-88, -13], [-40, -3], [40, -3], [88, -13]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#12151c"/><circle cx="${x}" cy="${y}" r="5" fill="#697180"/>`).join('')}
  <path d="M-10-130h20v68h-20z" fill="#59616f"/><path d="M-10-130h7v68h-7z" fill="#a9b2c0"/>`

// Seen from behind, the way you see a colleague who has not noticed anything.
const chair = (light, dark, extra = '') => `${WHEELS}
  <path d="M-88-152h176q12 0 8 14l-6 14q-4 8-14 8H-76q-10 0-14-8l-6-14q-4-14 8-14z" fill="${dark}"/>
  <path d="M-98-140v-72M98-140v-72" stroke="#20242e" stroke-width="13"/><path d="M-116-216h38M78-216h38" stroke="#20242e" stroke-width="19" stroke-linecap="round"/>
  <path d="M-14-190h28v60h-28z" fill="#20242e"/>
  <path d="M-62-352Q0-368 62-352q20 4 22 26l8 118q0 28-26 32-66 10-132 0-26-4-26-32l8-118q2-22 22-26z" fill="${dark}"/>
  <path d="M-56-340Q0-354 56-340q14 3 16 20l7 106q0 20-18 23-61 8-122 0-18-3-18-23l7-106q2-17 16-20z" fill="${light}"/>
  <path d="M-52-332Q0-345 50-333" stroke="#fff" stroke-opacity=".45" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${times(4, (i) => `<path d="M${-66 - i * 2} ${-300 + i * 27}q${66 + i * 2} 11 ${132 + i * 4} 0" stroke="${dark}" stroke-width="5" fill="none" opacity=".6"/>`)}${extra}`

const HEADPHONES = '<path d="M-52-318V-352a52 50 0 0 1 104 0v34" stroke="#20242e" stroke-width="13" fill="none"/><rect x="-68" y="-336" width="30" height="50" rx="13" fill="#ff5d73"/><rect x="38" y="-336" width="30" height="50" rx="13" fill="#ff5d73"/>'
const HOODIE = '<path d="M-70-362q70-34 140 0l26 52 14 118q-20 12-36 4l-4 24q-70 14-140 0l-4-24q-16 8-36-4l14-118z" fill="#7a5ccf"/><path d="M-46-366q46 62 92 0-10 56-46 58t-46-58z" fill="#5a3fa8"/><path d="M-72-300l-6 108M72-300l6 108" stroke="#5a3fa8" stroke-width="6"/><text y="-222" text-anchor="middle" font-size="42" style="fill:#d9ccff">{ }</text>'

// The one that dances. It faces us, wears a helmet and waves its armrests.
const DANCER = `${WHEELS}<g class="hs-body" style="transform-box:fill-box;transform-origin:50% 100%">
  <path d="M-62-352Q0-368 62-352q20 4 22 26l8 118q0 28-26 32-66 10-132 0-26-4-26-32l8-118q2-22 22-26z" fill="#a81f35"/>
  <path d="M-54-338Q0-352 54-338q14 3 16 20l7 100q0 20-18 23-59 8-118 0-18-3-18-23l7-100q2-17 16-20z" fill="#f2415a"/>
  <path d="M-36-322l-6 124M0-328v132M36-322l6 124" stroke="#a81f35" stroke-width="5" opacity=".6"/>
  <g class="hs-arm-l" style="transform-box:fill-box;transform-origin:100% 100%"><path d="M-84-146l-26-74" stroke="#20242e" stroke-width="15" stroke-linecap="round"/><path d="M-138-222h54" stroke="#20242e" stroke-width="23" stroke-linecap="round"/><path d="M-134-227h44" stroke="#69748a" stroke-width="5" stroke-linecap="round"/></g>
  <g class="hs-arm-r" style="transform-box:fill-box;transform-origin:0 100%"><path d="M84-146l26-74" stroke="#20242e" stroke-width="15" stroke-linecap="round"/><path d="M84-222h54" stroke="#20242e" stroke-width="23" stroke-linecap="round"/><path d="M90-227h44" stroke="#69748a" stroke-width="5" stroke-linecap="round"/></g>
  <path d="M-86-176Q0-192 86-176q20 5 20 32 0 24-22 27-84 12-168 0-22-3-22-27 0-27 20-32z" fill="#f2415a"/><path d="M-106-140q0 20 22 23 84 12 168 0 22-3 22-23-106 18-212 0z" fill="#a81f35"/>
  <path d="M-78-168q78-13 150 0" stroke="#ffb0bb" stroke-width="7" fill="none" stroke-linecap="round"/>
  <g class="hs-helmet" style="transform-box:fill-box;transform-origin:50% 90%">
    <path d="M-80-366a80 80 0 0 1 160 0l-5 42q-5 27-33 29h-84q-28-2-33-29z" fill="url(#hs-shell)" stroke="#1a1d26" stroke-width="5"/>
    <path d="M-17-445q17-4 34 0v54h-34z" fill="#f2415a"/>
    <path d="M-68-388q68-19 136 0 8 2 7 13l-4 21q-2 13-15 16-56 11-112 0-13-3-15-16l-4-21q-1-11 7-13z" fill="#141a2b"/>
    <path d="M-56-378q38-11 74-9l-24 42q-26 0-46-5-8-2-9-10z" fill="#5fc4ff" opacity=".6"/><path d="M34-385l12 2-22 40-12 1z" fill="#bfe8ff" opacity=".7"/>
    <path d="M-28-310h56M-20-322h40" stroke="#1a1d26" stroke-width="6" stroke-linecap="round"/>
  </g></g>`

const CODE = ['#ff8fa3', '#8fe388', '#7cc7ff', '#ffd479', '#c9a7ff']
const screen = (seed) => times(6, (i) => {
  const [a, b, indent] = [30 + scatter(seed + i) * 46, 24 + scatter(seed + i * 7) * 50, (i % 3) * 14]
  return `<path d="M${-86 + indent} ${-138 + i * 17}h${a}" stroke="${CODE[(i + seed) % 5]}" stroke-width="7"/><path d="M${-78 + indent + a} ${-138 + i * 17}h${b}" stroke="#7384a3" stroke-width="7"/>`
})
const monitor = (seed) => `<path d="M-46 0h92l-9-13h-74z" fill="#8d97a8"/><path d="M-13-40h26v30h-26z" fill="#6c7687"/>
  <rect x="-108" y="-166" width="216" height="134" rx="10" fill="#1b202c"/><rect x="-99" y="-157" width="198" height="114" rx="4" fill="#26314a"/>${screen(seed)}<path d="M30-157h50l-60 114h-50z" fill="#fff" opacity=".07"/>`
const mug = (color) => `<path d="M20-34h9q15 0 15 12T29-9h-9" stroke="${color}" stroke-width="7" fill="none"/><path d="M-20-44h42v37q0 7-7 7h-28q-7 0-7-7z" fill="${color}"/><path d="M-14-38h7v28h-7z" fill="#fff" opacity=".4"/>`

const desk = (seed, color) => `<ellipse cy="2" rx="185" ry="16" fill="#000" opacity=".25"/>
  <path d="M-160-180h16V0h-16zM144-180h16V0h-16z" fill="#4a3a35"/><path d="M42-180h104v124H42z" fill="#b98a5e"/><path d="M42-122h104M84-152h20M84-94h20" stroke="#6f4c30" stroke-width="6"/>
  <path d="M-178-198h356v22h-356z" fill="#dfae78"/><path d="M-178-180h356v7h-356z" fill="#8a5f3c"/>
  <g transform="translate(-18 -198)">${monitor(seed)}</g><g transform="translate(130 -198)">${mug(color)}</g>
  <path d="M-164-198v-36h13v36zM-149-198v-46h11v46zM-136-198v-32h10v32z" fill="${color}" opacity=".85"/>`

const LEAF = 'M0 0C-54-34-58-104 0-152 58-104 54-34 0 0z'
const PLANT = `<ellipse rx="66" ry="10" fill="#000" opacity=".25"/>
  ${[[-62, 1, '#1f7d50'], [62, 1, '#1f7d50'], [-34, 1.25, '#2b9c62'], [36, 1.2, '#2b9c62'], [-84, 0.8, '#3cb878'], [84, 0.8, '#3cb878'], [0, 1.45, '#3cb878']].map(([turn, size, color]) => `<g transform="translate(0 -112) rotate(${turn}) scale(${size})"><path d="${LEAF}" fill="${color}"/><path d="M0 0V-138M0-50l-26-22M0-50l26-22M0-88l-24-20M0-88l24-20" stroke="#125638" stroke-width="4" fill="none"/></g>`).join('')}
  <path d="M-58-122H58L44-8q-1 8-10 8h-68q-9 0-10-8z" fill="#f4efe6"/><path d="M12-122h46L44-8q-1 8-10 8H4z" fill="#cfc4b4"/><path d="M-64-134H64v22H-64z" fill="#fffaf0"/>`

const CABINET = `<ellipse rx="90" ry="10" fill="#000" opacity=".25"/><rect x="-78" y="-290" width="156" height="286" rx="7" fill="#5b7488"/><path d="M50-290h21q7 0 7 7V-11q0 7-7 7H50z" fill="#465b6d"/>
  ${times(3, (i) => `<g class="hs-drawer${i}"><rect x="-68" y="${-280 + i * 91}" width="136" height="82" rx="5" fill="#86a3b8" stroke="#3a4c5c" stroke-width="4"/><rect x="-30" y="${-266 + i * 91}" width="60" height="22" fill="#fff"/><path d="M-26 ${-226 + i * 91}h52" stroke="#2b3845" stroke-width="9" stroke-linecap="round"/><text y="${-249 + i * 91}" text-anchor="middle" font-size="18" style="fill:#33404d">${['TODO', 'TBD', 'LOL'][i]}</text></g>`)}`

const PRINTER = `<ellipse rx="120" ry="10" fill="#000" opacity=".25"/><rect x="-108" y="-150" width="216" height="146" rx="9" fill="#cdd5de"/><path d="M-108-76h216M-108-40h216" stroke="#8b97a5" stroke-width="5"/><path d="M-26-56h52M-26-20h52" stroke="#5d6876" stroke-width="7" stroke-linecap="round"/>
  <g class="hs-lid" style="transform-box:fill-box;transform-origin:0 100%"><path d="M-114-252h228q8 0 8 8v34h-244v-34q0-8 8-8z" fill="#eef2f6"/><path d="M-122-214h244v10h-244z" fill="#9aa6b4"/></g>
  <rect x="-116" y="-206" width="232" height="60" rx="6" fill="#e2e8ee"/><rect x="-100" y="-196" width="150" height="38" rx="4" fill="#16331f"/><text x="-25" y="-169" text-anchor="middle" font-size="19" style="fill:#7dff9b">PC LOAD LETTER</text><circle cx="78" cy="-177" r="13" fill="#ff5d73"/>
  <path d="M-72-136h144v12h-144z" fill="#39424e"/><path class="hs-paper" d="M-60-130h120l8 66H-68z" fill="#fff"/>`

const DUCK = `<ellipse rx="66" ry="8" fill="#000" opacity=".25"/><path d="M-84-70q-12 66 52 70H34q50-4 48-52-1-30-28-40-14 14-44 10-52-2-94 12z" fill="#ffc928"/><path d="M-84-70q-12 66 52 70H34q50-4 48-52-50 60-166-18z" fill="#f09d12"/>
  <path d="M-46-54q38-18 66 4-14 30-44 26-24-6-22-30z" fill="#ffdc64"/><circle cx="40" cy="-116" r="45" fill="#ffd23f"/><path d="M78-124q36-4 40 8-6 18-42 14z" fill="#ff7a2e"/><circle cx="52" cy="-126" r="9" fill="#1d1a18"/><circle cx="55" cy="-129" r="3" fill="#fff"/><path d="M14-146q14-14 32-10" stroke="#fff3b8" stroke-width="7" fill="none" stroke-linecap="round"/>`

const LAMP = `<ellipse rx="70" ry="9" fill="#000" opacity=".25"/><path d="M-60-6q0-20 60-20T60-6z" fill="#1f8a86"/><path d="M0-24L-52-140 34-232" stroke="#cbd5dd" stroke-width="13" fill="none" stroke-linejoin="round"/><circle cx="-52" cy="-140" r="13" fill="#1f8a86"/>
  <path d="M44-214L190 0H-20z" fill="#fff2a8" opacity=".28"/><g transform="translate(34 -232) rotate(-28)"><path d="M-28-30h56l34 66H-62z" fill="#2fb5ae"/><path d="M-28-30h20l-20 66h-34z" fill="#84e0d8"/><ellipse cy="37" rx="61" ry="12" fill="#fff6c9"/></g>`

const COOLER = `<ellipse rx="66" ry="9" fill="#000" opacity=".25"/><rect x="-56" y="-216" width="112" height="212" rx="9" fill="#f1f5f8"/><path d="M26-216h21q9 0 9 9V-13q0 9-9 9H26z" fill="#c6d2dc"/><rect x="-38" y="-190" width="76" height="60" rx="5" fill="#6b7d8c"/><path d="M-20-190v18M20-190v18" stroke-width="11" stroke="#ff5d73"/><path d="M20-190v18" stroke-width="11" stroke="#3f9cff"/>
  <path d="M-24-216h48v-16q30-6 30-34v-84q0-24-24-24h-60q-24 0-24 24v84q0 28 30 34z" fill="#6cc6ff" opacity=".85"/><path d="M-40-344v70" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".75"/><circle cx="10" cy="-290" r="8" fill="#fff" opacity=".7"/><circle cx="26" cy="-320" r="6" fill="#fff" opacity=".7"/>`

const sign = (days, color) => `<path d="M-70-200L0-236 70-200" stroke="#20242e" stroke-width="5" fill="none"/><rect x="-170" y="-200" width="340" height="196" rx="14" fill="#fffdf5" stroke="#20242e" stroke-width="7"/><path d="M-166-188q0-8 8-8h316q8 0 8 8v52h-332z" fill="#1f9e5f"/>
  <text y="-155" text-anchor="middle" font-size="31" style="fill:#fff">DAYS WITHOUT</text><text x="-60" y="-86" text-anchor="middle" font-size="31" style="fill:#20242e">A DANCE</text><text x="-60" y="-48" text-anchor="middle" font-size="31" style="fill:#20242e">INCIDENT</text>
  <rect x="38" y="-122" width="116" height="100" rx="8" fill="#20242e"/><text x="96" y="-48" text-anchor="middle" font-size="${days > 99 ? 58 : 92}" style="fill:${color}">${days}</text>`

const status = (text, size, busy = true) => {
  const width = text.length * size * 0.56 + size * 2
  return `<rect x="${-width / 2}" y="${-size * 1.6}" width="${width}" height="${size * 1.6}" rx="${size * 0.8}" fill="#fff"/><path d="M-14-2h28L0 16z" fill="#fff"/><circle cx="${-width / 2 + size * 0.85}" cy="${-size * 0.8}" r="${size * 0.3}" fill="${busy ? '#e5354f' : '#21b35f'}"/><text x="${size * 0.45}" y="${-size * 0.45}" text-anchor="middle" font-size="${size}" style="fill:#20242e;font-weight:700">${text}</text>`
}

// The room itself: x 0 is the middle, y 0 the top of the screen.
function room(W, H, wide) {
  const floor = wide ? 590 : 960
  const [wx, wy, ww, wh] = wide ? [30 - W / 2, 40, W / 2 + 100, 400] : [-110, 70, 510, 520]
  const [cx, cy, cr] = wide ? [W * 0.169, 130, 74] : [-270, 170, 96]
  return `<defs>
    <linearGradient id="hs-shell" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#aeb9ca"/></linearGradient>
    <linearGradient id="hs-wall" x2="0" y2="1"><stop stop-color="#3c566e"/><stop offset="1" stop-color="#6f8ea3"/></linearGradient>
    <linearGradient id="hs-sky" x2="0" y2="1"><stop stop-color="#5a6fc0"/><stop offset=".55" stop-color="#ff9e80"/><stop offset="1" stop-color="#ffe0a0"/></linearGradient>
    <linearGradient id="hs-floor" x2="0" y2="1"><stop stop-color="#8a6350"/><stop offset="1" stop-color="#4d3440"/></linearGradient>
    <linearGradient id="hs-light" x2="0" y2="1"><stop stop-color="#ffeebc" stop-opacity=".5"/><stop offset="1" stop-color="#ffeebc" stop-opacity="0"/></linearGradient>
    <clipPath id="hs-pane"><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}"/></clipPath></defs>
    <rect x="${-W}" y="-60" width="${W * 2}" height="${floor + 60}" fill="url(#hs-wall)"/>
    <g clip-path="url(#hs-pane)"><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="url(#hs-sky)"/><circle cx="${wx + ww * 0.62}" cy="${wy + wh * 0.62}" r="58" fill="#fff3c4"/>
      ${times(Math.ceil(ww / 78), (i) => {
        const top = wy + wh * (0.42 + scatter(i + 3) * 0.36)
        return `<rect x="${wx + i * 78}" y="${top}" width="74" height="${wh}" fill="${i % 2 ? '#5b4a86' : '#45396e'}"/>${times(8, (n) => (scatter(i * 9 + n) > 0.45 ? `<rect x="${wx + i * 78 + 14 + (n % 2) * 28}" y="${top + 18 + (n >> 1) * 36}" width="16" height="20" fill="#ffd98a"/>` : ''))}`
      })}</g>
    <path d="M${wx} ${wy}h${ww}v${wh}h${-ww}z${times(wide ? 2 : 1, (i) => `M${wx + (ww * (i + 1)) / (wide ? 3 : 2)} ${wy}v${wh}`)}M${wx} ${wy + wh * 0.3}h${ww}" fill="none" stroke="#eef1ea" stroke-width="14"/><path d="M${wx - 18} ${wy + wh + 10}h${ww + 36}" stroke="#fffdf5" stroke-width="20"/>
    <circle cx="${cx}" cy="${cy}" r="${cr}" fill="#fffdf5" stroke="#20242e" stroke-width="10"/>${times(12, (i) => `<path d="M${cx} ${cy - cr + 12}v12" stroke="#20242e" stroke-width="6" transform="rotate(${i * 30} ${cx} ${cy})"/>`)}
    <path d="M${cx} ${cy}V${cy - cr * 0.62}M${cx} ${cy}h${-cr * 0.45}" stroke="#20242e" stroke-width="8" stroke-linecap="round"/><g class="hs-tick" style="transform-origin:${cx}px ${cy}px"><path d="M${cx} ${cy + 14}V${cy - cr * 0.7}" stroke="#e5354f" stroke-width="5"/></g>
    <rect x="${-W}" y="${floor}" width="${W * 2}" height="${H}" fill="url(#hs-floor)"/>${times(15, (i) => `<path d="M${(i - 7) * 90} ${floor}L${(i - 7) * 330} ${H + 60}" stroke="#2c1c2a" stroke-opacity=".3" stroke-width="4"/>`)}
    <rect x="${-W}" y="${floor - 18}" width="${W * 2}" height="20" fill="#e8e2d6"/>
    <path d="M${wx + 60} ${floor + 30}h${ww * 0.8}l-120 ${H - floor - 90}h${-ww * 0.8}z" fill="#ffd9a0" opacity=".16"/>
    ${(wide ? [-W * 0.28, 0, W * 0.28] : [-215, 215]).map((x) => `<path d="M${x - 60} 40h120L${x + 230} ${floor + 60}H${x - 230}z" fill="url(#hs-light)" opacity=".55"/><path d="M${x} -60V6" stroke="#20242e" stroke-width="6"/><path d="M${x - 62} 42q4-44 62-44t62 44z" fill="#f2b33d"/><ellipse cx="${x}" cy="42" rx="62" ry="9" fill="#fff6c9"/>`).join('')}`
}

// Two lines for a long name on a phone, cut at the space nearest the middle.
function nameLines(name, wide) {
  const spaces = [...name.matchAll(/ /g)].map((m) => m.index)
  if (wide || name.length < 13 || !spaces.length) return [name]
  const cut = spaces.reduce((a, b) => (Math.abs(b - name.length / 2) < Math.abs(a - name.length / 2) ? b : a))
  return [name.slice(0, cut), name.slice(cut + 1)]
}

export function run(container, { winner } = {}) {
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth()
  // Further apart on a wider screen.
  const apart = wide ? W / 1600 : 1
  const unit = window.innerWidth / W
  const H = window.innerHeight / unit
  const box = `${-W / 2} 0 ${W} ${H}`

  playSample(MUSIC, { start: START, maxDuration: duration })
  const { root, move } = scene(container, { duration, background: stage, svg: room(W, H, wide) })
  root.firstElementChild.setAttribute('viewBox', box)

  const layer = (className) => {
    const el = document.createElement('div')
    el.className = className
    el.style.cssText = 'position:absolute;inset:0'
    root.appendChild(el)
    return el
  }
  // Every thing is a small picture of its own, so a phone can move them all without redrawing any.
  const put = (parent, art, className, x, y, size = 1) => {
    parent.insertAdjacentHTML('beforeend', `<svg class="${className}" viewBox="-200 -460 400 480">${art}</svg>`)
    parent.lastElementChild.style.cssText = `inset:auto;left:${(x + W / 2 - 200 * size) * unit}px;top:${(y - 460 * size) * unit}px;width:${400 * size * unit}px;height:${480 * size * unit}px;transform-origin:50% 95.8%;will-change:transform`
  }
  const dance = (ms, repeat, at = 0) => {
    const swing = (selector, from, to) => move(selector, [{ transform: from }, { transform: to }], { ms, at, repeat, alternate: true, easing: 'ease-in-out' })
    swing('.hs-body', 'translateX(-20px) rotate(-9deg)', 'translateX(20px) rotate(9deg)')
    swing('.hs-helmet', 'rotate(17deg)', 'rotate(-17deg)')
    swing('.hs-arm-l', 'rotate(-8deg)', 'rotate(48deg)')
    swing('.hs-arm-r', 'rotate(-48deg)', 'rotate(8deg)')
  }

  // Nobody looks up.
  const quiet = layer('hs-quiet')
  quiet.style.transformOrigin = '50% 70%'
  const pill = wide ? 34 : 45
  const seats = [
    ['In a meeting', '#4f8fd6', '#2f5f9c', HEADPHONES, '#ff5d73'],
    ['Deep work', '#e0963f', '#9c5f1f', HOODIE, '#6cc6ff'],
    ['Do not disturb', '#4fae8e', '#2c7560', '', '#ffd23f'],
    ['At lunch', '#8a93a6', '#565f72', '', '#8fe388'],
  ]
  const spots = wide ? [-632 * apart, -282 * apart, 282 * apart, 632 * apart] : [-218, 218]
  const deskY = wide ? 690 : 1060
  spots.forEach((x, i) => put(quiet, desk(i * 3 + 1, seats[i][4]), 'hs-desk', x, deskY, 0.98))
  spots.forEach((x, i) => {
    put(quiet, chair(seats[i][1], seats[i][2], seats[i][3]), 'hs-chair', x - 14, deskY + 88, 0.78)
    put(quiet, status(seats[i][0], pill), 'hs-status', x, deskY - 378)
  })
  put(quiet, sign(214, '#7dff9b'), 'hs-sign', wide ? 575 * apart : -268, wide ? 232 : 548, wide ? 0.86 : 0.88)
  put(quiet, PLANT, 'hs-plant', wide ? -740 * apart : -345, wide ? 880 : 1640, wide ? 0.95 : 1.35)
  if (!wide) put(quiet, CABINET, 'hs-cabinet', 345, 1640, 1.15)
  else put(quiet, COOLER, 'hs-cooler', 738 * apart, 880, 0.95)
  const [soloY, solo] = wide ? [872, 1.35] : [1640, 1.42]
  put(quiet, `<ellipse rx="130" ry="14" fill="#000" opacity=".3"/>${DANCER}`, 'hs-solo', 0, soloY, solo)
  const above = soloY - 462 * solo
  put(quiet, status('Available', pill, false), 'hs-free', 0, above)
  put(quiet, status('do the harlem shake', pill * 1.15, false), 'hs-words', 0, above)
  // The solo dance keeps time with the track, half a beat for each side.
  dance(BEAT / 2, 11)
  move('.hs-tick', times(6, (i) => `${i * 6} `).trim().split(' ').map((turn) => ({ transform: `rotate(${turn}deg)`, easing: 'steps(1)' })), { ms: DROP })
  move('.hs-free', [{ opacity: 1 }, { opacity: 0 }], { ms: 60, at: 1450 })
  move('.hs-words', [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { ms: 180, at: 1450 })
  move('.hs-quiet', [{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }], { ms: DROP, easing: 'ease-in' })

  later(() => {
    quiet.remove()
    flash(container, { color: '#ffffff', duration: 160 })
    mayhem()
  }, DROP)

  function mayhem() {
    const left = duration - DROP
    const beats = Math.ceil(left / BEAT)

    // The same room with the lights off and the party lights on.
    const lights = layer('hs-lights')
    lights.innerHTML = `<div style="position:absolute;inset:0;background:rgba(28,8,58,.62)"></div>
      <div class="hs-beams" style="position:absolute;left:50%;top:50%;width:200vmax;height:200vmax;margin:-100vmax;will-change:transform;background:repeating-conic-gradient(#ff2e88 0 9deg,#0000 11deg 30deg,#23d5ff 32deg 39deg,#0000 41deg 60deg,#ffd23f 62deg 69deg,#0000 71deg 90deg);opacity:.5"></div>`
    move('.hs-beams', [{ transform: 'rotate(0)' }, { transform: 'rotate(120deg)' }], { ms: left, easing: 'linear' })

    const size = wide ? H : W
    const clipTop = (H - size) / 2
    const clip = layer('hs-clip')
    clip.style.cssText = `position:absolute;left:${((W - size) / 2) * unit}px;top:${clipTop * unit}px;width:${size * unit}px;height:${size * unit}px;will-change:transform;box-shadow:0 0 ${70 * unit}px #000`
    clip.innerHTML = `<img src="${CLIP}" alt="" style="width:100%;height:100%;display:block">`
    // A push on every beat, and a camera held by somebody who is dancing too.
    const jitter = times(beats * 2, (i) => `${(scatter(i) - 0.5) * 26},${(scatter(i + 50) - 0.5) * 22},${(scatter(i + 90) - 0.5) * 3} `).trim().split(' ')
    move('.hs-clip', jitter.map((at, i) => {
      const [x, y, turn] = at.split(',')
      return { transform: `translate(${x * unit}px, ${y * unit}px) rotate(${turn}deg) scale(${i % 2 ? 1.02 : 1.1})` }
    }), { ms: beats * BEAT, easing: 'linear' })

    // [art, x, y, size, height of the jump, dance]
    const SEAT = chair('#4f8fd6', '#2f5f9c', HEADPHONES)
    const edge = clipTop + 12
    const cast = wide
      ? [
          [SEAT, -650, 470, 0.72, 90, 'flip'], [sign(0, '#ff5d73'), -640, 190, 0.8, 10, 'hop'], [LAMP, -480, 470, 0.7, 110, 'hop'],
          [monitor(4), 560, 175, 0.95, 60, 'hop'], [DUCK, 490, 480, 0.75, 130, 'flip'],
          [CABINET, -690, 885, 1.05, 60, 'hop'], [COOLER, 715, 885, 0.98, 80, 'hop'], [PLANT, -520, 895, 1.05, 110, 'hop'],
          [PRINTER, 555, 895, 1.05, 70, 'hop'], [DUCK, -370, 905, 0.75, 150, 'flip'], [DUCK, 372, 905, 0.6, 170, 'hop'],
        ]
      : [
          [LAMP, 330, edge, 0.95, 60, 'hop'], [SEAT, -330, edge, 0.92, 70, 'flip'], [sign(0, '#ff5d73'), 10, 236, 0.92, 8, 'hop'], [DUCK, -110, edge, 0.95, 60, 'hop'], [DUCK, 130, edge, 0.75, 80, 'flip'],
          [PLANT, -205, H - 25, 1.05, 70, 'hop'], [COOLER, 215, H - 25, 0.95, 60, 'hop'], [PRINTER, -325, H - 5, 1.08, 60, 'hop'], [CABINET, 345, H - 5, 1.05, 70, 'hop'],
        ]
    const party = layer('hs-party')
    cast.forEach(([art, x, y, scale, jump, kind], i) => {
      const name = `hs-party${i}`
      put(party, art, name, x * apart, y, scale)
      const up = -jump * unit
      const squash = (turn, face) => ({ transform: `translateY(0) rotate(${turn}deg) scale(${1.14 * face}, .84)`, easing: 'cubic-bezier(.2,.7,.4,1)' })
      const high = (turn, face) => ({ transform: `translateY(${up}px) rotate(${turn}deg) scale(${0.94 * face}, 1.08)`, easing: 'cubic-bezier(.6,0,.8,.3)' })
      const tilt = i % 2 ? 11 : -11
      const other = kind === 'flip' ? -1 : 1
      // Everything lands on the beat.
      move(`.${name}`, [squash(tilt, 1), high(-tilt * 1.4, 1), squash(-tilt, other), high(tilt * 1.4, other), squash(tilt, 1)], { ms: BEAT * 2, repeat: beats, easing: 'linear' })
    })
    // The one who started it all is still at it.
    put(party, DANCER, 'hs-star', wide ? 672 * apart : 0, wide ? 540 : H - 10, 0.98)
    dance(BEAT / 2, beats * 2)
    ;[0, 1, 2].forEach((i) => move(`.hs-drawer${i}`, [{ transform: 'none' }, { transform: `translateX(${i % 2 ? -46 : 46}px)` }], { ms: BEAT, repeat: beats, alternate: true, easing: 'ease-in-out' }))
    move('.hs-lid', [{ transform: 'rotate(0)' }, { transform: 'rotate(-32deg)' }], { ms: BEAT / 2, repeat: beats * 2, alternate: true })
    move('.hs-paper', [{ transform: 'none', opacity: 1 }, { transform: 'translate(-90px,-170px) rotate(-60deg)', opacity: 0 }], { ms: BEAT, repeat: beats, easing: 'ease-out' })

    ;[0, 2, 4, 6, 8].forEach((beat) => later(() => {
      const colors = ['#ff2e88', '#23d5ff', '#ffd23f', '#8fe388']
      confettiBurst({ colors, particleCount: 60, spread: 80, angle: 60, origin: { x: 0, y: 0.75 } })
      confettiBurst({ colors, particleCount: 60, spread: 80, angle: 120, origin: { x: 1, y: 0.75 } })
    }, beat * BEAT))

    const lines = nameLines((winner ?? 'Somebody').toUpperCase(), wide)
    const nameSize = Math.min(...lines.map((line) => fitSize(line, wide ? 170 : 150, W * 0.86)))
    const last = wide ? H - 50 : clipTop + size - 40
    const words = [...lines.map((_, i) => ['', nameSize, last - 135 - (lines.length - 1 - i) * nameSize]), ['STARTED IT', wide ? 118 : 124, last]]
    const title = layer('hs-title')
    title.innerHTML = `<svg viewBox="${box}">${words.map(([text, fontSize, y], i) => `<text class="hs-line" y="${y}" text-anchor="middle" font-size="${fontSize}" style="fill:${i < lines.length ? '#ffe14d' : '#fff'};stroke:#2a0838;stroke-width:26;stroke-linejoin:round;paint-order:stroke">${text}</text>`).join('')}</svg>`
    title.querySelectorAll('.hs-line').forEach((el, i) => { if (i < lines.length) el.textContent = lines[i] })
    title.style.transformOrigin = '50% 80%'
    move('.hs-title', [{ opacity: 0, transform: 'scale(2.2) rotate(-6deg)' }, { opacity: 1, transform: 'scale(.95) rotate(-2deg)', offset: 0.7 }, { opacity: 1, transform: 'scale(1) rotate(-2deg)' }], { ms: 240, at: NAME - 170, easing: 'ease-in' })
  }
}
