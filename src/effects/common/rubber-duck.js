// Rubber Duck Debug: the duck has listened to the whole bug, and it has one thing to say.
import { later } from '../runtime'
import { fitSize, scene, stageWidth } from '../scenes'
import { playPop, playSqueak } from '../sound'

export const duration = 2800
export const assets = []
export const stage = '#152238'

// playSqueak squeezes twice, 420 ms apart.
const SQUEEZES = [120, 540]
const SPEAK = 720

const LINES = [
  (name) => ['Have you tried', 'explaining it to', `${name}?`],
  () => ["...it's line 42,", "isn't it?"],
  (name) => ["I'm not angry,", `${name}.`, "I'm just a duck."],
  (name) => ['Quack. That means', '"read the error",', `${name}.`],
]

// Widths of the words on each line of code, in the colors of a dark editor.
const CODE = [[90, 210, 60], [150, 120, 190], [60, 260], [220, 90, 130], [120, 170], [70, 240, 80], [180, 110], [100, 60, 210]]
const COLORS = ['#c792ea', '#82aaff', '#c3e88d', '#ffcb6b']

const DUCK = `
  <ellipse cx="0" cy="4" rx="290" ry="34" fill="#1a0b05" opacity=".45"/>
  <path d="M-262-250C-226-222-190-204-146-204C-84-204-34-226 0-262L205-262C286-206 296-70 214-20C132 16-126 16-200-22C-284-68-296-166-262-250Z" fill="url(#duck-body)"/>
  <path d="M-200-22C-126 16 132 16 214-20C262-50 280-112 266-168C240-88 140-52 10-52C-110-52-220-76-274-150C-276-94-250-48-200-22Z" fill="#d97a00" opacity=".38"/>
  <path d="M-140-152C-70-196 56-186 96-128C78-54-52-34-122-82C-104-90-96-98-94-106C-118-110-134-128-140-152Z" fill="url(#duck-wing)"/>
  <path d="M-94-106C-60-100-20-102 14-112M-122-82C-84-72-40-74 0-84" fill="none" stroke="#d98200" stroke-width="7" stroke-linecap="round" opacity=".7"/>
  <circle cx="100" cy="-362" r="140" fill="url(#duck-head)"/>
  <path d="M212-344C248-330 292-334 318-352C312-304 262-286 214-302Z" fill="#c23f00"/>
  <path d="M206-396C246-416 262-388 294-386C326-384 344-368 342-358C312-334 258-328 206-338Z" fill="url(#duck-beak)"/>
  <path d="M226-388C246-396 258-376 288-374" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".6"/>
  <g class="duck-eye"><ellipse cx="156" cy="-396" rx="26" ry="35" fill="#1b1020"/><circle cx="165" cy="-410" r="10" fill="#fff"/><circle cx="148" cy="-380" r="5" fill="#fff" opacity=".7"/></g>
  <ellipse cx="184" cy="-332" rx="26" ry="15" fill="#ff8a3d" opacity=".45"/>
  <path d="M-10-392C2-444 40-476 86-482C54-458 30-426 24-386C20-366-14-370-10-392Z" fill="#fff" opacity=".75"/>
  <path d="M-228-196C-190-174-150-168-112-172" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" opacity=".6"/>
  <path d="M216-226C246-196 256-160 250-124" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".5"/>`

export function run(container, { winner } = {}) {
  const words = LINES[Math.floor(Math.random() * LINES.length)](winner || 'someone')
  const wide = window.innerWidth > window.innerHeight
  const W = stageWidth(1060)
  const H = (W * window.innerHeight) / window.innerWidth
  // The things on a wide screen are laid out 1600 across, and this puts them in the middle.
  const side = wide ? (W - 1600) / 2 : 0
  const desk = H * (wide ? 0.76 : 0.8)
  const screen = wide ? { x: side + 620, y: 50, w: 920, h: desk - 150 } : { x: 50, y: 90, w: 760, h: H - 810 }
  const duck = wide ? { x: side + 380, y: H - 80, size: 1.2 } : { x: 390, y: H - 130, size: 1.2 }
  const bubble = wide ? { x: side + 850, y: 105, w: 660, h: 370 } : { x: 90, y: 290, w: 680, h: 400 }
  const size = wide ? 78 : 76
  const mid = bubble.x + bubble.w / 2
  const top = bubble.y + bubble.h / 2 - ((words.length - 1) * size * 1.2) / 2 + size * 0.34
  const tail = wide
    ? `M${bubble.x + 30} ${bubble.y + 170}L${bubble.x - 50} ${bubble.y + 230}L${bubble.x + 30} ${bubble.y + 260}Z`
    : `M${mid + 90} ${bubble.y + bubble.h - 20}L${mid + 160} ${bubble.y + bubble.h + 110}L${mid + 200} ${bubble.y + bubble.h - 20}Z`

  const step = 50
  const code = Array.from({ length: Math.floor((screen.h - 50) / step) }, (_, i) => {
    let x = screen.x + 100 + (i % 3) * 34
    const y = screen.y + 40 + i * step
    return CODE[i % CODE.length].map((w, n) => {
      const word = `<rect x="${x}" y="${y}" width="${w}" height="18" rx="9" fill="${COLORS[(i + n) % 4]}" opacity=".6"/>`
      x += w + 22
      return word
    }).join('')
  }).join('')
  const bug = screen.y + screen.h - 48

  const { root, move } = scene(container, {
    duration,
    background: stage,
    svg: `
      <defs>
        <radialGradient id="duck-head" cx=".4" cy=".3" r=".8"><stop stop-color="#fff29a"/><stop offset=".45" stop-color="#ffd21f"/><stop offset="1" stop-color="#ee9500"/></radialGradient>
        <radialGradient id="duck-body" cx=".42" cy=".2" r=".85"><stop stop-color="#ffec7d"/><stop offset=".5" stop-color="#ffcf1a"/><stop offset="1" stop-color="#ea8f00"/></radialGradient>
        <linearGradient id="duck-wing" x2="0" y2="1"><stop stop-color="#ffe968"/><stop offset="1" stop-color="#f7ab08"/></linearGradient>
        <linearGradient id="duck-beak" x2="0" y2="1"><stop stop-color="#ff9a3c"/><stop offset="1" stop-color="#ee5a00"/></linearGradient>
        <linearGradient id="duck-desk" x2="0" y2="1"><stop stop-color="#a5643a"/><stop offset="1" stop-color="#4a2415"/></linearGradient>
        <radialGradient id="duck-light"><stop stop-color="#5fa8ff" stop-opacity=".55"/><stop offset="1" stop-color="#5fa8ff" stop-opacity="0"/></radialGradient>
      </defs>
      <style>.duck-squash{transform-origin:0 0}.duck-eye{transform-box:fill-box;transform-origin:center}.duck-talk{transform-origin:${wide ? bubble.x - 50 : mid + 160}px ${bubble.y + (wide ? 230 : bubble.h + 110)}px}</style>
      <ellipse cx="${screen.x + screen.w / 2}" cy="${screen.y + screen.h / 2}" rx="${screen.w * 0.95}" ry="${screen.h}" fill="url(#duck-light)"/>
      <path d="M0 ${desk}H${W}V${H}H0Z" fill="url(#duck-desk)"/><path d="M0 ${desk}H${W}v8H0Z" fill="#d99a63"/>
      <g transform="translate(${screen.x + screen.w / 2} 0)"><path d="M-62 ${screen.y + screen.h}H62L78 ${desk + 26}H-78Z" fill="#59647a"/><rect x="-170" y="${desk + 18}" width="340" height="24" rx="12" fill="#8994aa"/></g>
      <rect x="${screen.x - 22}" y="${screen.y - 22}" width="${screen.w + 44}" height="${screen.h + 44}" rx="28" fill="#2d3546"/>
      <rect x="${screen.x}" y="${screen.y}" width="${screen.w}" height="${screen.h}" rx="10" fill="#10141f"/>
      ${code}
      <rect x="${screen.x}" y="${bug - 36}" width="${screen.w}" height="76" fill="#5c1420"/>
      <text x="${screen.x + screen.w - 30}" y="${bug + 16}" text-anchor="end" font-size="44" style="fill:#ff8d8d;font-family:Consolas,Menlo,monospace">line 42: undefined</text>
      <g transform="translate(${duck.x} ${duck.y}) scale(${duck.size})"><g class="duck-squash">${DUCK}</g></g>
      <g class="duck-talk"><path d="${tail}" fill="#fff"/><rect x="${bubble.x}" y="${bubble.y}" width="${bubble.w}" height="${bubble.h}" rx="70" fill="#fff"/>
        ${words.map((line, i) => `<text class="duck-line${i}" x="${mid}" y="${top + i * size * 1.2}" text-anchor="middle" font-size="${fitSize(line, size, bubble.w - 10)}" style="fill:#1b2540"></text>`).join('')}</g>`,
  })
  root.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`)
  words.forEach((line, i) => (root.querySelector(`.duck-line${i}`).textContent = line))

  // Rubber gets wider as it gets shorter.
  for (const at of SQUEEZES)
    move('.duck-squash', [{ transform: 'none' }, { transform: 'scale(1.13,.8)', offset: 0.3 }, { transform: 'scale(.95,1.07)', offset: 0.65 }, { transform: 'none' }], { ms: 380, at, fill: 'none' })
  move('.duck-talk', [{ transform: 'scale(0)' }, { transform: 'scale(1.06)', offset: 0.7 }, { transform: 'none' }], { ms: 240, at: SPEAK })
  // A slow blink, for judgement.
  move('.duck-eye', [{ transform: 'none' }, { transform: 'scaleY(.08)', offset: 0.4 }, { transform: 'scaleY(.08)', offset: 0.6 }, { transform: 'none' }], { ms: 320, at: 1750, fill: 'none' })
  later(playSqueak, SQUEEZES[0])
  later(playPop, SPEAK)
}
