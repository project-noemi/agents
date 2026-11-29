import { useState } from 'react'
import type { SavedBlueprintSummary } from '../api'
import { timeAgo } from '../format'
import { Icon } from './Icon'

type Props = {
  items: SavedBlueprintSummary[]
  selectedId?: string
  onOpen: (id: string) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  onNew: () => void
  disabled?: boolean
}

// The library of saved blueprints: pick one to open it, or start a new one.
export function BlueprintList({ items, selectedId, onOpen, onRename, onDelete, onNew, disabled }: Props) {
  // The row being renamed, with the text typed so far.
  const [editing, setEditing] = useState<{ id: string; name: string }>()

  const commit = () => {
    const name = editing?.name.trim()
    if (editing && name) onRename(editing.id, name)
    setEditing(undefined)
  }

  return (
    <div className="pane">
      <div className="pane-head">
        <h2 className="text-section">Blueprints</h2>
        <button type="button" className="btn btn-sm btn-outlined" disabled={disabled} onClick={onNew}>
          <Icon name="plus" />
          New
        </button>
      </div>

      {items.length === 0 ? (
        <p className="empty">No saved blueprints yet. Write one and press Save.</p>
      ) : (
        <ul className="lib-list">
          {items.map((b) => {
            const draft = editing?.id === b.id ? editing : undefined
            return (
              <li key={b.id} className="lib-item" aria-current={b.id === selectedId ? 'true' : undefined}>
                {draft ? (
                  <>
                    <input
                      aria-label="New name"
                      className="field lib-rename"
                      maxLength={100}
                      autoFocus
                      value={draft.name}
                      onChange={(e) => setEditing({ id: b.id, name: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commit()
                        if (e.key === 'Escape') setEditing(undefined)
                      }}
                    />
                    <span className="lib-actions" data-open>
                      <button type="button" className="btn btn-sm" onClick={commit}>
                        <Icon name="check" />
                        Save name
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => setEditing(undefined)}>
                        <Icon name="close" />
                        Cancel
                      </button>
                    </span>
                  </>
                ) : (
                  <>
                    <button type="button" className="lib-open" disabled={disabled} onClick={() => onOpen(b.id)}>
                      <span className="lib-name">{b.name}</span>
                      <span className="lib-meta text-caption text-medium-emphasis">Saved {timeAgo(b.updatedAt)}</span>
                    </button>
                    <span className="lib-actions">
                      <button
                        type="button"
                        className="btn btn-icon"
                        aria-label={`Rename ${b.name}`}
                        title="Rename"
                        onClick={() => setEditing({ id: b.id, name: b.name })}
                      >
                        <Icon name="edit" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-icon"
                        aria-label={`Delete ${b.name}`}
                        title="Delete"
                        onClick={() => {
                          if (window.confirm(`Delete "${b.name}"?`)) onDelete(b.id)
                        }}
                      >
                        <Icon name="delete" />
                      </button>
                    </span>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
