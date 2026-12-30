import { describe, expect, it } from 'vitest'
import {
  activePickedIds,
  addNames,
  migrateNames,
  migratePickedIds,
  parseNameInput,
  remainingNames,
  removeEntry,
  renameEntry,
} from '../src/roster'

const roster = (...names) => names.map((name, i) => ({ id: `id${i}`, name }))

describe('migrateNames', () => {
  it('upgrades the legacy string roster to id-carrying entries', () => {
    const migrated = migrateNames(['Dan', 'Amy'])
    expect(migrated.map((e) => e.name)).toEqual(['Dan', 'Amy'])
    expect(new Set(migrated.map((e) => e.id)).size).toBe(2)
  })

  it('gives duplicate legacy names distinct ids', () => {
    const migrated = migrateNames(['Dan', 'Dan'])
    expect(migrated[0].id).not.toBe(migrated[1].id)
  })

  it('passes through the current shape and survives junk', () => {
    const current = roster('Dan')
    expect(migrateNames(current)).toEqual(current)
    expect(migrateNames(null)).toEqual([])
    expect(migrateNames(['ok', null, 42])).toHaveLength(1)
  })
})

describe('migratePickedIds', () => {
  it('maps legacy picked names onto the matching ids', () => {
    const names = roster('Dan', 'Amy')
    expect(migratePickedIds(['Dan'], names)).toEqual(['id0'])
  })

  it('leaves entries that are already ids alone', () => {
    const names = roster('Dan', 'Amy')
    expect(migratePickedIds(['id1'], names)).toEqual(['id1'])
  })
})

describe('remainingNames', () => {
  // The original bug: `picked` held names, so one spin eliminated every namesake.
  it('only removes the specific person picked, not their namesakes', () => {
    const names = roster('Dan', 'Dan', 'Amy')
    const remaining = remainingNames(names, ['id0'])
    expect(remaining.map((e) => e.id)).toEqual(['id1', 'id2'])
  })

  it('keeps someone in the round after they are renamed', () => {
    const names = roster('Dan', 'Amy')
    const { names: renamed } = renameEntry(names, 'id0', 'Daniel')
    // id0 was picked; renaming must not resurrect them.
    expect(remainingNames(renamed, ['id0']).map((e) => e.name)).toEqual(['Amy'])
  })
})

describe('activePickedIds', () => {
  // The original bug: deleting a picked name left a phantom, rendering "2 / 1 have gone".
  it('drops picked ids whose entry has been deleted', () => {
    const names = roster('Dan', 'Amy')
    const trimmed = removeEntry(names, 'id1')
    expect(activePickedIds(trimmed, ['id0', 'id1'])).toEqual(['id0'])
  })

  it('never reports more picked than there are names', () => {
    const names = roster('Dan')
    expect(activePickedIds(names, ['id0', 'id1', 'id2']).length).toBeLessThanOrEqual(names.length)
  })
})

describe('parseNameInput', () => {
  it('splits a pasted roster on newlines and commas', () => {
    expect(parseNameInput('Dan, Amy\nJo')).toEqual(['Dan', 'Amy', 'Jo'])
  })

  it('trims, drops blanks, and dedupes within one paste', () => {
    expect(parseNameInput(' Dan ,, \n dan \n Amy ')).toEqual(['Dan', 'Amy'])
  })
})

describe('addNames', () => {
  it('rejects a name already on the roster, case-insensitively', () => {
    const names = roster('Dan')
    const result = addNames(names, 'dan')
    expect(result.names).toBe(names)
    expect(result.duplicates).toEqual(['dan'])
  })

  it('adds the new names from a paste and reports the duplicates', () => {
    const result = addNames(roster('Dan'), 'Dan, Amy, Jo')
    expect(result.added.map((e) => e.name)).toEqual(['Amy', 'Jo'])
    expect(result.duplicates).toEqual(['Dan'])
  })

  it('assigns every added entry a distinct id', () => {
    const { names } = addNames([], 'Dan, Amy, Jo')
    expect(new Set(names.map((e) => e.id)).size).toBe(3)
  })
})

describe('renameEntry', () => {
  it('keeps the id so picked state survives an edit', () => {
    const { names, ok } = renameEntry(roster('Dan'), 'id0', 'Daniel')
    expect(ok).toBe(true)
    expect(names[0]).toEqual({ id: 'id0', name: 'Daniel' })
  })

  it('refuses a blank name or a clash with someone else', () => {
    const names = roster('Dan', 'Amy')
    expect(renameEntry(names, 'id0', '   ').ok).toBe(false)
    expect(renameEntry(names, 'id0', 'amy').ok).toBe(false)
  })

  it('allows renaming an entry to a different case of its own name', () => {
    expect(renameEntry(roster('dan'), 'id0', 'Dan').ok).toBe(true)
  })
})
