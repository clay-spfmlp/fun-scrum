import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../effects/runtime'
import {
  CENTER,
  RADIUS,
  SPIN_DURATION_MS,
  fitLabel,
  randomExtraSpins,
  segmentAngleFor,
  segmentPath,
  spinTarget,
} from '../wheelMath'

// All light enough for the dark labels to read against.
const WHEEL_COLORS = ['#ff7b7b', '#ffd166', '#06d6a0', '#4cc9f0', '#b79bff', '#ff8fc0', '#ff9f1c', '#2ec4b6']
const QUICK_SPIN_MS = 900
// Ignore the second half of a double-click on Spin, which would otherwise skip the spin.
const SKIP_AFTER_MS = 500

// The first and last slices touch, so they mustn't share a colour.
function colorFor(i, count) {
  const wraps = i === count - 1 && count > 1 && i % WHEEL_COLORS.length === 0
  return WHEEL_COLORS[wraps ? 3 : i % WHEEL_COLORS.length]
}

// onSpinStart returns whatever was drawn for this spin, and onLand gets it back with the
// winner. They travel together because the landing can be reported by a timer that was set
// before React re-rendered: when onLand looked the draw up in state instead, a slow
// animation scored the previous spin's celebration.
export function Wheel({ names, quick, emptyLabel, onSpinStart, onLand }) {
  const [rotation, setRotation] = useState(0)
  const [spinMs, setSpinMs] = useState(0) // 0 when it isn't spinning
  const spinRef = useRef(null)
  const fallbackRef = useRef(null)
  const onLandRef = useRef(onLand)

  const spinning = spinMs > 0
  const segmentAngle = segmentAngleFor(names.length)

  useEffect(() => {
    onLandRef.current = onLand
  })

  // A missed transitionend (backgrounded tab, interrupted animation) used to leave
  // the wheel stuck spinning and the button disabled, recoverable only by reload.
  useEffect(() => () => window.clearTimeout(fallbackRef.current), [])

  function finishSpin() {
    window.clearTimeout(fallbackRef.current)
    const spin = spinRef.current
    if (!spin) return
    spinRef.current = null
    setSpinMs(0)
    onLandRef.current(spin.winner, spin.drawn)
  }

  function handleClick() {
    if (spinRef.current) {
      if (performance.now() - spinRef.current.startedAt > SKIP_AFTER_MS) finishSpin()
      return
    }
    if (!names.length) return

    const winnerIndex = Math.floor(Math.random() * names.length)
    const fast = quick || prefersReducedMotion()
    const duration = fast ? QUICK_SPIN_MS : SPIN_DURATION_MS

    spinRef.current = { winner: names[winnerIndex], drawn: onSpinStart(), startedAt: performance.now() }
    setSpinMs(duration)
    setRotation((current) =>
      spinTarget({ rotation: current, winnerIndex, count: names.length, extraSpins: fast ? 0 : randomExtraSpins() }),
    )
    fallbackRef.current = window.setTimeout(finishSpin, duration + 250)
  }

  return (
    <div className="wheel-wrap">
      {/* The dial is turned a quarter so the pointer sits on the right. Names run outward
          along their slice, so the winner's name stops level and easy to read. */}
      <div className="wheel-dial">
        <div className="wheel-pointer" aria-hidden="true" />
        <svg
          className="wheel-svg"
          viewBox="0 0 300 300"
          role="img"
          aria-label={names.length ? `Wheel with ${names.length} name${names.length === 1 ? '' : 's'}` : emptyLabel}
          style={{ transform: `rotate(${rotation}deg)`, transitionDuration: `${spinMs}ms` }}
          onTransitionEnd={(e) => e.target === e.currentTarget && finishSpin()}
        >
          {names.length === 0 && <circle cx={CENTER} cy={CENTER} r={RADIUS} className="wheel-empty" />}
          {names.map((entry, i) => {
            const start = i * segmentAngle
            const label = fitLabel(entry.name, names.length)
            const fill = colorFor(i, names.length)
            return (
              <g key={entry.id}>
                {names.length === 1 ? (
                  <circle cx={CENTER} cy={CENTER} r={RADIUS} fill={fill} stroke="#1b1b2f" strokeWidth="2" />
                ) : (
                  <path d={segmentPath(start, start + segmentAngle)} fill={fill} stroke="#1b1b2f" strokeWidth="2" />
                )}
                <text
                  x={CENTER + RADIUS - 8}
                  y={CENTER}
                  textAnchor="end"
                  dominantBaseline="central"
                  className="wheel-label"
                  fontSize={label.fontSize}
                  transform={`rotate(${start + segmentAngle / 2 - 90} ${CENTER} ${CENTER})`}
                >
                  {label.text}
                </text>
              </g>
            )
          })}
          {names.length > 0 && <circle cx={CENTER} cy={CENTER} r="12" className="wheel-hub" />}
        </svg>
      </div>
      <button className="spin-button" onClick={handleClick} disabled={!names.length}>
        {!names.length ? emptyLabel : spinning ? 'Skip the spin' : 'Spin the Wheel'}
      </button>
    </div>
  )
}
