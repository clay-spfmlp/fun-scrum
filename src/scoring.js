// Sprint scoring and the weighted celebration draw, kept free of React — and, more
// importantly, free of the registry — so it can be tested directly. Importing
// registry.js would drag in canvas-confetti and a CSS file, which is the same reason
// registry.test.js analyses that file as text rather than importing it. So anything here
// that needs to know which celebrations exist takes them as an argument instead.
//
// Randomness is injected rather than mocked, matching how wheelMath.js takes `extraSpins`
// instead of calling Math.random itself. Same for timestamps: startNewSprint is handed
// the time rather than reading the clock.

import {
  CATEGORIES,
  CATEGORY_CLEAR_BONUS,
  CATEGORY_SHARE,
  CATEGORY_SIZE,
  FIRST_DISCOVERY_BONUS,
  ON_TIME_BONUS,
  TIERS,
} from './tiers'

// Un-collected celebrations are this many times likelier to come up. Without it the
// board stalls around 70% and the last few effects simply never appear — the standard
// way a collection system dies. With it, a category's missing Legendary becomes reachable
// precisely because everything around it is already found.
export const UNSEEN_BOOST = 6

// Landing the same thing repeatedly is what actually makes the set feel small: Commons are
// nearly half of all draws spread over thirty effects, so without this a celebration seen
// five times is weighted exactly like one seen once. Anything already seen starts at
// REPEAT_SEEN and decays from there, down to a floor — never zero, so nothing becomes
// unreachable and the pool can't empty. The resulting unseen:seen-once ratio is 10:1.
//
// These figures came out of simulating 4000 sprints: at this strength, celebrations seen
// twice or more drop from ~12 per sprint to ~7, the worst repeat offender goes from 2.6
// views to 2.1, and unique celebrations seen per sprint rises from 67 to 73 out of 100.
const REPEAT_SEEN = 0.6
const REPEAT_DECAY = 2
const REPEAT_FLOOR = 0.12

// Dry-streak insurance, the same idea gacha games use. Every spin that isn't Epic-or-better
// nudges Epic's odds up; every spin that isn't Legendary nudges Legendary's up. Smaller
// scale = faster ramp: at 6, six dry spins doubles the weight and twelve triples it.
//
// Also from simulation: this is what fixes short sessions. Without pity a 25-spin run had a
// 24% chance of showing no Legendary at all; at scale 6 that's 11%, and across a full
// 80-spin sprint it's zero. Raise the scale to make high tiers rarer again.
const PITY_SCALE = { epic: 6, legendary: 6 }

function repeatFactor(count) {
  if (!count) return UNSEEN_BOOST
  return Math.max(REPEAT_FLOOR, REPEAT_SEEN / (1 + (count - 1) * REPEAT_DECAY))
}

function pityFactor(tier, dry) {
  const scale = PITY_SCALE[tier]
  if (!scale) return 1
  return 1 + (dry?.[tier] ?? 0) / scale
}

export function emptyDry() {
  return { epic: 0, legendary: 0 }
}

// useLocalStorage skips its migrate function entirely when nothing is stored, so the
// default it's given has to be fully shaped rather than relying on normalisation.
export function emptySprint() {
  return {
    version: 2,
    startedAt: null,
    scores: {},
    found: {},
    counts: {},
    dry: emptyDry(),
    finishes: {},
    stats: {},
    hallOfFame: [],
  }
}

function plainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}

const finite = (value) => (Number.isFinite(value) ? value : 0)

// A parseable-but-wrong stored value reaches migrate untouched, so every field is
// re-checked here rather than trusted.
export function migrateSprint(stored) {
  if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return emptySprint()

  const finishes = plainObject(stored.finishes)
  const dry = plainObject(stored.dry)
  // v1 sprints have `found` but no `counts`. Seed each found celebration at one view rather
  // than zero, so an in-flight sprint doesn't suddenly treat everything as undiscovered.
  const found = plainObject(stored.found)
  const counts = stored.counts
    ? plainObject(stored.counts)
    : Object.fromEntries(Object.keys(found).map((id) => [id, 1]))

  return {
    version: 2,
    startedAt: typeof stored.startedAt === 'string' ? stored.startedAt : null,
    scores: plainObject(stored.scores),
    found,
    counts,
    dry: {
      epic: Number.isFinite(dry.epic) ? dry.epic : 0,
      legendary: Number.isFinite(dry.legendary) ? dry.legendary : 0,
    },
    finishes: Object.fromEntries(
      Object.entries(finishes).map(([id, list]) => [id, Array.isArray(list) ? list : []]),
    ),
    stats: Object.fromEntries(
      Object.entries(plainObject(stored.stats)).map(([id, s]) => [
        id,
        { turns: finite(s?.turns), onTime: finite(s?.onTime), ms: finite(s?.ms) },
      ]),
    ),
    hallOfFame: Array.isArray(stored.hallOfFame) ? stored.hallOfFame : [],
  }
}

// Picks the next celebration, weighted by tier, biased toward things nobody has landed yet,
// damped for anything already seen repeatedly, and escalated for the high tiers as their dry
// streak grows. `excludeId` keeps the immediately-previous celebration from repeating, which
// is the one behaviour carried over from the old uniform pickRandomCelebration.
export function pickWeightedCelebration(
  celebrations,
  { excludeId, counts = {}, dry, random = Math.random } = {},
) {
  const options = excludeId ? celebrations.filter((c) => c.id !== excludeId) : celebrations
  if (!options.length) return null

  const weights = options.map((celebration) => {
    const base = TIERS[celebration.tier]?.weight ?? 1
    return base * repeatFactor(counts[celebration.id] ?? 0) * pityFactor(celebration.tier, dry)
  })

  const total = weights.reduce((sum, weight) => sum + weight, 0)
  let roll = random() * total

  for (let i = 0; i < options.length; i++) {
    roll -= weights[i]
    if (roll < 0) return options[i]
  }

  // Only reachable if random() returns exactly 1 or float error eats the remainder.
  return options[options.length - 1]
}

// How much of each category has been collected. `oneAway` is what the board glows on —
// the cheapest tension in the whole design.
export function categoryProgress(found, celebrations) {
  const foundIds = new Set(Object.keys(found ?? {}))

  return CATEGORIES.map((category) => {
    const members = celebrations.filter((c) => c.category === category.id)
    const collected = members.filter((c) => foundIds.has(c.id)).length

    return {
      id: category.id,
      label: category.label,
      found: collected,
      total: members.length,
      complete: members.length === CATEGORY_SIZE && collected === CATEGORY_SIZE,
      oneAway: collected === CATEGORY_SIZE - 1,
    }
  })
}

function isCategoryComplete(categoryId, foundIds, celebrations) {
  const members = celebrations.filter((c) => c.category === categoryId)
  if (members.length !== CATEGORY_SIZE) return false
  return members.every((c) => foundIds.has(c.id))
}

// Every spin bumps the view count for what landed, and moves the dry streaks: a Legendary
// clears both, an Epic clears its own and lengthens Legendary's, anything else lengthens
// both. This is what makes a long unlucky run correct itself.
function advanceOdds(sprint, celebration) {
  const counts = { ...sprint.counts, [celebration.id]: (sprint.counts[celebration.id] ?? 0) + 1 }
  const dry = { ...sprint.dry }

  if (celebration.tier === 'legendary') {
    dry.epic = 0
    dry.legendary = 0
  } else if (celebration.tier === 'epic') {
    dry.epic = 0
    dry.legendary += 1
  } else {
    dry.epic += 1
    dry.legendary += 1
  }

  return { counts, dry }
}

// Scores one spin and returns both the next sprint state and an itemised breakdown, so
// the overlay can show the maths rather than a bare total.
//
// A category can only be completed by a *new* discovery, so everything past the base
// points is gated on that.
export function awardSpin({ sprint, personId, celebration, celebrations }) {
  const base = TIERS[celebration.tier]?.points ?? 0
  const isNewDiscovery = !sprint.found[celebration.id]
  const odds = advanceOdds(sprint, celebration)

  const breakdown = {
    tier: celebration.tier,
    base,
    firstDiscovery: 0,
    categoryCleared: null,
    clearBonus: 0,
    shareBonus: 0,
    total: base,
  }

  if (!isNewDiscovery) {
    return { sprint: { ...addPoints(sprint, personId, base), ...odds }, breakdown }
  }

  breakdown.firstDiscovery = FIRST_DISCOVERY_BONUS

  const found = { ...sprint.found, [celebration.id]: personId }
  const foundIds = new Set(Object.keys(found))
  const finishes = { ...sprint.finishes }
  let scored = sprint

  if (isCategoryComplete(celebration.category, foundIds, celebrations)) {
    breakdown.categoryCleared = celebration.category
    breakdown.clearBonus = CATEGORY_CLEAR_BONUS

    finishes[personId] = [...(finishes[personId] ?? []), celebration.category]

    // Everyone who found part of the category shares in finishing it. The spinner's own
    // share goes through the breakdown so the card adds up to what they were paid.
    celebrations
      .filter((c) => c.category === celebration.category)
      .forEach((c) => {
        const finder = found[c.id]
        if (finder === personId) breakdown.shareBonus += CATEGORY_SHARE
        else scored = addPoints(scored, finder, CATEGORY_SHARE)
      })
  }

  breakdown.total = base + breakdown.firstDiscovery + breakdown.clearBonus + breakdown.shareBonus

  return { sprint: { ...addPoints(scored, personId, breakdown.total), ...odds, found, finishes }, breakdown }
}

// Closes a turn: records how long it took and pays the on-time bonus. No limit, no bonus.
export function finishTurn({ sprint, personId, ms, limitSec }) {
  const onTime = limitSec > 0 && ms <= limitSec * 1000
  const before = sprint.stats[personId] ?? { turns: 0, onTime: 0, ms: 0 }
  const stats = {
    ...sprint.stats,
    [personId]: { turns: before.turns + 1, onTime: before.onTime + (onTime ? 1 : 0), ms: before.ms + ms },
  }

  return { ...addPoints(sprint, personId, onTime ? ON_TIME_BONUS : 0), stats }
}

function addPoints(sprint, personId, points) {
  return { ...sprint, scores: { ...sprint.scores, [personId]: (sprint.scores[personId] ?? 0) + points } }
}

// Derived against the live roster on every call rather than trusted from storage, so
// deleting someone can't leave a phantom on the board.
// Ties break on name so the order is stable rather than dependent on object key order.
export function leaderboard(names, sprint) {
  return names
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      points: sprint.scores[entry.id] ?? 0,
      finishes: (sprint.finishes[entry.id] ?? []).length,
    }))
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name))
}

// People tied for first share it, rather than the alphabet deciding.
export function leaders(standings) {
  const top = standings[0]?.points ?? 0
  return top > 0 ? standings.filter((entry) => entry.points === top).map((entry) => entry.name) : []
}

// The fun awards on the sprint recap. An award nobody qualifies for is left out.
export function sprintAwards(names, sprint) {
  const people = names.map((entry) => {
    const stats = sprint.stats[entry.id] ?? { turns: 0, onTime: 0, ms: 0 }
    return {
      name: entry.name,
      finds: Object.values(sprint.found).filter((id) => id === entry.id).length,
      onTime: stats.onTime,
      average: stats.turns ? stats.ms / stats.turns : null,
    }
  })
  const talkers = people.filter((p) => p.average !== null)

  const best = (id, label, list, key, detail, pick = Math.max) => {
    if (!list.length) return null
    const value = pick(...list.map((p) => p[key]))
    if (!value) return null
    return { id, label, names: list.filter((p) => p[key] === value).map((p) => p.name), detail: detail(value) }
  }
  const seconds = (ms) => `${Math.max(1, Math.round(ms / 1000))}s average`

  return [
    best('finds', 'Treasure hunter', people, 'finds', (n) => `${n} first ${n === 1 ? 'discovery' : 'discoveries'}`),
    best('onTime', 'Clock keeper', people, 'onTime', (n) => `${n} on-time update${n === 1 ? '' : 's'}`),
    // With one talker, quickest and longest would be the same person.
    talkers.length > 1 ? best('quickest', 'Speed talker', talkers, 'average', seconds, Math.min) : null,
    talkers.length > 1 ? best('longest', 'Storyteller', talkers, 'average', seconds) : null,
  ].filter(Boolean)
}

// Archives the finished sprint and returns a clean one. The board (`found`) resets with
// everything else: a sprint is the unit of competition, and at 100 celebrations a full
// board is a season-long chase that lives in hallOfFame instead.
export function startNewSprint(sprint, names, now) {
  const standings = leaderboard(names, sprint)
  const played = standings.some((entry) => entry.points > 0)

  const hallOfFame = played
    ? [
        ...sprint.hallOfFame,
        {
          startedAt: sprint.startedAt,
          endedAt: now,
          winner: leaders(standings).join(' & ') || null,
          awards: sprintAwards(names, sprint),
          standings: standings.map(({ name, points }) => ({ name, points })),
          collected: Object.keys(sprint.found).length,
        },
      ]
    : sprint.hallOfFame

  return { ...emptySprint(), startedAt: now, hallOfFame }
}
