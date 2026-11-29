import { useState } from 'react'
import type { ScoreboardRow } from '../api'
import {
  SORTS,
  costPerRun,
  formatCost,
  formatDuration,
  formatPercent,
  formatTokens,
  sortRows,
  successRate,
  totalTokens,
} from '../arena'
import type { SortKey } from '../arena'
import { Icon } from './Icon'
import { Meter } from './Meter'
import { StatusChip } from './StatusChip'

type Props = { rows: ScoreboardRow[]; onRefresh: () => void }

// Providers ranked by the measure you pick. Each row compares its three headline
// measures against the largest in the list, with the number beside every bar.
export function Leaderboard({ rows, onRefresh }: Props) {
  const [sort, setSort] = useState<SortKey>('success')
  const ranked = sortRows(rows, sort)

  const maxLatency = Math.max(0, ...rows.map((r) => r.avgLatencyMs ?? 0))
  const maxCost = Math.max(0, ...rows.map(costPerRun))

  return (
    <div className="space-y-4">
      <div className="toolbar">
        <div className="toolbar-group" role="group" aria-label="Rank by">
          <span className="text-body-sm text-medium-emphasis">Rank by</span>
          {SORTS.map((s) => (
            <button
              key={s.key}
              type="button"
              className="btn btn-sm btn-outlined"
              aria-pressed={sort === s.key}
              onClick={() => setSort(s.key)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-sm" onClick={onRefresh}>
          <Icon name="refresh" />
          Refresh
        </button>
      </div>

      {ranked.length === 0 ? (
        <p className="empty">No Arena runs yet. Run a prompt and the providers will line up here.</p>
      ) : (
        <ol className="leaderboard">
          {ranked.map((r, i) => (
            <li key={r.provider} className="lb-row" data-top={i === 0}>
              <span className="lb-rank" aria-label={`Rank ${i + 1}`}>
                {i + 1}
              </span>

              <div className="lb-id">
                <p className="lb-name">
                  {r.provider}
                  {i === 0 ? (
                    <StatusChip tone="info">
                      <Icon name="trophy" />
                      Top
                    </StatusChip>
                  ) : null}
                </p>
                <p className="text-caption text-medium-emphasis">
                  {r.runs} {r.runs === 1 ? 'run' : 'runs'} · {formatTokens(totalTokens(r))} tokens
                </p>
              </div>

              <div className="lb-metric" data-active={sort === 'success'}>
                <p className="lb-metric-head">
                  <span>Success</span>
                  <strong>{formatPercent(successRate(r))}</strong>
                </p>
                <Meter label={`${r.provider} success rate`} value={successRate(r)} />
                <p className="text-caption text-medium-emphasis">
                  {r.ok} ok · {r.failed} failed
                </p>
              </div>

              <div className="lb-metric" data-active={sort === 'speed'}>
                <p className="lb-metric-head">
                  <span>Avg latency</span>
                  <strong>{r.avgLatencyMs === null ? '—' : formatDuration(r.avgLatencyMs)}</strong>
                </p>
                <Meter label={`${r.provider} latency`} value={maxLatency ? (r.avgLatencyMs ?? 0) / maxLatency : 0} />
                <p className="text-caption text-medium-emphasis">shorter is faster</p>
              </div>

              <div className="lb-metric" data-active={sort === 'cost'}>
                <p className="lb-metric-head">
                  <span>Cost per run</span>
                  <strong>{formatCost(costPerRun(r))}</strong>
                </p>
                <Meter label={`${r.provider} cost per run`} value={maxCost ? costPerRun(r) / maxCost : 0} />
                <p className="text-caption text-medium-emphasis">{formatCost(r.costUsd)} in total</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
