// Hello There: the winner asks a silent video call if anyone is there. One man is.
import { later } from '../runtime'
import { fitSize, scene } from '../scenes'
import { playChime, playPop, playSample } from '../sound'

const CLIP = '/images/obi-wan.gif'
const LINE = '/sounds/obi-wan-hello-there.mp3'

export const duration = 4700
export const assets = [CLIP, LINE]
export const stage = '#15171c'

// The voice starts 0.15s into the sound file, so the sound leaves just ahead of the picture.
const [ASK, JOIN, LINE_AT, REPLY] = [350, 1500, 1980, 3050]
const VOICE_DELAY = 150

// Up to four teammates sit in the call too, in place of the last of these.
const REGULARS = ['Definitely Here', 'Meeting Room B', 'Notetaker Bot', 'Making Coffee', 'Mike’s iPad', 'BRB', 'Mike’s Other iPad']
const COLORS = ['#7c5cd6', '#2f8f83', '#8a6d3b', '#b0506e', '#4d7fc4', '#5f6b7a', '#a8683a']

const MIC = '<svg class="htx-mic" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="#fff" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/><path d="M4 3 20 21" stroke="#e5484d" stroke-width="3.4"/></svg>'

const CSS = `
.htx { font-size: min(2.6vw, 3.6vh); color: #fff; text-align: left; }
.htx-grid { position: absolute; inset: 1em 1em 4.6em; display: grid; gap: .6em; }
.htx-tile { position: relative; display: grid; place-items: center; min-width: 0; border-radius: .5em; background: #272a32; }
.htx-face { display: grid; place-items: center; width: 3.2em; height: 3.2em; border-radius: 50%; font-weight: 800; }
.htx-face span { font-size: 1.5em; }
.htx-tag { position: absolute; left: .5em; bottom: .5em; max-width: calc(100% - 1em); box-sizing: border-box; display: flex; align-items: center; gap: .3em;
  padding: .15em .5em; border-radius: .3em; background: #000a; font-size: .8em; }
.htx-tag span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.wheel-fx-scene .htx-mic { position: static; flex: none; width: 1.2em; height: 1.2em; }
.htx-ring { position: absolute; inset: 0; border: .2em solid #3ddc84; border-radius: .5em; }
.htx-wait { color: #9aa1ad; font-size: .9em; }
.htx-ask { position: absolute; left: 50%; bottom: .75em; translate: -50% 0; padding: .3em .8em; border-radius: .4em; background: #000; font-size: 1.5em; font-weight: 700; white-space: nowrap; }
.htx-ask.htx-says { font-size: 2em; }
/* The speaker's box grows, as it does in a real call. */
.htx-grid { grid-template: repeat(3, 1fr) / repeat(3, 1fr); transition: grid-template .25s ease-out; }
.htx-grid.htx-joined { grid-template: 1fr 2fr 1fr / 1fr 1.9fr 1fr; }
.htx-tile img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 40% 20%; border-radius: .5em; }
.htx-chip { position: absolute; right: .5em; top: .5em; padding: .2em .6em; border-radius: .3em; background: #15171cdd; font-size: .8em; font-weight: 600; }
.htx-tall { font-size: 3.9vw; }
.htx-tall .htx-grid { grid-template: repeat(4, 1fr) / repeat(2, 1fr); }
.htx-tall .htx-grid.htx-joined { grid-template: 1fr 1fr 1.8fr 1fr / 2.6fr 1fr; }
`

const add = (parent, className, text = '') => {
  const el = document.createElement('div')
  el.className = className
  el.textContent = text
  parent.appendChild(el)
  return el
}

function addTile(grid, name, color) {
  const tile = add(grid, 'htx-tile')
  const face = add(tile, 'htx-face')
  face.style.background = color
  face.appendChild(document.createElement('span')).textContent = [...name][0].toUpperCase()
  const tag = add(tile, 'htx-tag')
  tag.innerHTML = `${MIC}<span></span>`
  tag.lastElementChild.textContent = name
  return tile
}

export function run(container, { winner, names = [] } = {}) {
  const name = winner || 'You'
  const [width, height] = [window.innerWidth, window.innerHeight]
  const tall = height > width
  const { root, move } = scene(container, { duration, background: stage, className: `htx ${tall ? 'htx-tall' : ''}` })
  root.appendChild(document.createElement('style')).textContent = CSS
  const appear = (selector, at, from = 'translateY(.4em)') =>
    move(selector, [{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { ms: 180, at })

  const grid = add(root, 'htx-grid')
  const speaker = addTile(grid, name, '#c9862b')
  // Only the winner's microphone is on.
  speaker.querySelector('.htx-mic').remove()
  add(speaker, 'htx-ring')
  move('.htx-ring', [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { ms: 950, at: ASK })

  const team = names.map((person) => person.name).filter((other) => other !== winner).slice(0, 4)
  const people = REGULARS.slice(0, (tall ? 6 : 7) - team.length)
  // Mixed together, so the jokes and the real people alternate.
  team.forEach((person, i) => people.splice(i * 2, 0, person))
  people.forEach((person, i) => addTile(grid, person, COLORS[i]))
  const seat = document.createElement('div')
  seat.className = 'htx-tile'
  add(seat, 'htx-wait', 'Someone is joining…')
  // The middle of the call, where he will appear.
  grid.insertBefore(seat, grid.children[4])
  appear('.htx-wait', JOIN)

  add(root, 'htx-ask', 'Hello? Anyone there?')
  appear('.htx-ask', ASK)
  later(playPop, ASK)
  later(() => playChime([587.33, 880], 0.12), JOIN)
  later(() => playSample(LINE), LINE_AT - VOICE_DELAY)

  later(() => {
    // He joins in his own box, like anyone else.
    seat.textContent = ''
    grid.classList.add('htx-joined')
    const img = document.createElement('img')
    img.src = CLIP
    img.alt = ''
    seat.appendChild(img)
    add(add(seat, 'htx-tag'), '', 'Obi-Wan')
    add(seat, 'htx-chip', 'Virtual background failed to load')
    add(seat, 'htx-ring')
    const caption = root.querySelector('.htx-ask')
    caption.classList.add('htx-says')
    caption.textContent = 'Hello there.'
    appear('.htx-chip', 650)

    later(() => {
      caption.textContent = `General ${name}! You are a bold one.`
      caption.style.fontSize = `${fitSize(caption.textContent, height * 0.07, width * 0.98)}px`
      caption.style.color = '#ffd166'
    }, REPLY - LINE_AT)
  }, LINE_AT)
}
