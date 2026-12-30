import { useState } from 'react'
import { CELEBRATIONS } from '../effects/registry'
import { categoryProgress, leaderboard } from '../scoring'
import { CATEGORIES, CATEGORY_SHARE, ON_TIME_BONUS, TIER_IDS, TIERS } from '../tiers'
import { Standings } from './Recap'

// Celebrations for one category, rarest first, so every column of the board reads the
// same way top to bottom: the Legendary is always the top cell.
function columnFor(categoryId) {
  return TIER_IDS.flatMap((tier) => CELEBRATIONS.filter((c) => c.category === categoryId && c.tier === tier))
}

const COLUMNS = CATEGORIES.map((category) => ({ ...category, cells: columnFor(category.id) }))

export function ScoreBoard({ names, sprint, onNewSprint, onRecap }) {
  const [confirming, setConfirming] = useState(false)

  const standings = leaderboard(names, sprint)
  const progress = categoryProgress(sprint.found, CELEBRATIONS)
  const collected = Object.keys(sprint.found).length

  function confirmNewSprint() {
    setConfirming(false)
    onNewSprint()
  }

  return (
    <section className="scoreboard">
      <div className="scoreboard-head">
        <h2>Sprint standings</h2>
        <span className="scoreboard-collected">{collected} / {CELEBRATIONS.length} collected</span>
      </div>

      {standings.length === 0 ? (
        <p className="scoreboard-empty">Add some names and spin to start scoring.</p>
      ) : (
        <Standings entries={standings} />
      )}

      <p className="scoreboard-rules">
        Finish on time for +{ON_TIME_BONUS}. When a category is completed, everyone gets +{CATEGORY_SHARE} for each
        celebration they found in it.
      </p>

      <div className="board">
        {COLUMNS.map((column) => {
          const state = progress.find((p) => p.id === column.id)
          return (
            <div
              key={column.id}
              className={`board-column${state?.complete ? ' board-column-complete' : ''}${
                state?.oneAway ? ' board-column-one-away' : ''
              }`}
            >
              <span className="board-column-label" title={column.label}>
                {column.label}
              </span>
              <span className="board-column-count">
                {state?.found ?? 0}/{state?.total ?? 0}
              </span>
              <div className="board-cells">
                {column.cells.map((celebration) => {
                  const found = !!sprint.found[celebration.id]
                  return (
                    <span
                      key={celebration.id}
                      className={`board-cell${found ? ' board-cell-found' : ''}`}
                      style={{ '--tier-color': `var(--tier-${celebration.tier})` }}
                      // Unfound cells stay anonymous — not knowing what's missing is the
                      // point of a collection board.
                      title={found ? `${celebration.name} · ${TIERS[celebration.tier].label}` : '???'}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {confirming ? (
        <div className="scoreboard-confirm" role="alertdialog" aria-labelledby="new-sprint-warning">
          <p id="new-sprint-warning">
            Finish this sprint? Scores and the board start again from zero, and the results are saved in the recap.
          </p>
          <button className="scoreboard-confirm-yes" onClick={confirmNewSprint}>
            Yes, start a new sprint
          </button>
          <button className="pill" onClick={() => setConfirming(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <div className="scoreboard-actions">
          <button className="pill" onClick={() => setConfirming(true)}>
            New Sprint
          </button>
          {sprint.hallOfFame.length > 0 && (
            <button className="pill" onClick={onRecap}>
              Past sprints ({sprint.hallOfFame.length})
            </button>
          )}
        </div>
      )}
    </section>
  )
}
