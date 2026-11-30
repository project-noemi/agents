import { useCallback, useEffect, useRef, useState } from 'react'
import type { RunRecord, SavedBlueprintSummary, StudioApi, ValidateResult } from '../api'
import { BlueprintForm } from '../components/BlueprintForm'
import { BlueprintList } from '../components/BlueprintList'
import { RunPanel } from '../components/RunPanel'
import type { RunTab } from '../components/RunPanel'
import { EMPTY_FORM, IDLE_RUN, toInput } from '../state'
import type { FormState, RunState } from '../state'

const describe = (err: unknown) => (err instanceof Error ? err.message : String(err))

// Author, save, validate and run one blueprint, with its run history.
export function StudioPage({ api }: { api: StudioApi }) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [saved, setSaved] = useState<SavedBlueprintSummary[]>([])
  const [validation, setValidation] = useState<ValidateResult>()
  const [runs, setRuns] = useState<RunRecord[]>([])
  const [run, setRun] = useState<RunState>(IDLE_RUN)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string>()
  const [tab, setTab] = useState<RunTab>('output')
  const abortRef = useRef<AbortController | null>(null)

  const refreshSaved = useCallback(async () => {
    try {
      setSaved(await api.listBlueprints())
    } catch (err) {
      setNotice(`Could not load saved blueprints: ${describe(err)}`)
    }
  }, [api])

  const refreshRuns = useCallback(async () => {
    try {
      setRuns(await api.listRuns())
    } catch (err) {
      setNotice(`Could not load run history: ${describe(err)}`)
    }
  }, [api])

  // Initial load of the saved list and the run history.
  useEffect(() => {
    let live = true
    api.listBlueprints().then(
      (items) => live && setSaved(items),
      (err) => live && setNotice(`Could not load saved blueprints: ${describe(err)}`),
    )
    api.listRuns().then(
      (items) => live && setRuns(items),
      (err) => live && setNotice(`Could not load run history: ${describe(err)}`),
    )
    return () => {
      live = false
    }
  }, [api])

  // A change to the blueprint source makes the last validation stale.
  const onChange = (next: FormState) => {
    if (JSON.stringify(toInput(next)) !== JSON.stringify(toInput(form))) setValidation(undefined)
    setForm(next)
  }

  // Runs an API call with the buttons disabled and failures shown as a notice.
  const withBusy = async (action: () => Promise<void>) => {
    setBusy(true)
    setNotice(undefined)
    try {
      await action()
    } catch (err) {
      setNotice(describe(err))
    } finally {
      setBusy(false)
    }
  }

  const onValidate = () =>
    withBusy(async () => {
      setValidation(await api.validate(toInput(form)))
      setTab('validation')
    })

  const onSave = () =>
    withBusy(async () => {
      // A URL or registry source: fetch, validate and save in one step, then
      // switch the editor to the saved text so later edits save normally.
      if (form.sourceKind !== 'text') {
        const input = form.sourceKind === 'url' ? ({ kind: 'url', url: form.url.trim() } as const) : ({ kind: 'registry', ref: form.registryRef.trim() } as const)
        const imported = await api.importBlueprint(input, form.name.trim() || undefined)
        if (!imported.ok) {
          setValidation(imported)
          setTab('validation')
          setNotice('Could not import that persona. Nothing was saved; the Validation tab says why.')
          return
        }
        const { blueprint } = imported
        setForm({ ...form, id: blueprint.id, name: blueprint.name, markdown: blueprint.markdown, sourceKind: 'text' })
        setValidation(undefined)
        setNotice(`Imported and saved "${blueprint.name}".`)
        await refreshSaved()
        return
      }
      const result = await api.saveBlueprint({ id: form.id, name: form.name.trim(), markdown: form.markdown })
      setForm({ ...form, id: result.id, name: result.name })
      setNotice(`Saved "${result.name}".`)
      await refreshSaved()
    })

  const onOpen = (id: string) =>
    withBusy(async () => {
      const b = await api.getBlueprint(id)
      setForm({ ...form, id: b.id, name: b.name, markdown: b.markdown, sourceKind: 'text' })
      setValidation(undefined)
    })

  const onRename = (id: string, name: string) =>
    withBusy(async () => {
      const renamed = await api.renameBlueprint(id, name)
      if (form.id === id) setForm({ ...form, name: renamed.name })
      await Promise.all([refreshSaved(), refreshRuns()])
    })

  const onDelete = (id: string) =>
    withBusy(async () => {
      await api.deleteBlueprint(id)
      if (form.id === id) setForm({ ...form, id: undefined })
      await refreshSaved()
    })

  const onNew = () => {
    setForm({ ...EMPTY_FORM, provider: form.provider, runtime: form.runtime })
    setValidation(undefined)
    setRun(IDLE_RUN)
    setNotice(undefined)
  }

  const onRun = async () => {
    const controller = new AbortController()
    abortRef.current = controller
    setNotice(undefined)
    setRun({ status: 'running', text: '' })
    setTab('output')
    try {
      const events = api.run(
        {
          input: toInput(form),
          // Only a saved blueprint that is still the one in the editor links its history rows.
          blueprintId: form.sourceKind === 'text' ? form.id : undefined,
          prompt: form.prompt,
          provider: form.provider,
          runtime: form.runtime,
        },
        controller.signal,
      )
      for await (const event of events) {
        if (event.type === 'start') setRun((r) => ({ ...r, start: event }))
        else if (event.type === 'token') setRun((r) => ({ ...r, text: r.text + event.text }))
        else if (event.type === 'done') setRun((r) => ({ ...r, status: 'done', done: event }))
        else setRun((r) => ({ ...r, status: 'error', failure: event }))
      }
      if (controller.signal.aborted) setRun((r) => ({ ...r, status: 'stopped' }))
    } catch (err) {
      if (controller.signal.aborted) setRun((r) => ({ ...r, status: 'stopped' }))
      else setRun((r) => ({ ...r, status: 'error', message: describe(err) }))
    } finally {
      abortRef.current = null
      // The server records a run before it sends the closing event.
      void refreshRuns()
    }
  }

  const onStop = () => abortRef.current?.abort()

  const hasSource =
    form.sourceKind === 'text' ? form.markdown.trim() !== ''
    : form.sourceKind === 'url' ? form.url.trim() !== ''
    : form.registryRef.trim() !== ''

  return (
    <div className="space-y-6">
      <div className="page-head">
        <h1 className="text-page-title">Studio</h1>
        <p className="text-body-sm text-medium-emphasis">Write a blueprint, validate it, and watch it run.</p>
      </div>

      {notice ? (
        <p role="status" className="alert">
          {notice}
        </p>
      ) : null}

      <div className="workspace">
        <aside className="card" aria-label="Saved blueprints">
          <BlueprintList
            items={saved}
            selectedId={form.id}
            disabled={busy || run.status === 'running'}
            onOpen={onOpen}
            onRename={onRename}
            onDelete={onDelete}
            onNew={onNew}
          />
        </aside>

        <section className="card" aria-label="Blueprint editor">
          <BlueprintForm
            form={form}
            onChange={onChange}
            running={run.status === 'running'}
            busy={busy}
            onValidate={onValidate}
            onSave={onSave}
          />
        </section>

        <section className="card" aria-label="Run and results">
          <RunPanel
            form={form}
            onChange={onChange}
            run={run}
            running={run.status === 'running'}
            busy={busy}
            canRun={hasSource}
            onRun={onRun}
            onStop={onStop}
            validation={validation}
            runs={runs}
            blueprints={saved}
            onRefreshRuns={refreshRuns}
            tab={tab}
            onTab={setTab}
          />
        </section>
      </div>
    </div>
  )
}
