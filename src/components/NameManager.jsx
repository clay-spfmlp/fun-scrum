import { useState } from 'react'
import { addNames, removeEntry, renameEntry } from '../roster'

export function NameManager({ names, onChange }) {
  const [expanded, setExpanded] = useState(() => names.length === 0)
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingValue, setEditingValue] = useState('')
  const [notice, setNotice] = useState('')

  function submitDraft() {
    if (!draft.trim()) return
    const { names: next, added, duplicates } = addNames(names, draft)

    if (added.length) onChange(next)
    setDraft('')

    // Bulk paste means partial success is normal — say what was skipped and why.
    if (duplicates.length) {
      setNotice(`Already on the list: ${duplicates.join(', ')}`)
    } else if (added.length > 1) {
      setNotice(`Added ${added.length} names`)
    } else {
      setNotice('')
    }
  }

  function startEditing(entry) {
    setEditingId(entry.id)
    setEditingValue(entry.name)
    setNotice('')
  }

  function commitEdit() {
    const { names: next, ok } = renameEntry(names, editingId, editingValue)
    if (ok) onChange(next)
    else if (editingValue.trim()) setNotice(`"${editingValue.trim()}" is already on the list`)
    setEditingId(null)
  }

  function handleRemove(entry) {
    onChange(removeEntry(names, entry.id))
    setNotice('')
  }

  return (
    <div className="name-manager">
      <button className="name-manager-toggle" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded}>
        {expanded ? 'Hide team list ▲' : `Manage team (${names.length}) ▼`}
      </button>

      {expanded && (
        <div className="name-manager-body">
          <div className="name-add-row">
            <input
              type="text"
              value={draft}
              placeholder="Add a name, or paste a list…"
              aria-label="Add a name, or paste a comma or newline separated list"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submitDraft()}
            />
            <button onClick={submitDraft}>Add</button>
          </div>

          {notice && (
            <p className="name-notice" role="status">
              {notice}
            </p>
          )}

          <ul className="name-list">
            {names.map((entry) => (
              <li key={entry.id}>
                {editingId === entry.id ? (
                  <input
                    type="text"
                    autoFocus
                    aria-label={`Rename ${entry.name}`}
                    value={editingValue}
                    onChange={(e) => setEditingValue(e.target.value)}
                    onBlur={commitEdit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit()
                      if (e.key === 'Escape') setEditingId(null)
                    }}
                  />
                ) : (
                  // A button rather than a click-only span, so editing is reachable by keyboard.
                  <button className="name-edit" onClick={() => startEditing(entry)}>
                    {entry.name}
                  </button>
                )}
                <button className="remove-name" onClick={() => handleRemove(entry)} aria-label={`Remove ${entry.name}`}>
                  ×
                </button>
              </li>
            ))}
            {names.length === 0 && <li className="name-list-empty">No names yet — add your team above.</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
