import { useEffect, useRef, useState } from 'react'
import { useLocalStorage } from './hooks/useLocalStorage'
import { CELEBRATIONS } from './effects/registry'
import { stopAll } from './effects/runtime'
import { setMuted as setSoundMuted } from './effects/sound'
import { CATEGORIES, celebrationDuration, TIERS, TIER_IDS } from './tiers'
import './EffectsTestPage.css'

// Gap between the end of one effect and the start of the next during sequential playback.
const GAP_MS = 400
const DEFAULT_STAGE_BG = 'black'

// Stand-in roster so roster-aware celebrations (End Credits) are testable here, where there
// is no wheel to read names from.
const SAMPLE_WINNER = 'Ada Lovelace'
const SAMPLE_NAMES = [
  { id: 's1', name: 'Ada Lovelace' },
  { id: 's2', name: 'Grace Hopper' },
  { id: 's3', name: 'Alan Turing' },
  { id: 's4', name: 'Katherine Johnson' },
  { id: 's5', name: 'Linus' },
  { id: 's6', name: 'Margaret Hamilton' },
  { id: 's7', name: 'Dennis Ritchie' },
]

export default function EffectsTestPage() {
  const containerRef = useRef(null)
  const queueRef = useRef([])
  const timerRef = useRef(null)
  const stageTimerRef = useRef(null)
  const [lastPlayed, setLastPlayed] = useState(null)
  const [tierFilter, setTierFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [playingAll, setPlayingAll] = useState(false)
  // The background the current effect is playing against, or null when idle. Auditioning
  // against the page's normal chrome was misleading — the wheel now plays every effect on
  // a blank stage, and some animations only turn out to be broken once you see them there.
  const [stage, setStage] = useState(null)
  // Same key the wheel uses, so muting here carries over there and back. sound.js keeps
  // its mute flag in module scope, which resets on every page load — hence the effect.
  const [muted, setMuted] = useLocalStorage('standup-wheel:muted', false)

  useEffect(() => {
    setSoundMuted(muted)
  }, [muted])

  const visible = CELEBRATIONS.filter(
    (c) => (tierFilter === 'all' || c.tier === tierFilter) && (categoryFilter === 'all' || c.category === categoryFilter),
  )

  function clearStage() {
    if (stageTimerRef.current) clearTimeout(stageTimerRef.current)
    stageTimerRef.current = null
    setStage(null)
  }

  function play(celebration) {
    // Cut off whatever is still running, otherwise rapid clicking stacks up
    // overlapping music clips and makes each effect impossible to judge.
    stopAll()
    setLastPlayed(`${celebration.name} · ${TIERS[celebration.tier].label}`)
    setStage(celebration.stage ?? DEFAULT_STAGE_BG)

    // Raw setTimeout, like the sequence stepper: stopAll() clears every later() timer, so
    // a tracked one would be cancelled by the next effect in a sequence.
    if (stageTimerRef.current) clearTimeout(stageTimerRef.current)
    stageTimerRef.current = setTimeout(() => setStage(null), celebrationDuration(celebration) + GAP_MS)

    if (containerRef.current) celebration.run(containerRef.current, { winner: SAMPLE_WINNER, names: SAMPLE_NAMES })
  }

  function stopSequence() {
    // Raw clearTimeout to match the raw setTimeout below.
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
    queueRef.current = []
    setPlayingAll(false)
  }

  // Deliberately NOT runtime's later(): play() calls stopAll(), which clears every tracked
  // timer — so a queue scheduled through later() would cancel its own next step.
  function playSequence(list) {
    if (!list.length) return
    queueRef.current = [...list]
    setPlayingAll(true)

    const step = () => {
      const next = queueRef.current.shift()
      if (!next) {
        stopSequence()
        clearStage()
        return
      }
      play(next)
      timerRef.current = setTimeout(step, celebrationDuration(next) + GAP_MS)
    }

    step()
  }

  useEffect(
    () => () => {
      stopSequence()
      clearStage()
    },
    [],
  )

  // Clicking the stage cuts the effect short, the same way it does on the wheel — without
  // it the page is unclickable for however long the effect runs.
  function dismissStage() {
    stopAll()
    stopSequence()
    clearStage()
  }

  function singleClick(celebration) {
    stopSequence()
    play(celebration)
  }

  return (
    <div className="effects-test-page">
      <div className="effects-test-fx-container" ref={containerRef} />

      {stage && (
        <div
          className="effects-test-stage"
          style={{ background: stage }}
          onClick={dismissStage}
          title="Click to stop"
        />
      )}

      <header className="effects-test-header">
        <a className="effects-test-back" href="/">
          ← Back to Wheel
        </a>
        <h1>🧪 Effects Test</h1>
        <p>Testing page — click any button to trigger that celebration on its own, no spin required.</p>
        <p className="effects-test-last-played">{lastPlayed ? `Last played: ${lastPlayed}` : 'Nothing played yet'}</p>
      </header>

      <div className="effects-test-filters">
        <label>
          Tier
          <select value={tierFilter} onChange={(e) => setTierFilter(e.target.value)}>
            <option value="all">All tiers</option>
            {TIER_IDS.map((tier) => (
              <option key={tier} value={tier}>
                {TIERS[tier].label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Category
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="all">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
        </label>

        <div className="effects-test-actions">
          <button
            className="mute-toggle"
            onClick={() => setMuted((m) => !m)}
            aria-pressed={muted}
            title={muted ? 'Sound is off' : 'Sound is on'}
          >
            {muted ? '🔇 Sound off' : '🔊 Sound on'}
          </button>

          {playingAll ? (
            <button className="effects-test-sequence" onClick={stopSequence}>
              ■ Stop sequence
            </button>
          ) : (
            <button className="effects-test-sequence" onClick={() => playSequence(visible)} disabled={!visible.length}>
              ▶ Play these {visible.length} back-to-back
            </button>
          )}
        </div>
      </div>

      <div className="effects-test-grid">
        {visible.map((celebration) => (
          <button
            key={celebration.id}
            className="effects-test-button"
            style={{ '--tier-color': `var(--tier-${celebration.tier})` }}
            onClick={() => singleClick(celebration)}
          >
            {celebration.name}
            <span className="effects-test-tier">{TIERS[celebration.tier].label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
