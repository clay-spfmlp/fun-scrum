// Shared runtime for celebrations: tracked timers, spawned nodes, and user preferences.
//
// Celebrations are fire-and-forget — `run(container)` schedules a cascade of timers,
// DOM nodes, and audio and then returns. Without tracking, dismissing the winner
// overlay mid-celebration leaves a 5-second music clip playing over the next spin.
// Everything scheduled through here can be cancelled in one call via stopAll().

const timeouts = new Set()
const intervals = new Set()
const nodes = new Set()
const stopHandlers = new Set()

// setTimeout that is cancelled by stopAll(). Use instead of window.setTimeout
// anywhere inside an effect or celebration.
export function later(fn, ms) {
  const id = window.setTimeout(() => {
    timeouts.delete(id)
    fn()
  }, ms)
  timeouts.add(id)
  return id
}

// setInterval that is cancelled by stopAll().
export function repeat(fn, ms) {
  const id = window.setInterval(fn, ms)
  intervals.add(id)
  return id
}

export function cancel(id) {
  window.clearTimeout(id)
  window.clearInterval(id)
  timeouts.delete(id)
  intervals.delete(id)
}

// Append a node and remove it after its animation is done — or immediately on stopAll().
export function spawn(container, el, lifespanMs) {
  container.appendChild(el)
  nodes.add(el)
  later(() => {
    nodes.delete(el)
    el.remove()
  }, lifespanMs)
  return el
}

// Lets other modules (e.g. sound) hook their own teardown into stopAll().
export function onStop(handler) {
  stopHandlers.add(handler)
}

// Cancel every pending timer, remove every spawned node, and run all teardown
// handlers. Called when the winner overlay unmounts.
export function stopAll() {
  timeouts.forEach((id) => window.clearTimeout(id))
  intervals.forEach((id) => window.clearInterval(id))
  timeouts.clear()
  intervals.clear()

  nodes.forEach((el) => el.remove())
  nodes.clear()

  stopHandlers.forEach((handler) => handler())
}

// --- User preferences ---------------------------------------------------------

// Read live rather than cached: users can toggle the OS setting without reloading.
export function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

// --- Flash safety ------------------------------------------------------------

// WCAG 2.3.1 forbids more than three flashes in any one-second window — above that,
// full-screen flashing is a photosensitive-seizure risk. Effects request flashes
// freely; this sliding window is the backstop that drops the unsafe ones.
const MAX_FLASHES_PER_SECOND = 3
let recentFlashes = []

export function flashAllowed(now = performance.now()) {
  recentFlashes = recentFlashes.filter((t) => now - t < 1000)
  if (recentFlashes.length >= MAX_FLASHES_PER_SECOND) return false
  recentFlashes.push(now)
  return true
}

export function resetFlashBudget() {
  recentFlashes = []
}

onStop(resetFlashBudget)

// --- Asset preloading --------------------------------------------------------

// The meme GIFs are several megabytes each, so a cold cache means the reveal
// animation plays against a blank space. Warming the cache ahead of the spin
// costs nothing visible and makes the reveal land on time.
const preloaded = new Set()

export function preloadImage(src) {
  if (!src || preloaded.has(src)) return
  preloaded.add(src)
  const img = new Image()
  img.src = src
}

export function preloadAudio(src) {
  if (!src || preloaded.has(src)) return
  preloaded.add(src)
  const audio = new Audio()
  audio.preload = 'auto'
  audio.src = src
}
