// Roster identity and derivation logic, kept free of React so it can be tested directly.
//
// Names used to be plain strings, with `picked` holding the names that had already
// gone. That made the name itself the identity key, which broke three ways: two
// people called "Dan" were eliminated by a single spin, renaming someone orphaned
// their picked entry, and deleting someone left a phantom in the count ("2 / 1 have
// gone"). Each entry now carries a stable id and `picked` holds ids.

export function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

// Upgrades a legacy string[] roster to {id, name}[]; passes through the new shape.
export function migrateNames(stored) {
  if (!Array.isArray(stored)) return []
  return stored
    .map((entry) => {
      if (typeof entry === 'string') return { id: makeId(), name: entry }
      if (entry && typeof entry.name === 'string') return { id: entry.id ?? makeId(), name: entry.name }
      return null
    })
    .filter(Boolean)
}

// Legacy `picked` held names; the new shape holds ids. Both are strings, so map any
// entry matching a known name onto that name's id and keep anything already an id.
export function migratePickedIds(stored, names) {
  if (!Array.isArray(stored)) return []
  const idByName = new Map(names.map((entry) => [entry.name, entry.id]))
  return stored.map((entry) => idByName.get(entry) ?? entry)
}

// Picked ids whose name still exists. Derived on every render rather than trusted
// from storage, so deleting a name can never desync the round counter.
export function activePickedIds(names, pickedIds) {
  const ids = new Set(names.map((entry) => entry.id))
  return pickedIds.filter((id) => ids.has(id))
}

export function remainingNames(names, pickedIds) {
  const picked = new Set(activePickedIds(names, pickedIds))
  return names.filter((entry) => !picked.has(entry.id))
}

// Accepts a pasted roster as well as a single name: splits on newlines and commas so
// a team list can go in at once instead of one name at a time.
export function parseNameInput(raw) {
  const seen = new Set()
  return String(raw)
    .split(/[\n,]/)
    .map((part) => part.trim())
    .filter((part) => {
      if (!part) return false
      const key = part.toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

// Adds every name in `raw` that isn't already on the roster (case-insensitive).
// Returns the new roster plus what was skipped, so the UI can say why.
export function addNames(names, raw) {
  const existing = new Set(names.map((entry) => entry.name.toLowerCase()))
  const added = []
  const duplicates = []

  parseNameInput(raw).forEach((name) => {
    if (existing.has(name.toLowerCase())) {
      duplicates.push(name)
      return
    }
    existing.add(name.toLowerCase())
    added.push({ id: makeId(), name })
  })

  return { names: added.length ? [...names, ...added] : names, added, duplicates }
}

// Renames one entry, keeping its id so its picked state survives the edit.
// A blank or duplicate name is rejected — the caller keeps the old value.
export function renameEntry(names, id, rawName) {
  const name = rawName.trim()
  if (!name) return { names, ok: false }

  const clash = names.some((entry) => entry.id !== id && entry.name.toLowerCase() === name.toLowerCase())
  if (clash) return { names, ok: false }

  return { names: names.map((entry) => (entry.id === id ? { ...entry, name } : entry)), ok: true }
}

export function removeEntry(names, id) {
  return names.filter((entry) => entry.id !== id)
}
