import { describe, expect, it } from 'vitest'
import { landedIndex, segmentAngleFor, spinTarget } from '../src/wheelMath'

describe('spinTarget', () => {
  // The invariant that matters: the wheel must physically stop on the name it picked.
  it('lands on the chosen winner for every index, from any starting rotation', () => {
    for (const count of [1, 2, 3, 5, 8, 13]) {
      for (let winnerIndex = 0; winnerIndex < count; winnerIndex++) {
        for (const rotation of [0, 37, 180, 359, 1234, -450]) {
          const target = spinTarget({ rotation, winnerIndex, count, extraSpins: 5 })
          expect(landedIndex(target, count)).toBe(winnerIndex)
        }
      }
    }
  })

  it('always rotates forward so the wheel never visibly jerks backwards', () => {
    for (const rotation of [0, 100, 359, 720]) {
      for (let winnerIndex = 0; winnerIndex < 6; winnerIndex++) {
        const target = spinTarget({ rotation, winnerIndex, count: 6, extraSpins: 5 })
        expect(target).toBeGreaterThan(rotation)
      }
    }
  })

  it('turns at least the requested number of full revolutions', () => {
    const target = spinTarget({ rotation: 0, winnerIndex: 2, count: 4, extraSpins: 5 })
    expect(target).toBeGreaterThanOrEqual(5 * 360)
  })
})

describe('segmentAngleFor', () => {
  it('splits the circle evenly', () => {
    expect(segmentAngleFor(4)).toBe(90)
    expect(segmentAngleFor(8)).toBe(45)
  })

  it('treats an empty wheel as one full segment rather than dividing by zero', () => {
    expect(segmentAngleFor(0)).toBe(360)
  })
})
