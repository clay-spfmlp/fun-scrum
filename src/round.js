// One day's stand-up: who has gone, who is away, who asked to go later, and whose turn
// it is right now. Pure functions with the time passed in, so all of it can be tested
// without React or a clock.
//
// The turn in progress is part of the stored round. It used to live only in component
// state, so refreshing on the winner card kept the points but forgot the person had been
// picked, and they could be drawn and scored a second time.

// A new calendar day starts a new round, unless the round was touched this recently. The
// grace period keeps a stand-up that runs past midnight from being wiped halfway.
export const ROLLOVER_GRACE_MS = 3 * 60 * 60 * 1000

export function dayKey(now) {
  const date = new Date(now)
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function emptyRound(now) {
  return {
    version: 1,
    day: dayKey(now),
    lastActivity: now,
    startedAt: null,
    lastDoneAt: null,
    done: [], // { id, ms }, in the order people went
    away: [],
    later: [],
    current: null, // { id, celebrationId, phase: 'card' | 'talking', elapsedMs, runningSince }
  }
}

const strings = (value) => (Array.isArray(value) ? value.filter((v) => typeof v === 'string') : [])
const numberOr = (value, fallback) => (Number.isFinite(value) ? value : fallback)

export function rollover(round, now) {
  if (round.day === dayKey(now) || now - round.lastActivity < ROLLOVER_GRACE_MS) return round
  return emptyRound(now)
}

export function migrateRound(stored, now) {
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return emptyRound(now)

  const c = stored.current
  const current =
    c && typeof c.id === 'string' && typeof c.celebrationId === 'string' && (c.phase === 'card' || c.phase === 'talking')
      ? {
          id: c.id,
          celebrationId: c.celebrationId,
          phase: c.phase,
          elapsedMs: numberOr(c.elapsedMs, 0),
          runningSince: numberOr(c.runningSince, null),
        }
      : null

  return rollover(
    {
      version: 1,
      day: typeof stored.day === 'string' ? stored.day : dayKey(now),
      lastActivity: numberOr(stored.lastActivity, now),
      startedAt: numberOr(stored.startedAt, null),
      lastDoneAt: numberOr(stored.lastDoneAt, null),
      done: (Array.isArray(stored.done) ? stored.done : [])
        .filter((d) => d && typeof d.id === 'string')
        .map((d) => ({ id: d.id, ms: numberOr(d.ms, null) })),
      away: strings(stored.away),
      later: strings(stored.later),
      current,
    },
    now,
  )
}

// --- Reading a round ------------------------------------------------------------

export function statusOf(round, id) {
  if (round.current?.id === id) return 'now'
  if (round.done.some((d) => d.id === id)) return 'done'
  if (round.away.includes(id)) return 'away'
  if (round.later.includes(id)) return 'later'
  return 'waiting'
}

// Who is on the wheel. People who asked to go later stay off it until everyone else has
// been, then they are the only ones left on it. The person whose card is showing still
// counts, so the wheel doesn't redraw itself behind the card.
export function onWheel(names, round) {
  const status = (entry) => statusOf(round, entry.id)
  const waiting = names.filter((entry) => status(entry) === 'waiting' || status(entry) === 'now')
  return waiting.length ? waiting : names.filter((entry) => status(entry) === 'later')
}

export function isComplete(names, round) {
  return round.done.length > 0 && !round.current && onWheel(names, round).length === 0
}

export function talkMs(current, now) {
  if (!current) return 0
  return current.elapsedMs + (current.runningSince === null ? 0 : Math.max(0, now - current.runningSince))
}

// First spin to last person finished, or to now while the round is still going.
export function meetingMs(names, round, now) {
  if (round.startedAt === null) return 0
  const end = isComplete(names, round) && round.lastDoneAt !== null ? round.lastDoneAt : now
  return Math.max(0, end - round.startedAt)
}

export function formatClock(ms) {
  const seconds = Math.floor(Math.max(0, ms) / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

// --- Changing a round -----------------------------------------------------------

const without = (list, id) => list.filter((x) => x !== id)

export function land(round, { id, celebrationId, now }) {
  return {
    ...round,
    lastActivity: now,
    startedAt: round.startedAt ?? now,
    current: { id, celebrationId, phase: 'card', elapsedMs: 0, runningSince: null },
  }
}

export function startTalking(round, now) {
  if (!round.current) return round
  return { ...round, lastActivity: now, current: { ...round.current, phase: 'talking', elapsedMs: 0, runningSince: now } }
}

export function togglePause(round, now) {
  if (round.current?.phase !== 'talking') return round
  const paused = round.current.runningSince === null
  return {
    ...round,
    lastActivity: now,
    current: { ...round.current, elapsedMs: talkMs(round.current, now), runningSince: paused ? now : null },
  }
}

export function finishTalking(round, now) {
  if (round.current?.phase !== 'talking') return round
  const { id } = round.current
  return {
    ...round,
    lastActivity: now,
    lastDoneAt: now,
    done: [...round.done.filter((d) => d.id !== id), { id, ms: talkMs(round.current, now) }],
    later: without(round.later, id),
    current: null,
  }
}

export function setAway(round, id, away, now) {
  return {
    ...round,
    lastActivity: now,
    away: away ? [...without(round.away, id), id] : without(round.away, id),
    later: without(round.later, id),
    current: round.current?.id === id ? null : round.current,
  }
}

export function comeBackLater(round, id, now) {
  return {
    ...round,
    lastActivity: now,
    later: [...without(round.later, id), id],
    current: round.current?.id === id ? null : round.current,
  }
}

// Another go round on the same day. Whoever is away is still away.
export function nextRound(round, now) {
  return { ...emptyRound(now), away: round.away }
}
