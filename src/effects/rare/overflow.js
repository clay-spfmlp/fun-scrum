// Stack Overflow: a harmless question gets the full treatment, then the winner answers it.
import { confettiBurst } from '../primitives'
import { later, prefersReducedMotion, spawn } from '../runtime'
import { fitSize } from '../scenes'
import { playArpeggio, playErrorChord, playFanfare, playPop, playThump, playWhoosh } from '../sound'

export const duration = 4800
export const assets = []
export const stage = '#f4f5f7'

const [CLOSED, SCROLL, ACCEPTED] = [700, 2450, 2850]
const COMMENTS = [
  [1100, 'actually_guy', 'Did you even read the calendar invite?', '#7b61ff'],
  [1450, 'greybeard', 'We did this in Perl in 1998. Standing up.', '#0f8b8d'],
  [1800, 'asker', 'never mind, fixed it', '#e4572e'],
]
const VOTES = 9481

const CSS = `
.ovf-wall { position: fixed; inset: 0; z-index: 42; overflow: hidden; pointer-events: none; background: #f4f5f7; color: #1f2430; text-align: left; line-height: 1.2; }
.ovf-page { position: absolute; inset: 0; }
.ovf-screen { position: absolute; left: 0; width: 100%; height: 100%; box-sizing: border-box; padding: 1em 1.4em; display: flex; flex-direction: column; justify-content: center; gap: .6em; }
.ovf-ask { padding-top: 3em; }
.ovf-bar { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; justify-content: space-between; padding: .45em 1.4em; background: #1f2430; color: #fff; font-weight: 800; }
.ovf-search { width: 45%; padding: .25em .8em; border-radius: 2em; background: #3a4152; color: #b9c0d0; font-weight: 500; font-size: .8em; }
.ovf-row { display: flex; gap: 1em; align-items: center; }
.ovf-score { flex: none; min-width: 2.2em; text-align: center; font-weight: 900; font-size: 1.5em; color: #6a7285; font-variant-numeric: tabular-nums; }
.ovf-score i { display: block; margin: .22em auto; width: 0; border: .42em solid transparent; border-top: 0; border-bottom: .6em solid #b4bac8; }
.ovf-score i:last-of-type { rotate: 180deg; }
.ovf-title { font-weight: 900; font-size: 1.7em; line-height: 1.08; color: #1557c0; }
.ovf-closed { padding: .4em .7em; border-left: .3em solid #d3222a; background: #ffd9da; color: #8f1018; font-size: 1.4em; font-weight: 800; }
.ovf-comment { display: flex; gap: .7em; align-items: center; padding: .35em .7em; background: #fff; border-radius: .4em; box-shadow: 0 .08em .3em #1f243030; font-size: 1.15em; }
.ovf-face { flex: none; width: 1.7em; line-height: 1.7em; border-radius: .3em; text-align: center; color: #fff; font-weight: 900; }
.ovf-comment b { display: block; font-size: .75em; color: #6a7285; }
.ovf-answer { background: #e6f6ea; }
.ovf-answer .ovf-score { color: #17803d; font-size: 3em; }
.ovf-answer .ovf-score i { border-bottom-color: #17803d; }
.ovf-answer .ovf-score i:last-of-type { border-bottom-color: #a9cfb5; }
.ovf-check { width: 2.2em; display: block; margin: 0 auto; }
.ovf-body { flex: 1; min-width: 0; }
.ovf-label { display: inline-block; padding: .2em .7em; border-radius: .3em; background: #17803d; color: #fff; font-weight: 800; letter-spacing: .04em; }
.ovf-name { margin: .12em 0 .25em; font-weight: 900; line-height: 1.05; }
.ovf-code { padding: .7em .9em; border-radius: .4em; background: #1f2430; color: #d9f7e1; font: 700 1.35em/1.5 Consolas, Menlo, 'Courier New', monospace; }
.ovf-tall .ovf-answer .ovf-row { flex-direction: column; align-items: stretch; }
.ovf-tall .ovf-title { font-size: 2.1em; }
.ovf-tall .ovf-search { font-size: .65em; }
.ovf-tall .ovf-answer .ovf-score { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: .3em; }
.ovf-tall .ovf-answer .ovf-score i { margin: 0; }
.ovf-tall .ovf-check { flex: 0 0 100%; height: 2.6em; }
.ovf-tall .ovf-code { font-size: 1.05em; }
`

const add = (parent, className, text = '', tag = 'div') => {
  const el = document.createElement(tag)
  el.className = className
  el.textContent = text
  parent.appendChild(el)
  return el
}

// Vote arrows above and below a number, which is returned so it can count.
function score(parent, text) {
  const box = add(parent, 'ovf-score')
  add(box, '', '', 'i')
  const number = add(box, '', text)
  add(box, '', '', 'i')
  return { box, number }
}

export function run(container, { winner } = {}) {
  const name = winner || 'You'
  const [width, height] = [window.innerWidth, window.innerHeight]
  const tall = height > width
  const em = tall ? Math.min(width / 19.5, height / 34) : Math.min(width / 40, height / 22.5)
  const reduced = prefersReducedMotion()
  const move = (el, keyframes, ms, at, easing = 'cubic-bezier(.2,1.3,.4,1)') =>
    el.animate(keyframes, { duration: reduced ? 1 : ms, delay: at, easing, fill: 'both' })

  spawn(container, add(container, '', CSS, 'style'), duration)
  const wall = add(container, `ovf-wall${tall ? ' ovf-tall' : ''}`)
  wall.setAttribute('aria-hidden', 'true')
  wall.style.fontSize = `${em}px`
  spawn(container, wall, duration)
  const page = add(wall, 'ovf-page')

  const ask = add(page, 'ovf-screen ovf-ask')
  const question = add(ask, 'ovf-row')
  const asked = score(question, '0')
  add(question, 'ovf-title', 'How do I give a stand-up update?')
  const closed = add(ask, 'ovf-closed', 'CLOSED as a duplicate of “How do I talk?”')
  move(closed, [{ opacity: 0, transform: 'scale(1.6) rotate(-3deg)' }, { opacity: 1, transform: 'none' }], 220, CLOSED)
  for (const [at, who, text, color] of COMMENTS) {
    const comment = add(ask, 'ovf-comment')
    add(comment, 'ovf-face', who[0].toUpperCase()).style.background = color
    const words = add(comment, '')
    add(words, '', who, 'b')
    add(words, '', text)
    move(comment, [{ opacity: 0, transform: 'translateX(12%)' }, { opacity: 1, transform: 'none' }], 240, at)
    later(playPop, at)
  }
  // Nobody asks a question for free.
  for (let i = 1; i <= 12; i++) later(() => (asked.number.textContent = `-${i}`), CLOSED + i * 90)

  const answer = add(page, 'ovf-screen ovf-answer')
  answer.style.top = '100%'
  const row = add(answer, 'ovf-row')
  const { box, number } = score(row, '0')
  // Room for the final number from the start, so the text beside it holds still.
  if (!tall) box.style.width = '3.4em'
  box.insertAdjacentHTML(
    'beforeend',
    '<svg class="ovf-check" viewBox="0 0 100 90"><path d="M10 48 38 76 90 14" fill="none" stroke="#1fa64f" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  )
  move(box.lastChild, [{ opacity: 0, transform: 'scale(3)' }, { opacity: 1, transform: 'none' }], 260, ACCEPTED)
  const body = add(row, 'ovf-body')
  add(body, 'ovf-label', 'ACCEPTED ANSWER BY')
  // A phone has room to wrap a long name, which keeps it large.
  const longest = Math.max(...name.split(/\s+/).map((word) => word.length), Math.ceil(name.length / 2))
  const size = tall ? fitSize('M'.repeat(longest), em * 3, em * 16.5) : fitSize(name, em * 3.6, em * 25)
  add(body, 'ovf-name', name).style.fontSize = `${size}px`
  const code = add(body, 'ovf-code')
  for (const line of ['Yesterday: tickets.', 'Today: more tickets.', 'Blockers: this meeting.']) add(code, '', line)

  add(wall, 'ovf-bar', 'Ask Anyone*').appendChild(add(wall, 'ovf-search', '*at your own risk'))

  move(page, [{ transform: 'none' }, { transform: 'translateY(-100%)' }], 420, SCROLL, 'cubic-bezier(.6,0,.2,1)')
  const steps = 30
  for (let i = 1; i <= steps; i++)
    later(() => (number.textContent = Math.round(VOTES * (i / steps) ** 2.2).toLocaleString('en-US')), ACCEPTED + i * 30)

  later(playErrorChord, CLOSED)
  later(() => playWhoosh(0.4), SCROLL)
  later(() => {
    playThump()
    playArpeggio()
  }, ACCEPTED)
  later(() => {
    playFanfare()
    confettiBurst({ colors: ['#1fa64f', '#8be0a4', '#ffd166', '#1557c0'] })
  }, ACCEPTED + 900)
}
