import type { FormState, SourceKind } from '../state'
import { Icon } from './Icon'

type Props = {
  form: FormState
  onChange: (form: FormState) => void
  running: boolean
  busy: boolean
  onValidate: () => void
  onSave: () => void
}

const SOURCE_LABELS: Record<SourceKind, string> = {
  text: 'Write it here',
  url: 'Load from URL',
  registry: 'Load from registry',
}

// The editor: where the blueprint comes from, its name and Markdown, and the
// actions that act on the blueprint itself (validate, save).
export function BlueprintForm({ form, onChange, running, busy, onValidate, onSave }: Props) {
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => onChange({ ...form, [key]: value })
  const hasSource =
    form.sourceKind === 'text' ? form.markdown.trim() !== ''
    : form.sourceKind === 'url' ? form.url.trim() !== ''
    : form.registryRef.trim() !== ''

  return (
    <div className="pane">
      <div className="pane-head">
        <h2 className="text-section">Blueprint</h2>
        <fieldset className="segmented">
          <legend className="sr-only">Blueprint source</legend>
          {(Object.keys(SOURCE_LABELS) as SourceKind[]).map((kind) => (
            <label key={kind} className="seg">
              <input
                type="radio"
                name="sourceKind"
                value={kind}
                checked={form.sourceKind === kind}
                onChange={() => set('sourceKind', kind)}
              />
              {SOURCE_LABELS[kind]}
            </label>
          ))}
        </fieldset>
      </div>

      {form.sourceKind !== 'text' ? (
        <label className="block">
          Name (optional)
          <input
            className="field"
            value={form.name}
            placeholder="Defaults to the persona's title"
            onChange={(e) => set('name', e.target.value)}
          />
        </label>
      ) : null}

      {form.sourceKind === 'text' ? (
        <>
          <label className="block">
            Name
            <input className="field" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </label>
          <label className="grow-label">
            Blueprint (Markdown persona)
            <textarea
              className="field grow font-mono text-body-sm"
              value={form.markdown}
              onChange={(e) => set('markdown', e.target.value)}
              spellCheck={false}
              placeholder="# Persona name&#10;&#10;### Refusal Criteria&#10;..."
            />
          </label>
        </>
      ) : form.sourceKind === 'url' ? (
        <label className="block">
          Persona URL (https, allowed hosts only)
          <input
            className="field"
            type="url"
            placeholder="https://"
            value={form.url}
            onChange={(e) => set('url', e.target.value)}
          />
        </label>
      ) : (
        <label className="block">
          Registry ref
          <input
            className="field"
            placeholder="domain/name@version"
            value={form.registryRef}
            onChange={(e) => set('registryRef', e.target.value)}
          />
        </label>
      )}

      <div className="pane-actions">
        <button type="button" className="btn btn-outlined" disabled={busy || running || !hasSource} onClick={onValidate}>
          <Icon name="check" />
          Validate
        </button>
        <button
          type="button"
          className="btn btn-outlined"
          // A URL or registry import takes its name from the persona, so only pasted text needs one.
          disabled={busy || !hasSource || (form.sourceKind === 'text' && form.name.trim() === '')}
          onClick={onSave}
        >
          <Icon name="save" />
          {form.sourceKind !== 'text' ? 'Import and save' : form.id ? 'Save' : 'Save as new'}
        </button>
      </div>
    </div>
  )
}
