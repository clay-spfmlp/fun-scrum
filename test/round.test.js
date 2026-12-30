import { describe, expect, it } from 'vitest'
import {
  ROLLOVER_GRACE_MS,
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
  statusOf,
  talkMs,
  togglePause,
} from '../src/round'
import { migrateSettings } from '../src/settings'
import { fitLabel, LABEL_LENGTH } from '../src/wheelMath'

const T = new Date(2026, 11, 30, 9, 0).getTime()
const names = ['a', 'b', 'c'].map((id) => ({ id, name: id }))
const ids = (list) => list.map((e) => e.id)
const turn = (round, id, at, ms) =>
  finishTalking(startTalking(land(round, { id, celebrationId: 'doge', now: at }), at), at + ms)

describe('taking turns', () => {
  it('times a turn, leaving out pauses', () => {
    let round = startTalking(land(emptyRound(T), { id: 'a', celebrationId: 'doge', now: T }), T)
    round = togglePause(round, T + 10000)
    expect(talkMs(round.current, T + 60000)).toBe(10000)
    round = finishTalking(togglePause(round, T + 60000), T + 65000)
    expect(round.done).toEqual([{ id: 'a', ms: 15000 }])
    expect(ids(onWheel(names, round))).toEqual(['b', 'c'])
  })

  it('keeps people who asked to go later off the wheel until everyone else has been', () => {
    let round = land(emptyRound(T), { id: 'a', celebrationId: 'doge', now: T })
    round = comeBackLater(round, 'a', T)
    expect(round.current).toBe(null)
    expect(ids(onWheel(names, round))).toEqual(['b', 'c'])
    round = turn(turn(round, 'b', T, 1), 'c', T, 1)
    expect(isComplete(names, round)).toBe(false)
    expect(ids(onWheel(names, round))).toEqual(['a'])
    round = turn(round, 'a', T, 1)
    expect(isComplete(names, round)).toBe(true)
  })

  it('takes an absent person off the wheel, and puts them back if they turn up', () => {
    let round = setAway(land(emptyRound(T), { id: 'a', celebrationId: 'doge', now: T }), 'a', true, T)
    expect(round.current).toBe(null)
    expect(statusOf(round, 'a')).toBe('away')
    round = turn(turn(round, 'b', T, 1000), 'c', T, 5000)
    expect(isComplete(names, round)).toBe(true)
    expect(meetingMs(names, round, T + 999999)).toBe(5000)
    expect(ids(onWheel(names, setAway(round, 'a', false, T)))).toEqual(['a'])
  })

  it('keeps people away in a second round on the same day', () => {
    const round = nextRound(setAway(turn(emptyRound(T), 'b', T, 1), 'a', true, T), T)
    expect(round).toMatchObject({ done: [], away: ['a'], startedAt: null })
  })
})

describe('who is on the wheel', () => {
  it('goes by id, so namesakes are separate people and a rename changes nothing', () => {
    const round = turn(emptyRound(T), 'x', T, 1)
    const team = [{ id: 'x', name: 'Dan' }, { id: 'y', name: 'Dan' }]
    expect(ids(onWheel(team, round))).toEqual(['y'])
    expect(ids(onWheel([{ id: 'x', name: 'Daniel' }, team[1]], round))).toEqual(['y'])
  })
})

describe('storage and new days', () => {
  it('restores a turn in progress, so a refresh cannot free someone to be picked again', () => {
    const round = land(emptyRound(T), { id: 'a', celebrationId: 'doge', now: T })
    expect(migrateRound(JSON.parse(JSON.stringify(round)), T + 1000)).toEqual(round)
  })

  it('starts fresh the next day', () => {
    const round = setAway(turn(emptyRound(T), 'b', T, 1), 'a', true, T)
    expect(rollover(round, T + 24 * 3600000)).toMatchObject({ day: '2026-12-31', done: [], away: [] })
    expect(rollover(round, T + 3600000)).toBe(round)
  })

  it('does not wipe a stand-up that runs past midnight', () => {
    const late = new Date(2026, 11, 30, 23, 55).getTime()
    const round = turn(emptyRound(late), 'a', late, 1000)
    expect(rollover(round, late + 10 * 60000)).toBe(round)
    expect(rollover(round, late + 1000 + ROLLOVER_GRACE_MS).done).toEqual([])
  })

  it('survives junk', () => {
    for (const junk of [null, 4, [], 'x']) expect(migrateRound(junk, T)).toEqual(emptyRound(T))
    expect(migrateRound({ done: [null, { id: 'a' }], away: 'x', current: { id: 1 } }, T)).toEqual({
      ...emptyRound(T),
      done: [{ id: 'a', ms: null }],
    })
    expect(migrateSettings(null)).toEqual({ limitSec: 60, quick: false })
    expect(migrateSettings({ limitSec: 0, quick: true })).toEqual({ limitSec: 0, quick: true })
  })
})

describe('labels', () => {
  it('formats a clock', () => {
    expect(formatClock(65999)).toBe('1:05')
  })

  it('fits every name inside its slice', () => {
    for (const count of [1, 2, 3, 8, 16, 30]) {
      for (const name of ['Bo', 'Alexandria Montgomery', 'Bartholomew Featherstonehaugh-Cholmondeley']) {
        const { text, fontSize } = fitLabel(name, count)
        expect([...text].length * fontSize * 0.58).toBeLessThanOrEqual(LABEL_LENGTH + 0.1)
      }
    }
    expect(fitLabel('Alexandria Montgomery', 16).text).toBe('Alexandria Montgomery')
  })
})
