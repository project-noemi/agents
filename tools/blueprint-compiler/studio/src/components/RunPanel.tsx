import type { Provider, RunRecord, Runtime, SavedBlueprintSummary } from '../api'
import { PROVIDERS, RUNTIMES } from '../api'
import type { FormState, RunState } from '../state'
import { Icon } from './Icon'
import { RunTable } from './RunTable'
import { StreamView } from './StreamView'
import { TabPanel, Tabs } from './Tabs'
import { ValidationPanel } from './ValidationPanel'
import type { ValidateResult } from '../api'

export type RunTab = 'output' | 'validation' | 'history'

type Props = {
  form: FormState
  onChange: (form: FormState) => void
  run: RunState
  running: boolean
  busy: boolean
  canRun: boolean
  onRun: () => void
  onStop: () => void
  validation?: ValidateResult
  runs: RunRecord[]
  blueprints: SavedBlueprintSummary[]
  onRefreshRuns: () => void
  tab: RunTab
  onTab: (tab: RunTab) => void
}

// Everything about running the blueprint: the prompt, where to run it, and the
// result views (output, validation, history) behind tabs.
export function RunPanel({
  form,
  onChange,
  run,
  running,
  busy,
  canRun,
  onRun,
  onStop,
  validation,
  runs,
  blueprints,
  onRefreshRuns,
  tab,
  onTab,
}: Props) {
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => onChange({ ...form, [key]: value })

  return (
    <form
      className="pane"
      aria-label="Run"
      onSubmit={(e) => {
        e.preventDefault()
        if (canRun && !busy && !running) onRun()
      }}
    >
      <div className="pane-head">
        <h2 className="text-section">Run</h2>
        {running ? (
          <button type="button" className="btn btn-primary" onClick={onStop}>
            <Icon name="stop" />
            Stop
          </button>
        ) : (
          <button type="submit" className="btn btn-primary" disabled={busy || !canRun}>
            <Icon name="play" />
            Run
          </button>
        )}
      </div>

      <label className="block">
        Prompt
        <textarea
          className="field"
          rows={3}
          value={form.prompt}
          placeholder="What should the persona do?"
          onChange={(e) => set('prompt', e.target.value)}
        />
      </label>

      <div className="two-up">
        <label>
          Provider
          <select className="field" value={form.provider} onChange={(e) => set('provider', e.target.value as Provider)}>
            {PROVIDERS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Runtime
          <select className="field" value={form.runtime} onChange={(e) => set('runtime', e.target.value as Runtime)}>
            {RUNTIMES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </div>

      <Tabs
        idPrefix="studio"
        label="Run views"
        value={tab}
        onChange={(id) => onTab(id as RunTab)}
        tabs={[
          { id: 'output', label: 'Output' },
          { id: 'validation', label: 'Validation', count: validation ? (validation.ok ? 'valid' : 'failed') : undefined },
          { id: 'history', label: 'History', count: runs.length || undefined },
        ]}
      />
      <div className="pane-scroll">
        <TabPanel id="output" value={tab} idPrefix="studio">
          <StreamView run={run} />
        </TabPanel>
        <TabPanel id="validation" value={tab} idPrefix="studio">
          {validation ? <ValidationPanel result={validation} /> : <p className="empty">Press Validate to check the blueprint.</p>}
        </TabPanel>
        <TabPanel id="history" value={tab} idPrefix="studio">
          <RunTable runs={runs} blueprints={blueprints} onRefresh={onRefreshRuns} />
        </TabPanel>
      </div>
    </form>
  )
}
