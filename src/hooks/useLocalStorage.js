import { useEffect, useState } from 'react'

// `migrate` runs once on whatever was in storage, before it becomes state. It exists
// so a change to the stored shape doesn't strand users on old data — see migrateNames
// in App.jsx, which upgrades the original plain-string roster to {id, name} entries.
// `initialValue` can be a function, as with useState, when working it out isn't free.
export function useLocalStorage(key, initialValue, migrate) {
  const initial = () => (typeof initialValue === 'function' ? initialValue() : initialValue)
  const [value, setValue] = useState(() => {
    try {
      const stored = window.localStorage.getItem(key)
      if (stored === null) return initial()
      const parsed = JSON.parse(stored)
      return migrate ? migrate(parsed) : parsed
    } catch {
      return initial()
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // storage unavailable (e.g. private browsing quota) — ignore, state still works in-memory
    }
  }, [key, value])

  return [value, setValue]
}
