// NOOOOO!: a polite calendar notice, and the winner's reply to it.
import { later } from '../runtime'
import { scene } from '../scenes'
import { playChime, playSample } from '../sound'

const CLIP = '/images/darth-vader-star-wars.gif'
const VOICE = '/sounds/nooo.mp3'

export const duration = 3800
export const assets = [CLIP, VOICE]
export const stage = '#05070d'

const NOTICES = ['Meeting moved to 4:55 PM', 'Sprint extended by one week', 'Stand-up is now 45 minutes', 'Retro is now a full-day workshop']

const [NOTICE, REPLY] = [120, 1250]
// The first 0.85s of the sound is only a rumble; the shout starts after it.
const SHOUT_FROM = 0.85
const LAST_LETTER = duration - 450

// The clip is 220x220 with a caption burned in below this line, so only the part above is shown.
const [CLIP_W, CLIP_H] = [220, 165]
const VADER = { x: 88, y: 72 }

const CSS = `
.vnx { font-size: min(3.1vw, 4.6vh); }
.vnx-tall { font-size: 5vw; }
.vnx-calm { position: absolute; inset: 0; background: linear-gradient(160deg, #dcebf7, #a9c8e4 55%, #86aed2); }
.vnx-shot { position: absolute; inset: -3%; overflow: hidden; background: #05070d; }
.vnx-shot img { position: absolute; max-width: none; }
.vnx-shot .vnx-far { inset: -10%; width: 120%; height: 120%; object-fit: cover; filter: blur(30px) brightness(.7); }
.vnx-shot .vnx-near { mask-image: linear-gradient(90deg, #0000, #000 14% 86%, #0000); }
.vnx-shot::after { content: ''; position: absolute; inset: 0; background: linear-gradient(#0000 45%, #05070dcc); }
.vnx-place { position: absolute; left: 0; right: 0; top: 50%; translate: 0 -50%; display: grid; place-items: center; }
.vnx-place.vnx-up { top: 4%; left: 3%; translate: 0 0; font-size: .9em; place-items: start; }
.vnx-tall .vnx-place.vnx-up { left: 0; font-size: .95em; place-items: center; }
.vnx-card { line-height: 1.25; display: flex; align-items: center; gap: .9em; box-sizing: border-box; max-width: 94vw; padding: .8em 1.2em .8em .9em; border-radius: .7em; background: #fff; color: #1d2733; text-align: left; box-shadow: 0 .5em 1.8em #0b1c3055; }
.vnx-day { flex: none; width: 2.9em; border-radius: .4em; overflow: hidden; background: #eef2f6; text-align: center; font-weight: 800; }
.vnx-day b { display: block; background: #d93a3a; color: #fff; font-size: .6em; line-height: 1.7; }
.vnx-day span { font-size: 1.6em; line-height: 1.3; }
.vnx-title { font-size: 1.2em; font-weight: 800; }
.vnx-who { margin-top: .15em; color: #5a6877; overflow-wrap: anywhere; }
.vnx-up .vnx-who { color: #c62828; font-weight: 800; }
.vnx-no { position: absolute; left: 2%; right: 2%; bottom: 3%; color: #fff; font-weight: 900; line-height: .92; text-align: center; word-break: break-all; -webkit-text-stroke: .09em #05070d; paint-order: stroke fill; }
`

const add = (parent, className, text = '') => {
  const el = document.createElement('div')
  el.className = className
  el.textContent = text
  parent.appendChild(el)
  return el
}

export function run(container, { winner } = {}) {
  const name = winner || 'You'
  const [width, height] = [window.innerWidth, window.innerHeight]
  const tall = height > width
  const { root, move } = scene(container, { duration, background: stage, className: `vnx ${tall ? 'vnx-tall' : ''}` })
  root.appendChild(document.createElement('style')).textContent = CSS

  add(root, 'vnx-calm')
  const place = add(root, 'vnx-place')
  const card = add(place, 'vnx-card')
  const day = add(card, 'vnx-day')
  day.innerHTML = '<b>FRI</b><span>13</span>'
  const words = add(card, '')
  add(words, 'vnx-title', NOTICES[Math.floor(Math.random() * NOTICES.length)])
  const who = add(words, 'vnx-who', `Waiting for a reply from ${name}`)
  move('.vnx-card', [{ opacity: 0, transform: 'translateY(-40%)' }, { opacity: 1, transform: 'none' }], { ms: 260, at: NOTICE })
  later(() => playChime([659.25, 880], 0.14), NOTICE)

  later(() => {
    const shot = add(root, 'vnx-shot')
    const img = document.createElement('img')
    img.src = CLIP
    img.alt = ''
    // A phone is covered with him in the middle, or as near as the edge of the clip allows.
    // A wide screen shows the whole shot, melting into a blurred copy of itself.
    const [w, h] = [width * 1.06, height * 1.06]
    const scale = tall ? Math.max(w / CLIP_W, h / CLIP_H) : h / CLIP_H
    const offset = (room, size, middle) => Math.min(0, Math.max(room - size * scale, room / 2 - middle * scale))
    img.style.cssText = `width:${CLIP_W * scale}px;left:${tall ? offset(w, CLIP_W, VADER.x) : (w - CLIP_W * scale) / 2}px;top:${offset(h, CLIP_H, VADER.y)}px`
    if (!tall) {
      const far = img.cloneNode()
      far.style.cssText = ''
      far.className = 'vnx-far'
      shot.appendChild(far)
      img.className = 'vnx-near'
    }
    shot.appendChild(img)
    root.append(place)
    place.classList.add('vnx-up')
    who.textContent = `${name} has replied:`

    const no = add(root, 'vnx-no', 'NO')
    no.style.fontSize = `${tall ? width * 0.215 : Math.min(width * 0.105, height * 0.2)}px`
    // It fills up two lines, or four on a phone, for as long as he keeps shouting.
    const letters = tall ? 15 : 18
    for (let i = 1; i <= letters; i++)
      later(() => {
        no.textContent = `N${'O'.repeat(i + 1)}${i === letters ? '!' : ''}`
      }, (i * (LAST_LETTER - REPLY)) / letters)

    // Hardest at the start of the shout, and always inside the spare 3% around the clip.
    const by = Math.min(width, height) * 0.014
    const jolt = [[1, -0.6], [-0.9, 0.8], [0.5, 1], [-1, -0.7], [0.8, 0.3]].map(([x, y]) => ({ transform: `translate(${x * by}px, ${y * by}px)` }))
    move('.vnx-shot', jolt, { ms: 330, repeat: 7, easing: 'linear', fill: 'none' })
    move('.vnx-no', jolt.toReversed(), { ms: 270, repeat: 9, easing: 'linear', fill: 'none' })
  }, REPLY)
  later(() => playSample(VOICE, { start: SHOUT_FROM, maxDuration: duration - REPLY }), REPLY - 60)
}
