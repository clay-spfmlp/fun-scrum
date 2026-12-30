import { useEffect, useRef } from 'react'
import { playChime } from '../effects/sound'
import { useNow } from '../hooks/useNow'
import { formatClock, talkMs } from '../round'

// Whose turn it is and how long they've had. Takes the wheel's place while they talk.
export function TalkPanel({ name, current, limitSec, onPause, onDone }) {
  const paused = current.runningSince === null
  const now = useNow(!paused)
  const doneRef = useRef(null)

  const ms = talkMs(current, now)
  const limitMs = limitSec * 1000
  const over = limitSec > 0 && ms > limitMs
  const close = limitSec > 0 && !over && ms > limitMs * 0.8

  useEffect(() => {
    doneRef.current?.focus()
  }, [])

  // Chime once, when the limit is crossed — not when the page is opened already past it.
  const wasOver = useRef(over)
  useEffect(() => {
    if (over && !wasOver.current) playChime([659.25, 523.25])
    wasOver.current = over
  }, [over])

  return (
    <section className={`talk${over ? ' talk-over' : close ? ' talk-close' : ''}`} aria-label={`${name} is talking`}>
      <p className="talk-label">{paused ? 'Paused' : 'Now talking'}</p>
      <h2 className="talk-name">{name}</h2>
      <div className="talk-clock" role="timer">
        {formatClock(ms)}
      </div>
      {limitSec > 0 && (
        <>
          <div className="talk-bar" aria-hidden="true">
            <span style={{ width: `${Math.min(100, (ms / limitMs) * 100)}%` }} />
          </div>
          <p className="talk-note">{over ? `${formatClock(ms - limitMs)} over` : `of ${formatClock(limitMs)}`}</p>
        </>
      )}
      <div className="talk-actions">
        <button className="spin-button" onClick={onDone} ref={doneRef}>
          Done
        </button>
        <button className="pill" onClick={onPause}>
          {paused ? 'Resume' : 'Pause'}
        </button>
      </div>
    </section>
  )
}
