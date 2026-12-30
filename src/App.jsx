import { useEffect, useState } from 'react'
import { useLocalStorage } from './hooks/useLocalStorage'
import { Modal } from './components/Modal'
import { Recap } from './components/Recap'
import { ScoreBoard } from './components/ScoreBoard'
import { TalkPanel } from './components/TalkPanel'
import { TeamPanel } from './components/TeamPanel'
import { Wheel } from './components/Wheel'
import { WinnerOverlay } from './components/WinnerOverlay'
import { CELEBRATIONS, preloadCelebration } from './effects/registry'
import { setMuted as setSoundMuted } from './effects/sound'
import { migrateNames, migratePickedIds } from './roster'
import {
  comeBackLater,
  emptyRound,
  finishTalking,
  formatClock,
  isComplete,
  land,
  meetingMs,
  migrateRound,
  nextRound,
  onWheel,
  rollover,
  setAway,
  startTalking,
  talkMs,
  togglePause,
} from './round'
import {
  awardSpin,
  categoryProgress,
  emptySprint,
  finishTurn,
  migrateSprint,
  pickWeightedCelebration,
  startNewSprint,
} from './scoring'
import { DEFAULT_SETTINGS, LIMIT_CHOICES, migrateSettings } from './settings'
import './App.css'

const UNDO_LIMIT = 10

// Before rounds were saved whole, only the ids of people who had gone were kept.
function firstRound(names) {
  const round = emptyRound(Date.now())
  try {
    const picked = JSON.parse(window.localStorage.getItem('standup-wheel:picked'))
    return { ...round, done: migratePickedIds(picked, names).map((id) => ({ id, ms: null })) }
  } catch {
    return round
  }
}

// A stored turn is only usable while its person and celebration both still exist.
function dropOrphanTurn(round, names) {
  const { current } = round
  if (!current) return round
  const known = names.some((n) => n.id === current.id) && CELEBRATIONS.some((c) => c.id === current.celebrationId)
  return known ? round : { ...round, current: null }
}

function limitLabel(seconds) {
  return seconds === 0 ? 'No limit' : `${formatClock(seconds * 1000)} each`
}

function App() {
  const [names, setNames] = useLocalStorage('standup-wheel:names', [], migrateNames)
  const [round, setRound] = useLocalStorage('standup-wheel:round', () => firstRound(names), (stored) =>
    dropOrphanTurn(migrateRound(stored, Date.now()), names),
  )
  const [sprint, setSprint] = useLocalStorage('standup-wheel:sprint', emptySprint(), migrateSprint)
  const [history, setHistory] = useLocalStorage('standup-wheel:undo', [], (h) => (Array.isArray(h) ? h : []))
  const [settings, setSettings] = useLocalStorage('standup-wheel:settings', DEFAULT_SETTINGS, migrateSettings)
  const [muted, setMuted] = useLocalStorage('standup-wheel:muted', false)

  const [spinning, setSpinning] = useState(false)
  const [lastDrawnId, setLastDrawnId] = useState(null)
  // Only a card that has just been landed on plays its celebration. One brought back by a
  // refresh or an undo goes straight to the card.
  const [fresh, setFresh] = useState(false)
  const [view, setView] = useState(null) // 'board' | 'recap'
  const [fullScreen, setFullScreen] = useState(false)

  useEffect(() => {
    setSoundMuted(muted)
  }, [muted])

  useEffect(() => {
    const update = () => setFullScreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])

  // A tab left open overnight starts the new day by itself.
  useEffect(() => {
    if (spinning) return undefined
    const check = () => setRound((r) => rollover(r, Date.now()))
    const id = window.setInterval(check, 60000)
    document.addEventListener('visibilitychange', check)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [spinning, setRound])

  // Ctrl+E jumps to the effects test page — a dev tool for auditioning celebrations
  // without spinning. The page isn't in production builds, so neither is the shortcut.
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined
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

  // Every change a person makes goes through here, so any of them can be undone.
  function commit(label, next) {
    setHistory([...history, { label, names, round, sprint }].slice(-UNDO_LIMIT))
    if (next.names) setNames(next.names)
    setRound(dropOrphanTurn(next.round ?? round, next.names ?? names))
    if (next.sprint) setSprint(next.sprint)
    setFresh(false)
  }

  // Undo doesn't reach back into an earlier day.
  const last = history.at(-1)
  const canUndo = !spinning && last?.round?.day === round.day

  function handleUndo() {
    setNames(last.names)
    setRound(last.round)
    setSprint(last.sprint)
    setHistory(history.slice(0, -1))
    setFresh(false)
  }

  // --- The turn in progress ---

  const { current } = round
  const person = current && names.find((entry) => entry.id === current.id)
  const celebration = current && CELEBRATIONS.find((c) => c.id === current.celebrationId)

  // Worked out for the card but not saved until the turn starts, so someone who turns out
  // not to be here gets nothing and there is nothing to take back.
  const award =
    current?.phase === 'card'
      ? awardSpin({ sprint, personId: current.id, celebration, celebrations: CELEBRATIONS })
      : null

  // The celebration is chosen when the spin starts, not when the winner lands, so its
  // gifs and audio have the whole spin to load before the overlay reveals them. The draw
  // is weighted by tier and leans toward celebrations nobody has collected yet.
  function handleSpinStart() {
    const next = pickWeightedCelebration(CELEBRATIONS, {
      excludeId: lastDrawnId,
      counts: sprint.counts,
      dry: sprint.dry,
    })
    setLastDrawnId(next.id)
    setSpinning(true)
    if (!settings.quick) preloadCelebration(next)
    return next
  }

  function handleLand(winner, drawn) {
    setSpinning(false)
    setFresh(!settings.quick)
    setRound(land(round, { id: winner.id, celebrationId: drawn.id, now: Date.now() }))
  }

  function handleStart() {
    // oxlint-disable-next-line react/purity -- runs on click, not during render
    const now = Date.now()
    commit(`${person.name} starting`, {
      round: startTalking(round, now),
      sprint: { ...award.sprint, startedAt: sprint.startedAt ?? new Date(now).toISOString() },
    })
  }

  function handleDone() {
    const now = Date.now()
    commit(`${person.name} finishing`, {
      round: finishTalking(round, now),
      sprint: finishTurn({ sprint, personId: person.id, ms: talkMs(current, now), limitSec: settings.limitSec }),
    })
  }

  function handleAway(entry, away) {
    commit(`${entry.name} ${away ? 'not here' : 'here'}`, { round: setAway(round, entry.id, away, Date.now()) })
  }

  function handleNewSprint() {
    const next = startNewSprint(sprint, names, new Date().toISOString())
    commit('new sprint', { round: nextRound(round, Date.now()), sprint: next })
    setView(next.hallOfFame.length > sprint.hallOfFame.length ? 'recap' : null)
  }

  const complete = isComplete(names, round)
  const emptyLabel = !names.length ? 'Add your team to start' : 'Nobody left to pick'

  return (
    <div className="app">
      {/* The winner card covers the page, so nothing behind it should be reachable. */}
      <header className="app-header" inert={!!award}>
        <h1>🎡 Stand-up Wheel</h1>
        <div className="toolbar">
          <button className="pill" onClick={handleUndo} disabled={!canUndo} title={canUndo ? `Undo: ${last.label}` : undefined}>
            ↩ Undo
          </button>
          <button className="pill" onClick={() => setView('board')} disabled={spinning || !names.length}>
            Scores
          </button>
          <label className="pill">
            <span className="visually-hidden">Time limit per person</span>⏱
            <select
              value={settings.limitSec}
              onChange={(e) => setSettings({ ...settings, limitSec: Number(e.target.value) })}
            >
              {LIMIT_CHOICES.map((seconds) => (
                <option key={seconds} value={seconds}>
                  {limitLabel(seconds)}
                </option>
              ))}
            </select>
          </label>
          <button
            className="pill"
            aria-pressed={settings.quick}
            disabled={spinning}
            title="A short spin and no celebration"
            onClick={() => setSettings({ ...settings, quick: !settings.quick })}
          >
            ⚡ Quick mode
          </button>
          <button className="pill" onClick={() => setMuted((m) => !m)}>
            {muted ? '🔇 Sound off' : '🔊 Sound on'}
          </button>
          {document.fullscreenEnabled && (
            <button
              className="pill"
              onClick={() => (fullScreen ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
            >
              {fullScreen ? 'Exit full screen' : '⛶ Full screen'}
            </button>
          )}
        </div>
      </header>

      <main className="layout" inert={!!award}>
        <div className="stage">
          {current?.phase === 'talking' ? (
            <TalkPanel
              key={current.id}
              name={person.name}
              current={current}
              limitSec={settings.limitSec}
              onPause={() => setRound(togglePause(round, Date.now()))}
              onDone={handleDone}
            />
          ) : complete ? (
            <section className="talk">
              <p className="talk-label">Stand-up complete</p>
              <h2 className="talk-name">That’s everyone! 🎉</h2>
              <div className="talk-clock">{formatClock(meetingMs(names, round, round.lastDoneAt))}</div>
              <p className="talk-note">
                {round.done.length} update{round.done.length === 1 ? '' : 's'}. A new round starts by itself tomorrow.
              </p>
            </section>
          ) : (
            <Wheel
              names={onWheel(names, round)}
              quick={settings.quick}
              emptyLabel={emptyLabel}
              onSpinStart={handleSpinStart}
              onLand={handleLand}
            />
          )}
        </div>

        <TeamPanel
          names={names}
          round={round}
          spinning={spinning}
          onNamesChange={(next) => commit('team list change', { names: next })}
          onAway={handleAway}
          onNewRound={() => commit('new round', { round: nextRound(round, Date.now()) })}
        />
      </main>

      {view === 'board' && (
        <Modal label="Sprint scores" onClose={() => setView(null)}>
          <ScoreBoard names={names} sprint={sprint} onNewSprint={handleNewSprint} onRecap={() => setView('recap')} />
        </Modal>
      )}
      {view === 'recap' && (
        <Modal label="Sprint recap" onClose={() => setView(null)}>
          <Recap sprints={sprint.hallOfFame} />
        </Modal>
      )}

      {award && (
        <WinnerOverlay
          winner={person.name}
          names={names}
          celebration={celebration}
          instant={!fresh}
          breakdown={award.breakdown}
          peek={categoryProgress(award.sprint.found, CELEBRATIONS).find((c) => c.id === celebration.category) ?? null}
          onStart={handleStart}
          onLater={() => commit(`${person.name} going later`, { round: comeBackLater(round, person.id, Date.now()) })}
          onAway={() => handleAway(person, true)}
        />
      )}
    </div>
  )
}

export default App
