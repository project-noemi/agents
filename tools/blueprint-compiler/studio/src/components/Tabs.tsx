import type { KeyboardEvent, ReactNode } from 'react'

export type TabDef = { id: string; label: string; count?: number | string }

type TabsProps = { tabs: TabDef[]; value: string; onChange: (id: string) => void; label: string; idPrefix: string }

// An accessible tab strip: arrow keys move between tabs, Home and End jump.
export function Tabs({ tabs, value, onChange, label, idPrefix }: TabsProps) {
  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const last = tabs.length - 1
    const next =
      e.key === 'ArrowRight' ? (index === last ? 0 : index + 1)
      : e.key === 'ArrowLeft' ? (index === 0 ? last : index - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : undefined
    if (next === undefined) return
    e.preventDefault()
    onChange(tabs[next].id)
    document.getElementById(`${idPrefix}-tab-${tabs[next].id}`)?.focus()
  }

  return (
    <div role="tablist" aria-label={label} className="tabs">
      {tabs.map((t, i) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${t.id}`}
          aria-selected={value === t.id}
          aria-controls={`${idPrefix}-panel-${t.id}`}
          tabIndex={value === t.id ? 0 : -1}
          className="tab"
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => onKeyDown(e, i)}
        >
          {t.label}
          {t.count !== undefined ? <span className="tab-count">{t.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

type PanelProps = { id: string; value: string; idPrefix: string; children: ReactNode }

// Inactive panels stay in the page but hidden, so a running stream keeps its state.
export function TabPanel({ id, value, idPrefix, children }: PanelProps) {
  return (
    <div
      role="tabpanel"
      id={`${idPrefix}-panel-${id}`}
      aria-labelledby={`${idPrefix}-tab-${id}`}
      hidden={value !== id}
      className="tabpanel"
    >
      {children}
    </div>
  )
}
