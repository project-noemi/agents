import { formatCost, formatDuration } from '../arena'
import type { RunState } from '../state'
import { ErrorList } from './ErrorList'
import { StatusChip } from './StatusChip'
import type { Tone } from './StatusChip'

const TONE: Record<RunState['status'], Tone> = {
  idle: 'secondary',
  running: 'info',
  done: 'success',
  error: 'error',
  stopped: 'warning',
}

// Live output of a run, plus who answered and what it cost once it finishes.
export function StreamView({ run }: { run: RunState }) {
  if (run.status === 'idle') return <p className="empty">Run a blueprint to see its output here.</p>

  const usage = run.done?.usage
  return (
    <div className="space-y-4">
      <p className="run-status">
        <StatusChip tone={TONE[run.status]}>{run.status}</StatusChip>
        {run.start ? (
          <span className="text-body-sm text-medium-emphasis">
            provider {run.start.provider} · runtime {run.start.runtime}
          </span>
        ) : null}
      </p>

      <pre aria-live="polite" className="panel min-h-24 whitespace-pre-wrap">
        {run.text}
      </pre>

      {run.done ? (
        <>
          <dl className="stat-chips">
            <div>
              <dt>Answered by</dt>
              <dd>
                {run.done.provider}
                {run.done.model ? <span className="text-caption text-medium-emphasis"> {run.done.model}</span> : null}
              </dd>
            </div>
            {usage ? (
              <>
                <div>
                  <dt>Latency</dt>
                  <dd>{formatDuration(usage.latencyMs)}</dd>
                </div>
                <div>
                  <dt>Tokens in / out</dt>
                  <dd>
                    {usage.inputTokens} / {usage.outputTokens}
                  </dd>
                </div>
                <div>
                  <dt>Cost</dt>
                  <dd>{formatCost(usage.costUsd)}</dd>
                </div>
              </>
            ) : null}
          </dl>
          {run.done.fallbacks?.length ? (
            <p className="text-body-sm text-medium-emphasis">
              Fell back from {run.done.fallbacks.map((f) => `${f.provider} (${f.reason})`).join(', ')}
            </p>
          ) : null}
        </>
      ) : null}

      {run.failure ? <ErrorList stage={run.failure.stage} errors={run.failure.errors} /> : null}
      {run.message ? (
        <p role="alert" className="alert alert-error">
          {run.message}
        </p>
      ) : null}
    </div>
  )
}
