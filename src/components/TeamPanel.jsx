import { useState } from 'react'
import { useNow } from '../hooks/useNow'
import { formatClock, isComplete, meetingMs, onWheel, statusOf } from '../round'
import { NameManager } from './NameManager'

const ORDER = ['now', 'waiting', 'later', 'done', 'away']
const STATUS_LABEL = { now: 'Up now', waiting: '', later: 'Later', done: 'Done', away: 'Away' }

// Who has gone, who is left and who isn't here.
export function TeamPanel({ names, round, spinning, onNamesChange, onAway, onNewRound }) {
  const [confirming, setConfirming] = useState(false)
  const complete = isComplete(names, round)
  const now = useNow(round.startedAt !== null && !complete, 1000)

  const rows = names
    .map((entry) => ({
      ...entry,
      status: statusOf(round, entry.id),
      turn: round.done.findIndex((d) => d.id === entry.id),
    }))
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.turn - b.turn)

  const count = (status) => rows.filter((row) => row.status === status).length
  const here = names.length - count('away')
  const left = onWheel(names, round).length

  function newRound() {
    setConfirming(false)
    onNewRound()
  }

  return (
    <aside className="team">
      {/* Changing the list mid-spin would move the slices under the pointer. */}
      <fieldset disabled={spinning}>
        {names.length > 0 && (
          <>
            <div className="team-head">
              <h2>
                {count('done')} of {here} done
              </h2>
              {round.startedAt !== null && (
                <span className="team-clock" title="Time since the first spin">
                  Total {formatClock(meetingMs(names, round, now))}
                </span>
              )}
            </div>

            <ul className="team-list">
              {rows.map((row) => {
                const ms = round.done[row.turn]?.ms
                return (
                  <li key={row.id} className={`team-row team-${row.status}`}>
                    <span className="team-name">{row.name}</span>
                    <span className="team-status">
                      {row.status === 'done' && Number.isFinite(ms) ? `✓ ${formatClock(ms)}` : STATUS_LABEL[row.status]}
                    </span>
                    {(row.status === 'waiting' || row.status === 'later') && (
                      <button onClick={() => onAway(row, true)} aria-label={`${row.name} is not here`}>
                        Not here
                      </button>
                    )}
                    {row.status === 'away' && (
                      <button onClick={() => onAway(row, false)} aria-label={`${row.name} is here`}>
                        Here now
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>

            {round.done.length > 0 &&
              (confirming ? (
                <div className="team-confirm" role="alertdialog" aria-label="Start a new round?">
                  <p>
                    Put everyone who has gone back on the wheel?
                    {left > 0 && ` ${left} ${left === 1 ? 'person hasn’t' : 'people haven’t'} gone yet.`}
                  </p>
                  <button className="pill pill-strong" onClick={newRound}>
                    Yes, new round
                  </button>
                  <button className="pill" onClick={() => setConfirming(false)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button className="pill" onClick={() => setConfirming(true)}>
                  New round
                </button>
              ))}
          </>
        )}
        <NameManager names={names} onChange={onNamesChange} />
      </fieldset>
    </aside>
  )
}
