import { useEffect, useRef, useState } from 'react'
import {
  CENTER,
  RADIUS,
  SPIN_DURATION_MS,
  pointOnCircle,
  randomExtraSpins,
  segmentAngleFor,
  segmentPath,
  spinTarget,
} from '../wheelMath'

const WHEEL_COLORS = ['#ff6b6b', '#ffd166', '#06d6a0', '#118ab2', '#8338ec', '#f72585', '#ff9f1c', '#2ec4b6']

export function Wheel({ names, locked, onSpinStart, onLand }) {
  const [rotation, setRotation] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const winnerRef = useRef(null)
  const fallbackRef = useRef(null)

  const canSpin = !spinning && !locked && names.length > 0
  const segmentAngle = segmentAngleFor(names.length)

  // A missed transitionend (backgrounded tab, interrupted animation) used to leave
  // `spinning` stuck true and the button disabled forever, recoverable only by reload.
  useEffect(() => () => window.clearTimeout(fallbackRef.current), [])

  function finishSpin() {
    window.clearTimeout(fallbackRef.current)
    if (!winnerRef.current) return
    const winner = winnerRef.current
    winnerRef.current = null
    setSpinning(false)
    onLand(winner)
  }

  function handleSpin() {
    if (!canSpin) return
    const winnerIndex = Math.floor(Math.random() * names.length)
    winnerRef.current = names[winnerIndex]

    setSpinning(true)
    setRotation((current) =>
      spinTarget({ rotation: current, winnerIndex, count: names.length, extraSpins: randomExtraSpins() }),
    )
    onSpinStart?.()

    fallbackRef.current = window.setTimeout(finishSpin, SPIN_DURATION_MS + 250)
  }

  // Each label group runs its own counter-rotation transition and transitionend
  // bubbles, so without this guard whichever label finished first would end the spin.
  function handleTransitionEnd(event) {
    if (event.target !== event.currentTarget) return
    finishSpin()
  }

  return (
    <div className="wheel-wrap">
      <div className="wheel-pointer" aria-hidden="true" />
      <svg
        className="wheel-svg"
        viewBox="0 0 300 300"
        role="img"
        aria-label={
          names.length === 0
            ? 'Wheel is empty — everyone has had a turn'
            : `Wheel with ${names.length} name${names.length === 1 ? '' : 's'}`
        }
        style={{
          transform: `rotate(${rotation}deg)`,
          transitionDuration: spinning ? `${SPIN_DURATION_MS}ms` : '0ms',
        }}
        onTransitionEnd={handleTransitionEnd}
      >
        {names.length === 0 && <circle cx={CENTER} cy={CENTER} r={RADIUS} className="wheel-empty" />}
        {names.map((entry, i) => {
          const start = i * segmentAngle
          const end = start + segmentAngle
          const mid = start + segmentAngle / 2
          const [labelX, labelY] = pointOnCircle(mid, RADIUS * 0.62)
          return (
            <g key={entry.id}>
              {names.length === 1 ? (
                <circle cx={CENTER} cy={CENTER} r={RADIUS} fill={WHEEL_COLORS[0]} stroke="#1b1b2f" strokeWidth="2" />
              ) : (
                <path d={segmentPath(start, end)} fill={WHEEL_COLORS[i % WHEEL_COLORS.length]} stroke="#1b1b2f" strokeWidth="2" />
              )}
              {/* Counter-rotate the label so it stays upright no matter where the wheel stops */}
              <g
                style={{
                  transform: `rotate(${-rotation}deg)`,
                  transformOrigin: `${labelX}px ${labelY}px`,
                  transitionProperty: 'transform',
                  transitionDuration: spinning ? `${SPIN_DURATION_MS}ms` : '0ms',
                  transitionTimingFunction: 'cubic-bezier(0.14, 0.8, 0.16, 1)',
                }}
              >
                <text
                  x={labelX}
                  y={labelY}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="wheel-label"
                  fontSize={names.length > 10 ? 10 : 14}
                >
                  {entry.name}
                </text>
              </g>
            </g>
          )
        })}
      </svg>
      <button className="spin-button" onClick={handleSpin} disabled={!canSpin}>
        {names.length === 0 ? "Everyone's had a turn" : spinning ? 'Spinning…' : 'Spin the Wheel'}
      </button>
    </div>
  )
}
