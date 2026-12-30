// Rarity tiers and categories — the single source of truth for how often a celebration
// appears, what it scores, and how big it's allowed to feel.
//
// The point of tiers is that rarity is *legible*: a Common is a single quick beat and a
// Legendary takes over the screen, so you can tell what you got before any badge tells
// you. `duration` is that budget — the target length an effect of this tier should run —
// and it does double duty as the interval for the effects test page's back-to-back
// playback, since run() reports nothing about how long it takes.
//
// `weight` is a relative draw chance, not a percentage; see pickWeightedCelebration in
// scoring.js. At the target spread (30 Common / 30 Uncommon / 20 Rare / 10 Epic /
// 10 Legendary) these values work out to draw shares of roughly 51 / 31 / 12 / 4 / 2 %,
// so a Legendary turns up about every 50 spins — once a week for a team of eight.
//
// `points` stays compressed at 12:1 deliberately. Everyone gets roughly the same number
// of spins per sprint, so a wide spread would mean the first person to pull a Legendary
// had won and nobody else had reason to care by day three. At 12:1, three lucky Rares
// still beat one Legendary.

export const TIERS = {
  common: { points: 1, weight: 10, duration: 1200, label: 'Common' },
  uncommon: { points: 2, weight: 6, duration: 1800, label: 'Uncommon' },
  rare: { points: 4, weight: 3.5, duration: 2500, label: 'Rare' },
  epic: { points: 7, weight: 1.8, duration: 3500, label: 'Epic' },
  legendary: { points: 12, weight: 1.5, duration: 5000, label: 'Legendary' },
}

// Rarest first — the order the board and the test page filter present tiers in.
export const TIER_IDS = ['legendary', 'epic', 'rare', 'uncommon', 'common']

// Every category holds exactly this spread, which is what makes the board a 10x10 grid
// and keeps every column equally hard to clear.
export const TIER_SLOTS = { common: 3, uncommon: 3, rare: 2, epic: 1, legendary: 1 }

export const CATEGORY_SIZE = Object.values(TIER_SLOTS).reduce((sum, n) => sum + n, 0)

// Finishing a category is a team effort, so the bonus is shared: everyone gets this much
// for each celebration they found in it, and whoever lands the last one gets a little
// extra. It used to be 25 points to the last person alone, which usually decided the sprint.
export const CATEGORY_SHARE = 2
export const CATEGORY_CLEAR_BONUS = 5

// For finishing your update inside the time limit. The one thing on the board that isn't
// luck, so it is worth more than a typical spin.
export const ON_TIME_BONUS = 5

// Awarded for landing a celebration nobody has hit yet this sprint. Small on purpose:
// spread across all 100 it's worth more than any single clear bonus, which is what makes
// showing up every day matter more than one lucky spin.
export const FIRST_DISCOVERY_BONUS = 1

export const CATEGORIES = [
  { id: 'party', label: 'Party & Pyro' },
  { id: 'lights', label: 'Lights & Chaos' },
  { id: 'coding', label: 'Coding & Dev' },
  { id: 'retro', label: 'Retro Arcade' },
  { id: 'gaming', label: 'Modern Gaming' },
  { id: 'memes', label: 'Internet Memes' },
  { id: 'screen', label: 'Movie & TV' },
  { id: 'music', label: 'Music & Hype' },
  { id: 'sports', label: 'Sports & Victory' },
  { id: 'cosmic', label: 'Cosmic & Absurd' },
]

export const CATEGORY_IDS = CATEGORIES.map((category) => category.id)

export function tierOf(celebration) {
  return TIERS[celebration?.tier] ?? null
}

// How long a celebration actually holds the screen. The winner card waits for this before
// appearing, so it has to reflect reality rather than intent: `duration` is declared on the
// ~30 celebrations whose cascades outlast their tier's budget (We Have Liftoff runs 7.6s
// against a 5s nominal), and everything else falls back to the tier figure.
export function celebrationDuration(celebration) {
  return celebration?.duration ?? TIERS[celebration?.tier]?.duration ?? 2000
}

export function categoryLabel(id) {
  return CATEGORIES.find((category) => category.id === id)?.label ?? id
}
