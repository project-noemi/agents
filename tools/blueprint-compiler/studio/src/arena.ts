// Arena page state: one column per provider, filled from the Arena stream.
import type { ArenaEvent, ArenaProviderResult, ArenaRunRecord, CompileError, ScoreboardRow, Stage, Usage } from './api'

export type ColumnStatus = 'waiting' | 'streaming' | 'done' | 'failed' | 'stopped'

export type ArenaColumn = {
  provider: string
  status: ColumnStatus
  model?: string
  text: string
  usage?: Usage
  failure?: { stage: Stage; errors: CompileError[] }
}

export type ArenaState = {
  status: 'idle' | 'running' | 'done' | 'error'
  blueprint?: string
  // The runtime every provider in this run used (the mock always runs direct).
  runtime?: string
  columns: ArenaColumn[]
  // The whole run failed before any provider ran.
  failure?: { stage: Stage; errors: CompileError[] }
  // The request itself failed (network error or a non-2xx response).
  message?: string
}

export const IDLE_ARENA: ArenaState = { status: 'idle', columns: [] }

export const ARENA_RUNNING: ArenaState = { status: 'running', columns: [] }

const emptyColumn = (provider: string): ArenaColumn => ({ provider, status: 'waiting', text: '' })

// Applies one change to the column for `provider`, adding the column if the
// server names a provider it did not announce.
function withColumn(state: ArenaState, provider: string, change: (c: ArenaColumn) => ArenaColumn): ArenaState {
  const known = state.columns.some((c) => c.provider === provider)
  const columns = known ? state.columns : [...state.columns, emptyColumn(provider)]
  return { ...state, columns: columns.map((c) => (c.provider === provider ? change(c) : c)) }
}

export function arenaReducer(state: ArenaState, event: ArenaEvent): ArenaState {
  switch (event.type) {
    case 'arena':
      return { ...state, status: 'running', blueprint: event.blueprint, runtime: event.runtime, columns: event.providers.map(emptyColumn) }
    case 'start':
      return withColumn(state, event.provider, (c) => ({ ...c, status: 'streaming', model: event.model ?? c.model }))
    case 'token':
      return withColumn(state, event.provider, (c) => ({ ...c, status: 'streaming', text: c.text + event.text }))
    case 'done':
      return withColumn(state, event.provider, (c) => ({
        ...c,
        status: 'done',
        model: event.model ?? c.model,
        usage: event.usage,
      }))
    case 'failed':
      return withColumn(state, event.provider, (c) => ({
        ...c,
        status: 'failed',
        failure: { stage: event.stage, errors: event.errors },
      }))
    case 'error':
      return { ...state, status: 'error', failure: { stage: event.stage, errors: event.errors } }
    case 'end':
      return { ...state, status: 'done' }
  }
}

// The stream ended without `end` (closed early or threw): unfinished columns stop.
export function endEarly(state: ArenaState, message?: string): ArenaState {
  return {
    ...state,
    status: message ? 'error' : 'done',
    message,
    columns: state.columns.map((c) =>
      c.status === 'waiting' || c.status === 'streaming' ? { ...c, status: 'stopped' } : c,
    ),
  }
}

export const formatDuration = (ms: number) => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`)

// Model calls cost fractions of a cent, so amounts under a cent keep four decimals.
export const formatCost = (usd: number) => `$${usd.toFixed(usd > 0 && usd < 0.01 ? 4 : 2)}`

// Scoreboard order, best first: highest success rate, then lowest average latency.
export function rankRows(rows: ScoreboardRow[]): ScoreboardRow[] {
  const rate = (r: ScoreboardRow) => (r.runs ? r.ok / r.runs : 0)
  return [...rows].sort(
    (a, b) =>
      rate(b) - rate(a) ||
      (a.avgLatencyMs ?? Infinity) - (b.avgLatencyMs ?? Infinity) ||
      a.provider.localeCompare(b.provider),
  )
}

// ---- Dashboard helpers -------------------------------------------------------

export type SortKey = 'success' | 'speed' | 'cost' | 'tokens'

export const SORTS: { key: SortKey; label: string }[] = [
  { key: 'success', label: 'Success rate' },
  { key: 'speed', label: 'Speed' },
  { key: 'cost', label: 'Cost' },
  { key: 'tokens', label: 'Tokens' },
]

export const successRate = (r: ScoreboardRow) => (r.runs ? r.ok / r.runs : 0)
export const costPerRun = (r: ScoreboardRow) => (r.runs ? r.costUsd / r.runs : 0)
export const totalTokens = (r: ScoreboardRow) => r.inputTokens + r.outputTokens

export const formatPercent = (fraction: number) => `${Math.round(fraction * 100)}%`
export const formatTokens = (n: number) => (n >= 10_000 ? `${(n / 1000).toFixed(1)}k` : String(n))

// Order the leaderboard by the chosen measure, best first. Ties fall back to the
// default ranking so the order is stable.
export function sortRows(rows: ScoreboardRow[], key: SortKey): ScoreboardRow[] {
  const base = rankRows(rows)
  const by: Record<SortKey, (a: ScoreboardRow, b: ScoreboardRow) => number> = {
    success: () => 0,
    speed: (a, b) => (a.avgLatencyMs ?? Infinity) - (b.avgLatencyMs ?? Infinity),
    cost: (a, b) => costPerRun(a) - costPerRun(b),
    tokens: (a, b) => totalTokens(b) - totalTokens(a),
  }
  return base.sort(by[key])
}

export type Kpis = {
  runs: number
  successRate: number | null
  fastest?: { provider: string; ms: number }
  costUsd: number
}

// Headline numbers over every saved Arena run.
export function kpis(rows: ScoreboardRow[], runs: ArenaRunRecord[]): Kpis {
  const attempts = rows.reduce((n, r) => n + r.runs, 0)
  const ok = rows.reduce((n, r) => n + r.ok, 0)
  const timed = rows.filter((r) => r.avgLatencyMs !== null)
  const fastest = timed.length
    ? timed.reduce((a, b) => ((a.avgLatencyMs as number) <= (b.avgLatencyMs as number) ? a : b))
    : undefined
  return {
    runs: runs.length || rows.reduce((n, r) => Math.max(n, r.runs), 0),
    successRate: attempts ? ok / attempts : null,
    fastest: fastest ? { provider: fastest.provider, ms: fastest.avgLatencyMs as number } : undefined,
    costUsd: rows.reduce((n, r) => n + r.costUsd, 0),
  }
}

// The provider that answered fastest in one saved run, if any answered.
export function winnerOf(record: ArenaRunRecord): ArenaProviderResult | undefined {
  const answered = record.results.filter((r) => r.ok)
  return answered.length ? answered.reduce((a, b) => (a.latencyMs <= b.latencyMs ? a : b)) : undefined
}
