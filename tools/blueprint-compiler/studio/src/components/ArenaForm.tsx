import type { Runtime, SavedBlueprintSummary } from '../api'
import { RUNTIMES } from '../api'
import { Icon } from './Icon'

export type ArenaFormState = {
  blueprintId: string
  prompt: string
  // '' = the server default.
  runtime: '' | Runtime
}

type Props = {
  form: ArenaFormState
  onChange: (form: ArenaFormState) => void
  blueprints: SavedBlueprintSummary[]
  running: boolean
  onRun: () => void
}

// Pick a saved blueprint, type a prompt, run.
export function ArenaForm({ form, onChange, blueprints, running, onRun }: Props) {
  const ready = form.blueprintId !== '' && form.prompt.trim() !== ''

  return (
    <form
      aria-label="Arena run"
      className="composer"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready && !running) onRun()
      }}
    >
      <label className="composer-blueprint">
        Blueprint
        <select
          className="field"
          value={form.blueprintId}
          onChange={(e) => onChange({ ...form, blueprintId: e.target.value })}
        >
          <option value="">Choose a saved blueprint</option>
          {blueprints.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>

      <label className="composer-runtime">
        Runtime
        <select
          className="field"
          value={form.runtime}
          onChange={(e) => onChange({ ...form, runtime: e.target.value as ArenaFormState['runtime'] })}
        >
          <option value="">Server default</option>
          {RUNTIMES.map((r) => (
            <option key={r} value={r}>
              {r === 'direct' ? 'Direct' : 'Mastra'}
            </option>
          ))}
        </select>
      </label>

      <label className="composer-prompt">
        Prompt
        <textarea
          className="field"
          rows={2}
          placeholder="What should every provider answer?"
          value={form.prompt}
          onChange={(e) => onChange({ ...form, prompt: e.target.value })}
        />
      </label>

      <button type="submit" className="btn btn-primary composer-run" disabled={!ready || running}>
        <Icon name="play" />
        Run
      </button>
    </form>
  )
}
