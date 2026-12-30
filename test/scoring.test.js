import { describe, expect, it } from 'vitest'
import {
  awardSpin,
  categoryProgress,
  emptySprint,
  finishTurn,
  leaderboard,
  leaders,
  migrateSprint,
  pickWeightedCelebration,
  sprintAwards,
  startNewSprint,
} from '../src/scoring'
import { CATEGORY_CLEAR_BONUS, CATEGORY_SHARE, CATEGORY_SIZE, ON_TIME_BONUS, TIER_SLOTS } from '../src/tiers'

// scoring.js deliberately never imports the registry, so tests describe their own tiny
// celebration lists instead of leaning on the real 50.
const celebration = (id, tier, category = 'party') => ({ id, tier, category })

// A category with exactly the real tier spread, so completion logic is exercised against
// the same shape the registry has to satisfy.
const fullCategory = (categoryId) =>
  Object.entries(TIER_SLOTS).flatMap(([tier, count]) =>
    Array.from({ length: count }, (_, i) => celebration(`${categoryId}-${tier}-${i}`, tier, categoryId)),
  )

const roster = (...names) => names.map((name, i) => ({ id: `id${i}`, name }))

describe('pickWeightedCelebration', () => {
  it('never returns the excluded celebration', () => {
    const list = [celebration('a', 'common'), celebration('b', 'common')]
    for (const roll of [0, 0.25, 0.5, 0.75, 0.999]) {
      expect(pickWeightedCelebration(list, { excludeId: 'a', random: () => roll }).id).toBe('b')
    }
  })

  it('returns null when there is nothing left to pick', () => {
    expect(pickWeightedCelebration([], {})).toBe(null)
    expect(pickWeightedCelebration([celebration('a', 'common')], { excludeId: 'a' })).toBe(null)
  })

  it('favours commons over legendaries at equal discovery state', () => {
    const list = [celebration('common', 'common'), celebration('legendary', 'legendary')]
    const counts = { common: 1, legendary: 1 }

    // Weights are 10 and 1.5 before the seen-once damping, which applies equally here, so
    // the legendary occupies only the last ~13% of the range.
    expect(pickWeightedCelebration(list, { counts, random: () => 0.5 }).id).toBe('common')
    expect(pickWeightedCelebration(list, { counts, random: () => 0.95 }).id).toBe('legendary')
  })

  it('biases toward celebrations nobody has landed yet', () => {
    const list = [celebration('seen', 'common'), celebration('unseen', 'common')]

    // Both seen once: equal weights, so a roll of 0.3 lands in the first bucket.
    expect(pickWeightedCelebration(list, { counts: { seen: 1, unseen: 1 }, random: () => 0.3 }).id).toBe('seen')

    // Only 'seen' landed: weights become 0.6 vs 6, and the same roll now finds 'unseen'.
    expect(pickWeightedCelebration(list, { counts: { seen: 1 }, random: () => 0.3 }).id).toBe('unseen')
  })

  it('damps a celebration further every time it is seen again', () => {
    const list = [celebration('often', 'common'), celebration('once', 'common')]

    // Seen once vs seen once — even split, so the low roll takes the first entry.
    expect(pickWeightedCelebration(list, { counts: { often: 1, once: 1 }, random: () => 0.4 }).id).toBe('often')

    // Seen four times, 'often' is damped to the floor and the same roll skips past it.
    // This is what stops the same handful of Commons dominating a sprint.
    expect(pickWeightedCelebration(list, { counts: { often: 4, once: 1 }, random: () => 0.4 }).id).toBe('once')
  })

  it('raises legendary odds as its dry streak grows', () => {
    const list = [celebration('common', 'common'), celebration('legendary', 'legendary')]
    const counts = { common: 1, legendary: 1 }

    // Seen-once weights are 6 and 0.9, so the legendary owns only the last 13% — a roll of
    // 0.8 misses it on a fresh streak.
    expect(pickWeightedCelebration(list, { counts, random: () => 0.8 }).id).toBe('common')

    // After 18 dry spins pity has quadrupled its weight to 3.6, and the same roll hits it.
    expect(pickWeightedCelebration(list, { counts, dry: { legendary: 18 }, random: () => 0.8 }).id).toBe('legendary')
  })

  it('treats an unknown tier as weight 1 rather than dropping it', () => {
    const list = [celebration('mystery', 'not-a-tier')]
    expect(pickWeightedCelebration(list, { random: () => 0.5 }).id).toBe('mystery')
  })
})

describe('migrateSprint', () => {
  it('returns a fully shaped sprint for anything unusable', () => {
    for (const stored of [null, undefined, 42, 'nope', []]) {
      expect(migrateSprint(stored)).toEqual(emptySprint())
    }
  })

  it('replaces fields of the wrong type instead of trusting them', () => {
    const migrated = migrateSprint({ scores: 'nope', found: null, finishes: 7, hallOfFame: {}, startedAt: 5 })
    expect(migrated).toEqual(emptySprint())
  })

  it('coerces a non-array finishes entry to an empty list', () => {
    expect(migrateSprint({ finishes: { id0: 'party' } }).finishes).toEqual({ id0: [] })
  })

  it('seeds view counts from found when upgrading a v1 sprint', () => {
    // v1 had no `counts`. Treating those as unseen would hand every already-landed
    // celebration the full unseen boost mid-sprint, making repeats spike right after the
    // upgrade — the opposite of the point.
    const migrated = migrateSprint({ version: 1, found: { doge: 'id0', stonks: 'id1' } })

    expect(migrated.counts).toEqual({ doge: 1, stonks: 1 })
    expect(migrated.dry).toEqual({ epic: 0, legendary: 0 })
  })

  it('keeps explicit counts over the found-derived fallback', () => {
    const migrated = migrateSprint({ found: { doge: 'id0' }, counts: { doge: 5 } })
    expect(migrated.counts).toEqual({ doge: 5 })
  })

  it('replaces a non-numeric dry streak', () => {
    expect(migrateSprint({ dry: { epic: 'nope', legendary: 4 } }).dry).toEqual({ epic: 0, legendary: 4 })
  })

  it('keeps usable stored values', () => {
    const stored = { startedAt: '2026-09-01', scores: { id0: 4 }, found: { a: 'id0' }, finishes: { id0: ['party'] } }
    expect(migrateSprint(stored)).toMatchObject(stored)
  })
})

describe('categoryProgress', () => {
  it('counts only the members of each category', () => {
    const list = [...fullCategory('party'), ...fullCategory('lights')]
    const progress = categoryProgress({ 'party-common-0': 'id0' }, list)

    expect(progress.find((c) => c.id === 'party')).toMatchObject({ found: 1, total: CATEGORY_SIZE })
    expect(progress.find((c) => c.id === 'lights')).toMatchObject({ found: 0, total: CATEGORY_SIZE })
  })

  it('flags a category sitting one short, which is what the board glows on', () => {
    const list = fullCategory('party')
    const found = Object.fromEntries(list.slice(0, CATEGORY_SIZE - 1).map((c) => [c.id, 'id0']))
    const party = categoryProgress(found, list).find((c) => c.id === 'party')

    expect(party.oneAway).toBe(true)
    expect(party.complete).toBe(false)
  })

  it('reports every category even when none of its members exist yet', () => {
    const progress = categoryProgress({}, fullCategory('party'))
    expect(progress).toHaveLength(10)
    expect(progress.find((c) => c.id === 'sports')).toMatchObject({ found: 0, total: 0, complete: false })
  })
})

describe('awardSpin', () => {
  const list = fullCategory('party')
  const base = (overrides) => ({ sprint: emptySprint(), personId: 'id0', celebrations: list, ...overrides })

  it('awards tier points plus a discovery bonus the first time a celebration lands', () => {
    const { sprint, breakdown } = awardSpin(base({ celebration: celebration('party-rare-0', 'rare') }))

    expect(breakdown).toMatchObject({ base: 4, firstDiscovery: 1, total: 5 })
    expect(sprint.scores.id0).toBe(5)
    expect(sprint.found['party-rare-0']).toBe('id0')
  })

  it('awards only tier points when the celebration was already collected', () => {
    const seen = { ...emptySprint(), found: { 'party-rare-0': 'id1' } }
    const { sprint, breakdown } = awardSpin(base({ sprint: seen, celebration: celebration('party-rare-0', 'rare') }))

    expect(breakdown).toMatchObject({ base: 4, firstDiscovery: 0, total: 4 })
    expect(sprint.scores.id0).toBe(4)
    // The original finder keeps the credit.
    expect(sprint.found['party-rare-0']).toBe('id1')
  })

  it('pays the clear bonus to whoever places the final piece', () => {
    const list10 = fullCategory('party')
    const last = list10[list10.length - 1]
    const found = Object.fromEntries(list10.slice(0, -1).map((c) => [c.id, 'id1']))

    const { sprint, breakdown } = awardSpin(base({ sprint: { ...emptySprint(), found }, celebration: last }))

    expect(breakdown.categoryCleared).toBe('party')
    expect(breakdown.clearBonus).toBe(CATEGORY_CLEAR_BONUS)
    expect(sprint.scores.id0).toBe(breakdown.total)
    expect(sprint.finishes.id0).toEqual(['party'])
  })

  it('does not re-pay a clear bonus once the category is already complete', () => {
    const complete = Object.fromEntries(list.map((c) => [c.id, 'id1']))
    const { breakdown } = awardSpin(base({ sprint: { ...emptySprint(), found: complete }, celebration: list[0] }))

    expect(breakdown.categoryCleared).toBe(null)
    expect(breakdown.clearBonus).toBe(0)
  })

  it('shares a finished category with everyone who found part of it', () => {
    const found = Object.fromEntries(list.slice(0, -1).map((c, i) => [c.id, i < 6 ? 'id1' : 'id0']))
    const { sprint, breakdown } = awardSpin(base({ sprint: { ...emptySprint(), found }, celebration: list.at(-1) }))

    // id0 found three earlier plus this one; id1 found six and wasn't even spinning.
    expect(breakdown.shareBonus).toBe(4 * CATEGORY_SHARE)
    expect(sprint.scores.id1).toBe(6 * CATEGORY_SHARE)
    expect(sprint.scores.id0).toBe(breakdown.total)
  })

  it('does not mutate the sprint it was given', () => {
    const sprint = emptySprint()
    awardSpin(base({ sprint, celebration: celebration('party-common-0', 'common') }))

    expect(sprint.scores).toEqual({})
    expect(sprint.found).toEqual({})
    expect(sprint.counts).toEqual({})
    expect(sprint.dry).toEqual({ epic: 0, legendary: 0 })
  })

  it('counts every view, not just the first', () => {
    let sprint = emptySprint()
    const target = celebration('party-common-0', 'common')

    for (let i = 0; i < 3; i++) {
      sprint = awardSpin({ sprint, personId: 'id0', celebration: target, celebrations: list }).sprint
    }

    expect(sprint.counts['party-common-0']).toBe(3)
    // Still only one discovery, so the discovery bonus was paid once: 1+1 then 1 then 1.
    expect(sprint.scores.id0).toBe(4)
  })

  it('lengthens both dry streaks on a low-tier spin', () => {
    const { sprint } = awardSpin(base({ celebration: celebration('party-common-0', 'common') }))
    expect(sprint.dry).toEqual({ epic: 1, legendary: 1 })
  })

  it('an epic clears its own streak but lengthens the legendary one', () => {
    const start = { ...emptySprint(), dry: { epic: 7, legendary: 7 } }
    const { sprint } = awardSpin(base({ sprint: start, celebration: celebration('party-epic-0', 'epic') }))

    expect(sprint.dry).toEqual({ epic: 0, legendary: 8 })
  })

  it('a legendary clears both streaks', () => {
    const start = { ...emptySprint(), dry: { epic: 9, legendary: 30 } }
    const { sprint } = awardSpin(base({ sprint: start, celebration: celebration('party-legendary-0', 'legendary') }))

    expect(sprint.dry).toEqual({ epic: 0, legendary: 0 })
  })
})

describe('leaderboard', () => {
  it('ranks by points, breaking ties on name so the order is stable', () => {
    const names = roster('Ada', 'Grace', 'Alan')
    const sprint = { ...emptySprint(), scores: { id0: 5, id1: 12, id2: 5 } }

    expect(leaderboard(names, sprint).map((e) => e.name)).toEqual(['Grace', 'Ada', 'Alan'])
  })

  it('includes people who have not scored yet', () => {
    expect(leaderboard(roster('Ada'), emptySprint())).toEqual([
      { id: 'id0', name: 'Ada', points: 0, finishes: 0 },
    ])
  })

  it('drops scores belonging to people no longer on the roster', () => {
    // Storage is never trusted to match the roster,
    // so a deleted person cannot leave a phantom on the board.
    const sprint = { ...emptySprint(), scores: { id0: 3, ghost: 99 } }
    const standings = leaderboard(roster('Ada'), sprint)

    expect(standings).toHaveLength(1)
    expect(standings[0].name).toBe('Ada')
  })
})

describe('finishTurn', () => {
  it('pays the bonus up to and including the limit, and not past it', () => {
    const at = (ms) => finishTurn({ sprint: emptySprint(), personId: 'id0', ms, limitSec: 60 })

    expect(at(60000).scores.id0).toBe(ON_TIME_BONUS)
    expect(at(60001).scores.id0).toBe(0)
    expect(at(60001).stats.id0).toEqual({ turns: 1, onTime: 0, ms: 60001 })
  })

  it('pays nothing when there is no limit, and adds turns up', () => {
    let sprint = finishTurn({ sprint: emptySprint(), personId: 'id0', ms: 1000, limitSec: 0 })
    sprint = finishTurn({ sprint, personId: 'id0', ms: 3000, limitSec: 0 })

    expect(sprint.scores.id0).toBe(0)
    expect(sprint.stats.id0).toEqual({ turns: 2, onTime: 0, ms: 4000 })
  })
})

describe('sprint recap', () => {
  const names = roster('Ada', 'Grace', 'Alan')

  it('shares first place on a tie and names nobody when nobody scored', () => {
    expect(leaders(leaderboard(names, { ...emptySprint(), scores: { id0: 5, id1: 5, id2: 1 } }))).toEqual(['Ada', 'Grace'])
    expect(leaders(leaderboard(names, emptySprint()))).toEqual([])
  })

  it('gives awards only to people who took part', () => {
    const sprint = {
      ...emptySprint(),
      found: { a: 'id0', b: 'id0', c: 'id1' },
      stats: { id0: { turns: 2, onTime: 1, ms: 100000 }, id1: { turns: 1, onTime: 1, ms: 20000 } },
    }
    const awards = Object.fromEntries(sprintAwards(names, sprint).map((a) => [a.id, a.names]))

    expect(awards).toEqual({ finds: ['Ada'], onTime: ['Ada', 'Grace'], quickest: ['Grace'], longest: ['Ada'] })
    expect(sprintAwards(names, emptySprint())).toEqual([])
  })
})

describe('startNewSprint', () => {
  const names = roster('Ada', 'Grace')

  it('archives the finished sprint and hands back a clean board', () => {
    const sprint = {
      ...emptySprint(),
      startedAt: '2026-09-01',
      scores: { id0: 4, id1: 9 },
      found: { a: 'id0' },
      finishes: { id1: ['party'] },
    }

    const next = startNewSprint(sprint, names, '2026-09-15')

    expect(next.scores).toEqual({})
    expect(next.found).toEqual({})
    expect(next.finishes).toEqual({})
    expect(next.startedAt).toBe('2026-09-15')
    expect(next.hallOfFame).toHaveLength(1)
    expect(next.hallOfFame[0]).toMatchObject({ winner: 'Grace', startedAt: '2026-09-01', endedAt: '2026-09-15', collected: 1 })
  })

  it('does not archive a sprint nobody scored in', () => {
    // Otherwise double-clicking New Sprint litters the hall of fame with empty entries.
    const next = startNewSprint(emptySprint(), names, '2026-09-15')
    expect(next.hallOfFame).toEqual([])
  })

  it('keeps earlier hall of fame entries', () => {
    const sprint = { ...emptySprint(), scores: { id0: 1 }, hallOfFame: [{ winner: 'Alan' }] }
    expect(startNewSprint(sprint, names, '2026-09-15').hallOfFame).toHaveLength(2)
  })
})
