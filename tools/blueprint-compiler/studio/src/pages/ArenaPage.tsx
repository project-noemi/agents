import { useCallback, useEffect, useRef, useState } from 'react'
import type { ArenaRunRecord, SavedBlueprintSummary, ScoreboardRow, StudioApi } from '../api'
import { ARENA_RUNNING, IDLE_ARENA, arenaReducer, endEarly, formatCost, formatDuration, formatPercent, kpis } from '../arena'
import type { ArenaState } from '../arena'
import { ArenaColumns } from '../components/ArenaColumns'
import { ArenaForm } from '../components/ArenaForm'
import type { ArenaFormState } from '../components/ArenaForm'
import { ArenaHistory } from '../components/ArenaHistory'
import { ErrorList } from '../components/ErrorList'
import { Leaderboard } from '../components/Leaderboard'
import { Scoreboard } from '../components/Scoreboard'
import { StatTile } from '../components/StatTile'
import { TabPanel, Tabs } from '../components/Tabs'

const describe = (err: unknown) => (err instanceof Error ? err.message : String(err))

type ArenaTab = 'live' | 'leaderboard' | 'history'

// The LLM Arena: one saved blueprint and one prompt, run on every provider at
// once. A command bar on top, headline numbers under it, and three views of the
// results (live, leaderboard, history) behind tabs instead of one long scroll.
export function ArenaPage({ api }: { api: StudioApi }) {
  const [blueprints, setBlueprints] = useState<SavedBlueprintSummary[]>([])
  const [form, setForm] = useState<ArenaFormState>({ blueprintId: '', prompt: '', runtime: '' })
  const [arena, setArena] = useState<ArenaState>(IDLE_ARENA)
  const [scores, setScores] = useState<ScoreboardRow[]>([])
  const [runs, setRuns] = useState<ArenaRunRecord[]>([])
  // Prompts typed in this session, by saved run id. The server never stores them.
  const [prompts, setPrompts] = useState<Record<string, string>>({})
  const [tab, setTab] = useState<ArenaTab>('leaderboard')
  const [notice, setNotice] = useState<string>()
  // Aborts a run still streaming when the user leaves the page.
  const abortRef = useRef<AbortController | null>(null)

  const refreshScores = useCallback(async () => {
    try {
      setScores(await api.scoreboard())
    } catch (err) {
      setNotice(`Could not load the scoreboard: ${describe(err)}`)
    }
  }, [api])

  const refreshRuns = useCallback(async () => {
    try {
      setRuns(await api.arenaRuns())
    } catch (err) {
      setNotice(`Could not load Arena history: ${describe(err)}`)
    }
  }, [api])

  useEffect(() => {
    let live = true
    api.listBlueprints().then(
      (items) => live && setBlueprints(items),
      (err) => live && setNotice(`Could not load saved blueprints: ${describe(err)}`),
    )
    api.scoreboard().then(
      (rows) => live && setScores(rows),
      (err) => live && setNotice(`Could not load the scoreboard: ${describe(err)}`),
    )
    api.arenaRuns().then(
      (items) => live && setRuns(items),
      (err) => live && setNotice(`Could not load Arena history: ${describe(err)}`),
    )
    return () => {
      live = false
      abortRef.current?.abort()
    }
  }, [api])

  const onRun = async () => {
    const controller = new AbortController()
    abortRef.current = controller
    const prompt = form.prompt
    setNotice(undefined)
    setArena(ARENA_RUNNING)
    setTab('live')
    try {
      for await (const event of api.arena(
        { blueprintId: form.blueprintId, prompt: form.prompt, ...(form.runtime ? { runtime: form.runtime } : {}) },
        controller.signal,
      )) {
        if (event.type === 'arena') setPrompts((p) => ({ ...p, [event.id]: prompt }))
        setArena((s) => arenaReducer(s, event))
      }
      // A stream that closes without `end` or `error` was cut short.
      setArena((s) => (s.status === 'running' ? endEarly(s) : s))
    } catch (err) {
      setArena((s) => endEarly(s, describe(err)))
    } finally {
      abortRef.current = null
      // The server saves the run before it sends `end`.
      void refreshScores()
      void refreshRuns()
    }
  }

  const k = kpis(scores, runs)

  return (
    <div className="space-y-6">
      <div className="page-head">
        <h1 className="text-page-title">LLM Arena</h1>
        <p className="text-body-sm text-medium-emphasis">One prompt, every provider, side by side.</p>
      </div>

      {notice ? (
        <p role="status" className="alert">
          {notice}
        </p>
      ) : null}

      <section className="card" aria-label="Run">
        <ArenaForm
          form={form}
          onChange={setForm}
          blueprints={blueprints}
          running={arena.status === 'running'}
          onRun={onRun}
        />
      </section>

      {arena.message ? (
        <p role="alert" className="alert alert-error">
          {arena.message}
        </p>
      ) : null}
      {arena.failure ? <ErrorList stage={arena.failure.stage} errors={arena.failure.errors} /> : null}

      <div className="stat-grid" aria-label="Arena totals">
        <StatTile icon="runs" label="Arena runs" value={k.runs} hint="saved on the server" />
        <StatTile
          icon="rate"
          label="Success rate"
          value={k.successRate === null ? '—' : formatPercent(k.successRate)}
          hint="answers across all providers"
        />
        <StatTile
          icon="timer"
          label="Fastest on average"
          value={k.fastest ? k.fastest.provider : '—'}
          hint={k.fastest ? `${formatDuration(k.fastest.ms)} per answer` : 'no answers yet'}
        />
        <StatTile icon="coin" label="Total spend" value={formatCost(k.costUsd)} hint="all providers, all runs" />
      </div>

      <section className="card" aria-label="Results">
        <Tabs
          idPrefix="arena"
          label="Arena views"
          value={tab}
          onChange={(id) => setTab(id as ArenaTab)}
          tabs={[
            { id: 'live', label: 'Live results' },
            { id: 'leaderboard', label: 'Leaderboard', count: scores.length || undefined },
            { id: 'history', label: 'Run history', count: runs.length || undefined },
          ]}
        />

        <TabPanel id="live" value={tab} idPrefix="arena">
          {arena.columns.length ? (
            <div className="space-y-4">
              <h2 className="text-section">
                Results{arena.blueprint ? <> for <code>{arena.blueprint}</code></> : null}
                {arena.runtime ? <span className="text-body-sm text-medium-emphasis"> · runtime {arena.runtime}</span> : null}
              </h2>
              <ArenaColumns columns={arena.columns} />
            </div>
          ) : (
            <p className="empty">Choose a blueprint, type a prompt and press Run. Each provider streams its answer here.</p>
          )}
        </TabPanel>

        <TabPanel id="leaderboard" value={tab} idPrefix="arena">
          <div className="space-y-6">
            <Leaderboard rows={scores} onRefresh={refreshScores} />
            <details className="details">
              <summary>Full table</summary>
              <Scoreboard rows={scores} onRefresh={refreshScores} />
            </details>
          </div>
        </TabPanel>

        <TabPanel id="history" value={tab} idPrefix="arena">
          <ArenaHistory runs={runs} blueprints={blueprints} prompts={prompts} />
        </TabPanel>
      </section>
    </div>
  )
}
