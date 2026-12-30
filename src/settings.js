export const LIMIT_CHOICES = [30, 45, 60, 90, 120, 180, 300, 0] // seconds; 0 is no limit

export const DEFAULT_SETTINGS = { limitSec: 60, quick: false }

export function migrateSettings(stored) {
  return {
    limitSec: LIMIT_CHOICES.includes(stored?.limitSec) ? stored.limitSec : DEFAULT_SETTINGS.limitSec,
    quick: stored?.quick === true,
  }
}
