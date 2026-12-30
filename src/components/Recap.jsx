import { useState } from 'react'

const dateOf = (iso) => {
  const date = new Date(iso)
  return iso && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : null
}

const people = (names) => (names.length > 3 ? `${names.length}-way tie` : names.join(' & '))

// Finished sprints, newest first. Older saved sprints have no awards, so those are optional.
export function Recap({ sprints }) {
  const [index, setIndex] = useState(sprints.length - 1)
  const sprint = sprints[index]
  const standings = Array.isArray(sprint.standings) ? sprint.standings : []
  const awards = Array.isArray(sprint.awards) ? sprint.awards : []
  const dates = [dateOf(sprint.startedAt), dateOf(sprint.endedAt)].filter(Boolean).join(' – ')

  return (
    <section className="recap">
      <p className="recap-dates">Sprint recap{dates && ` · ${dates}`}</p>
      <h2 className="recap-winner">🏆 {sprint.winner ?? 'No winner'}</h2>
      {Number.isFinite(sprint.collected) && <p className="recap-found">{sprint.collected} celebrations collected</p>}

      {awards.length > 0 && (
        <ul className="recap-awards">
          {awards.map((award) => (
            <li key={award.id}>
              <span>{award.label}</span>
              <strong>{people(award.names)}</strong>
              <span>{award.detail}</span>
            </li>
          ))}
        </ul>
      )}

      <Standings entries={standings} />

      {sprints.length > 1 && (
        <div className="recap-nav">
          <button className="pill" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            ‹ Older
          </button>
          <span>
            {index + 1} of {sprints.length}
          </span>
          <button className="pill" disabled={index === sprints.length - 1} onClick={() => setIndex(index + 1)}>
            Newer ›
          </button>
        </div>
      )}
    </section>
  )
}

export function Standings({ entries }) {
  return (
    <ol className="leaderboard">
      {entries.map((entry, i) => {
        // Equal points share a rank.
        const rank = entries.findIndex((other) => other.points === entry.points) + 1
        return (
          <li key={entry.id ?? i} className={rank === 1 && entry.points > 0 ? 'leaderboard-leader' : undefined}>
            <span className="leaderboard-rank">{rank}</span>
            <span className="leaderboard-name">{entry.name}</span>
            {entry.finishes > 0 && (
              <span className="leaderboard-finishes" title={`Finished ${entry.finishes} of the categories`}>
                {'★'.repeat(entry.finishes)}
              </span>
            )}
            <span className="leaderboard-points">{entry.points}</span>
          </li>
        )
      })}
    </ol>
  )
}
