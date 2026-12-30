// Wheel geometry and spin math, kept separate from the component so the invariant
// that matters — the wheel actually stops on the winner it chose — can be tested.

export const SPIN_DURATION_MS = 3400
export const CENTER = 150
export const RADIUS = 140

const mod360 = (deg) => ((deg % 360) + 360) % 360

export function segmentAngleFor(count) {
  return count > 0 ? 360 / count : 360
}

export function pointOnCircle(angleDeg, radius) {
  const rad = (Math.PI / 180) * angleDeg
  return [CENTER + radius * Math.sin(rad), CENTER - radius * Math.cos(rad)]
}

export function segmentPath(startAngle, endAngle) {
  const [x1, y1] = pointOnCircle(startAngle, RADIUS)
  const [x2, y2] = pointOnCircle(endAngle, RADIUS)
  return `M ${CENTER},${CENTER} L ${x1},${y1} A ${RADIUS},${RADIUS} 0 0,1 ${x2},${y2} Z`
}

// Absolute rotation to animate to so that `winnerIndex` ends under the pointer.
// Always rotates forward (clockwise) from wherever the wheel currently sits.
export function spinTarget({ rotation, winnerIndex, count, extraSpins }) {
  const segment = segmentAngleFor(count)
  const winnerMidAngle = winnerIndex * segment + segment / 2
  const forwardDelta = mod360(mod360(360 - winnerMidAngle) - mod360(rotation))
  return rotation + extraSpins * 360 + forwardDelta
}

// Which segment index sits under the pointer at a given rotation. Inverse of
// spinTarget, and the thing that makes the round-trip testable.
export function landedIndex(rotation, count) {
  return Math.floor(mod360(-rotation) / segmentAngleFor(count)) % count
}

// Names run outward along their slice, so the room each one has is the length of the slice
// and doesn't shrink as the team grows. Size to fit that, and to the slice's width near
// the hub, then shorten anything that would still be too small to read.
export const LABEL_LENGTH = 100
const CHAR_WIDTH = 0.58 // of the font size, on average, for a bold sans-serif
const MIN_FONT = 7.5

export function fitLabel(name, count) {
  const sliceWidth = count > 2 ? 2 * 55 * Math.sin(Math.PI / count) : 40
  const cap = Math.max(MIN_FONT, Math.min(16, sliceWidth * 0.8))
  const chars = [...name]
  const fontSize = Math.min(cap, Math.max(MIN_FONT, LABEL_LENGTH / (chars.length * CHAR_WIDTH)))
  const room = Math.floor(LABEL_LENGTH / (fontSize * CHAR_WIDTH) + 0.001)
  return { fontSize, text: chars.length > room ? `${chars.slice(0, room - 1).join('').trimEnd()}…` : name }
}

export function randomExtraSpins() {
  return 5 + Math.floor(Math.random() * 3) // 5-7 full turns for effect
}
