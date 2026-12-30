import { useEffect, useState } from 'react'

// `migrate` runs once on whatever was in storage, before it becomes state. It exists
// so a change to the stored shape doesn't strand users on old data — see migrateNames
// in App.jsx, which upgrades the original plain-string roster to {id, name} entries.
export function useLocalStorage(key, initialValue, migrate) {
  const [value, setValue] = useState(() => {
    try {
      const stored = window.localStorage.getItem(key)
      if (stored === null) return initialValue
      const parsed = JSON.parse(stored)
      return migrate ? migrate(parsed) : parsed
    } catch {
      return initialValue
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
