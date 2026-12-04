import { useState } from 'react'
import type { ArenaRunRecord, SavedBlueprintSummary } from '../api'
import { formatCost, formatDuration, formatTokens, winnerOf } from '../arena'
import { timeAgo } from '../format'
import { Icon } from './Icon'
import { StatusChip } from './StatusChip'

type Props = {
  runs: ArenaRunRecord[]
  blueprints: SavedBlueprintSummary[]
  // Prompts typed in this browser session, by run id. The server never keeps them.
  prompts: Record<string, string>
}

const snippet = (text: string) => (text.length > 90 ? `${text.slice(0, 87)}...` : text)

// Every saved Arena run, newest first. A row opens to show each provider's numbers.
export function ArenaHistory({ runs, blueprints, prompts }: Props) {
  const [open, setOpen] = useState<string>()
  const [blueprint, setBlueprint] = useState('')
  const [failuresOnly, setFailuresOnly] = useState(false)
  const names = new Map(blueprints.map((b) => [b.id, b.name]))
  const label = (r: ArenaRunRecord) => (r.blueprintId && names.get(r.blueprintId)) || r.blueprint

  const kinds = [...new Set(runs.map(label))]
  const shown = runs.filter(
    (r) => (blueprint === '' || label(r) === blueprint) && (!failuresOnly || r.results.some((x) => !x.ok)),
  )

  if (runs.length === 0) return <p className="empty">No Arena runs saved yet.</p>

  return (
    <div className="space-y-4">
      <div className="toolbar">
        <label className="inline-field">
          Blueprint
          <select className="field" value={blueprint} onChange={(e) => setBlueprint(e.target.value)}>
            <option value="">All blueprints</option>
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={failuresOnly} onChange={(e) => setFailuresOnly(e.target.checked)} />
          Only runs with a failure
        </label>
        <p className="text-body-sm text-medium-emphasis">
          Showing {shown.length} of {runs.length}
        </p>
      </div>

      {shown.length === 0 ? (
        <p className="empty">No runs match these filters.</p>
      ) : (
        <ul className="history scroll-area">
          {shown.map((r) => {
            const winner = winnerOf(r)
            const isOpen = open === r.id
            const prompt = prompts[r.id]
            return (
              <li key={r.id} className="hist-row">
                <button
                  type="button"
                  className="hist-head"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? undefined : r.id)}
                >
                  <span className="hist-main">
                    <span className="hist-title">{label(r)}</span>
                    <span className="text-caption text-medium-emphasis">
                      {timeAgo(r.at)} · {formatDuration(r.durationMs)} total{r.runtime ? <> · {r.runtime}</> : null}
                      {prompt ? <> · “{snippet(prompt)}”</> : null}
                    </span>
                  </span>
                  <span className="hist-results">
                    {winner ? (
                      <StatusChip tone="info">
                        <Icon name="trophy" />
                        {winner.provider} fastest
                      </StatusChip>
                    ) : (
                      <StatusChip tone="error">no answer</StatusChip>
                    )}
                    {r.results.map((x) => (
                      <StatusChip key={x.provider} tone={x.ok ? 'success' : 'error'}>
                        {x.provider} {x.ok ? 'ok' : 'failed'}
                      </StatusChip>
                    ))}
                  </span>
                  <Icon name="chevron" />
                </button>

                {isOpen ? (
                  <div className="hist-body">
                    {prompt ? null : (
                      <p className="text-caption text-medium-emphasis">
                        Prompt text is not stored, so only runs from this session show it.
                      </p>
                    )}
                    <div className="overflow-x-auto">
                      <table className="table" aria-label={`Providers in run ${r.id}`}>
                        <thead>
                          <tr>
                            <th>Provider</th>
                            <th>Result</th>
                            <th>Latency</th>
                            <th>Tokens in / out</th>
                            <th>Cost</th>
                          </tr>
                        </thead>
                        <tbody>
                          {r.results.map((x) => (
                            <tr key={x.provider}>
                              <td>
                                {x.provider}
                                {x.model ? <span className="block text-caption text-medium-emphasis">{x.model}</span> : null}
                              </td>
                              <td>
                                <StatusChip tone={x.ok ? 'success' : 'error'}>{x.ok ? 'ok' : 'failed'}</StatusChip>
                                {x.ok ? null : `${x.stage ?? ''} ${(x.errorCodes ?? []).join(', ')}`.trim()}
                              </td>
                              <td>{x.ok ? formatDuration(x.latencyMs) : '—'}</td>
                              <td>
                                {formatTokens(x.inputTokens)} / {formatTokens(x.outputTokens)}
                              </td>
                              <td>{formatCost(x.costUsd)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
