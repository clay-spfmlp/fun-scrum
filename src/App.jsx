import { useEffect, useState } from 'react'
import { useLocalStorage } from './hooks/useLocalStorage'
import { NameManager } from './components/NameManager'
import { ScoreBoard } from './components/ScoreBoard'
import { Wheel } from './components/Wheel'
import { WinnerOverlay } from './components/WinnerOverlay'
import { CELEBRATIONS, preloadCelebration } from './effects/registry'
import { setMuted as setSoundMuted } from './effects/sound'
import { activePickedIds, migrateNames, migratePickedIds, remainingNames } from './roster'
import { awardSpin, categoryProgress, emptySprint, migrateSprint, pickWeightedCelebration, startNewSprint } from './scoring'
import './App.css'

function App() {
  const [names, setNames] = useLocalStorage('standup-wheel:names', [], migrateNames)
  const [pickedIds, setPickedIds] = useLocalStorage('standup-wheel:picked', [], (stored) =>
    migratePickedIds(stored, names),
  )
  const [muted, setMuted] = useLocalStorage('standup-wheel:muted', false)
  const [sprint, setSprint] = useLocalStorage('standup-wheel:sprint', emptySprint(), migrateSprint)
  const [winner, setWinner] = useState(null)
  const [celebration, setCelebration] = useState(null)
  const [breakdown, setBreakdown] = useState(null)
  const [peek, setPeek] = useState(null)
  const [boardOpen, setBoardOpen] = useState(false)

  useEffect(() => {
    setSoundMuted(muted)
  }, [muted])

  // Ctrl+E jumps to the effects test page — a dev tool for auditioning celebrations
  // without spinning. Skipped while typing so it doesn't hijack a name entry.
  useEffect(() => {
    function handleKeyDown(event) {
      if (!event.ctrlKey || event.key.toLowerCase() !== 'e') return
      const target = event.target
      if (target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return
      }
      event.preventDefault()
      window.location.href = '/effects-test.html'
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const remaining = remainingNames(names, pickedIds)
  const pickedCount = activePickedIds(names, pickedIds).length

  // The celebration is chosen when the spin starts, not when the winner lands, so its
  // gifs and audio have the whole spin to load before the overlay reveals them. The draw
  // is weighted by tier and leans toward celebrations nobody has collected yet.
  function handleSpinStart() {
    const next = pickWeightedCelebration(CELEBRATIONS, {
      excludeId: celebration?.id,
      counts: sprint.counts,
      dry: sprint.dry,
    })
    setCelebration(next)
    preloadCelebration(next)
  }

  // Points are banked on landing rather than on dismiss, so the overlay can show what the
  // spin was worth while it's still on screen. The peek is computed from the *next* sprint
  // state so the dot the winner just filled is already lit.
  function handleLand(winnerEntry) {
    if (celebration) {
      const result = awardSpin({
        sprint,
        personId: winnerEntry.id,
        celebration,
        celebrations: CELEBRATIONS,
      })

      setSprint({ ...result.sprint, startedAt: sprint.startedAt ?? new Date().toISOString() })
      setBreakdown(result.breakdown)
      setPeek(categoryProgress(result.sprint.found, CELEBRATIONS).find((c) => c.id === celebration.category) ?? null)
    }
    setWinner(winnerEntry)
  }

  function handleDismiss() {
    setPickedIds([...pickedIds, winner.id])
    setWinner(null)
  }

  function handleNewRound() {
    setPickedIds([])
  }

  function handleNewSprint() {
    setSprint(startNewSprint(sprint, names, new Date().toISOString()))
    setPickedIds([])
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>🎡 Stand-up Wheel</h1>
        <p>Spin to pick who's up next.</p>
      </header>

      <button
        className="mute-toggle"
        onClick={() => setMuted((m) => !m)}
        aria-pressed={muted}
        title={muted ? 'Sound is off' : 'Sound is on'}
      >
        {muted ? '🔇 Sound off' : '🔊 Sound on'}
      </button>

      <NameManager names={names} onChange={setNames} />

      <Wheel names={remaining} locked={!!winner} onSpinStart={handleSpinStart} onLand={handleLand} />

      {names.length > 0 && (
        <div className="round-status">
          <span>
            {pickedCount} / {names.length} have gone this round
          </span>
          {pickedCount > 0 && (
            <button className="new-round-button" onClick={handleNewRound}>
              New Round
            </button>
          )}
          <button className="new-round-button" onClick={() => setBoardOpen((open) => !open)} aria-expanded={boardOpen}>
            {boardOpen ? 'Hide Board' : 'Board'}
          </button>
        </div>
      )}

      {boardOpen && <ScoreBoard names={names} sprint={sprint} onNewSprint={handleNewSprint} />}

      {winner && celebration && (
        <WinnerOverlay
          winner={winner.name}
          names={names}
          celebration={celebration}
          breakdown={breakdown}
          peek={peek}
          onDismiss={handleDismiss}
        />
      )}
    </div>
  )
}

export default App
