import { useEffect, useRef, useState } from 'react'
import { later, prefersReducedMotion, stopAll } from '../effects/runtime'
import { celebrationDuration, TIERS } from '../tiers'

// The reveal runs in two phases so the animation and the scoreboard stop competing for
// attention. Previously the card rendered with the effect firing over it, which made the
// busiest moment of the animation also the moment you were trying to read a name off it.
//
//   stage — screen goes black, the effect plays alone on it
//   card  — effect is done, the name/tier/points card comes up
//
// Black rather than white: the app is dark-themed throughout, and a full-screen white
// wash is both harsher and closer to a photosensitivity trigger. Individual celebrations
// can override it with a `stage` field — Blackout needs white, because "the lights go out"
// reads as nothing when the stage is already black.
const DEFAULT_STAGE_BG = 'black'
const STAGE_FADE_MS = 220
// A beat of quiet after the effect ends before the card arrives, so they read as separate
// moments rather than a cross-fade.
const CARD_GAP_MS = 260
// Under reduced motion the effects are mostly static, so there's nothing to wait through.
const REDUCED_STAGE_MS = 600
const HINT_DELAY_MS = 1200

const FOCUSABLE = 'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

export function WinnerOverlay({ winner, names, celebration, instant, breakdown, peek, onStart, onLater, onAway }) {
  const containerRef = useRef(null)
  const startButtonRef = useRef(null)
  const [phase, setPhase] = useState(instant ? 'card' : 'stage')
  const [hintShown, setHintShown] = useState(false)

  // Read by celebration.run() a beat after mount. Held in a ref rather than listed as an
  // effect dependency on purpose: adding winner/names to the deps would re-run the effect if
  // the roster changed, restarting the whole celebration mid-reveal.
  const contextRef = useRef({ winner, names })

  useEffect(() => {
    contextRef.current = { winner, names }
  })

  // With `instant` there is no stage: quick mode, or a card restored by a refresh or undo.
  useEffect(() => {
    if (instant) return undefined
    const previouslyFocused = document.activeElement
    // Nothing is focusable during the stage phase, so focus the dialog itself — otherwise
    // Escape and the skip keys wouldn't reach the handler.
    containerRef.current?.focus()

    const reduced = prefersReducedMotion()
    const hold = reduced ? REDUCED_STAGE_MS : celebrationDuration(celebration)

    later(() => {
      // Celebrations get the winner and the roster as an optional second argument.
      if (containerRef.current) celebration.run(containerRef.current, contextRef.current)
    }, STAGE_FADE_MS)

    later(() => setHintShown(true), HINT_DELAY_MS)
    later(() => setPhase('card'), STAGE_FADE_MS + hold + CARD_GAP_MS)

    // Celebrations schedule timers, nodes and audio that outlive this component —
    // a 5-second music clip would otherwise play on over the next spin.
    return () => {
      stopAll()
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [celebration, instant])

  // Move focus onto Start the moment the card exists.
  useEffect(() => {
    if (phase === 'card') startButtonRef.current?.focus()
  }, [phase])

  // Cuts the animation short and jumps to the card. stopAll() kills the effect's timers,
  // nodes and audio — including the timer that would have advanced the phase, which is why
  // the phase is set directly here rather than left to fire.
  function skipToCard() {
    if (phase === 'card') return
    stopAll()
    setPhase('card')
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      // During the animation Escape means "get on with it". On the card it does nothing:
      // the three buttons do different things, so there is no safe one to assume.
      skipToCard()
      return
    }

    if (phase === 'stage' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault()
      skipToCard()
      return
    }

    if (event.key !== 'Tab') return

    const focusables = containerRef.current ? [...containerRef.current.querySelectorAll(FOCUSABLE)] : []
    if (!focusables.length) {
      // Stage phase has no controls — keep Tab from escaping the dialog entirely.
      event.preventDefault()
      return
    }

    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    const active = document.activeElement
    const outside = !containerRef.current.contains(active)

    if (event.shiftKey && (active === first || outside)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (active === last || outside)) {
      event.preventDefault()
      first.focus()
    }
  }

  const tier = TIERS[celebration.tier]

  return (
    <div
      className={`winner-overlay winner-overlay-${phase}`}
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Next up: ${winner}`}
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      onClick={phase === 'stage' ? skipToCard : undefined}
      style={{ '--stage-bg': celebration.stage ?? DEFAULT_STAGE_BG }}
    >
      {/* Announced immediately rather than when the card appears — a screen reader user
          shouldn't have to sit through an animation they can't see to hear who's up. */}
      <p className="visually-hidden" role="status">
        Next up: {winner}
        {breakdown ? `. ${tier?.label ?? ''} celebration, ${breakdown.total} points.` : ''}
      </p>

      {phase === 'stage' && hintShown && (
        <p className="stage-hint" aria-hidden="true">
          click or press Esc to skip
        </p>
      )}

      {phase === 'card' && (
        <div className="winner-card">
          <p className="winner-label">Next up</p>
          <h2 className="winner-name" id="winner-name">
            {winner}
          </h2>

          {tier && (
            <div className="tier-badge tier-badge-shown" style={{ '--tier-color': `var(--tier-${celebration.tier})` }}>
              <span className="tier-badge-label">{tier.label}</span>
              {breakdown && <span className="tier-badge-points">+{breakdown.total}</span>}
            </div>
          )}

          <p className="celebration-tag">{celebration.name}</p>

          {breakdown && (breakdown.firstDiscovery > 0 || breakdown.clearBonus > 0) && (
            <ul className="score-bonuses">
              {breakdown.firstDiscovery > 0 && <li>🆕 First discovery +{breakdown.firstDiscovery}</li>}
              {breakdown.clearBonus > 0 && (
                <li className="score-bonus-clear">
                  ✅ {peek?.label ?? 'Category'} complete +{breakdown.clearBonus}
                </li>
              )}
              {breakdown.shareBonus > 0 && <li className="score-bonus-clear">🤝 Your share of it +{breakdown.shareBonus}</li>}
            </ul>
          )}

          {peek && (
            <div className="category-peek">
              <span className="category-peek-label">
                {peek.label} {peek.found}/{peek.total}
              </span>
              <span className={`category-peek-dots${peek.oneAway ? ' category-peek-one-away' : ''}`}>
                {Array.from({ length: peek.total }, (_, i) => (
                  <span key={i} className={`category-peek-dot${i < peek.found ? ' category-peek-dot-found' : ''}`} />
                ))}
              </span>
            </div>
          )}

          <button className="next-button" onClick={onStart} ref={startButtonRef}>
            Start turn
          </button>
          <div className="winner-skips">
            <button className="pill" onClick={onLater}>
              Come back to me
            </button>
            <button className="pill" onClick={onAway}>
              Not here
            </button>
          </div>
          <p className="winner-skips-note">Skipped turns score no points.</p>
        </div>
      )}
    </div>
  )
}
