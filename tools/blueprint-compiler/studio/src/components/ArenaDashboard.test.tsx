import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { ArenaRunRecord } from '../api'
import { row } from '../test/fake-api'
import { ArenaHistory } from './ArenaHistory'
import { Leaderboard } from './Leaderboard'

const res = (provider: string, ok: boolean, latencyMs: number) => ({
  provider,
  ok,
  latencyMs,
  inputTokens: 100,
  outputTokens: 50,
  costUsd: 0.001,
  ...(ok ? {} : { stage: 'provider', errorCodes: ['RATE_LIMITED'] }),
})

const runs: ArenaRunRecord[] = [
  { id: 'r2', at: '2026-11-29T11:00:00Z', durationMs: 2100, blueprint: 'coding/architect', results: [res('gemini', true, 600), res('xai', false, 0)] },
  { id: 'r1', at: '2026-11-29T10:00:00Z', durationMs: 1800, blueprint: 'coding/reviewer', results: [res('gemini', true, 700), res('xai', true, 900)] },
]

describe('Leaderboard', () => {
  it('re-ranks when a different measure is chosen', async () => {
    const user = userEvent.setup()
    render(
      <Leaderboard
        rows={[
          row({ provider: 'slow', runs: 4, ok: 4, avgLatencyMs: 2000 }),
          row({ provider: 'quick', runs: 4, ok: 3, failed: 1, avgLatencyMs: 300 }),
        ]}
        onRefresh={() => {}}
      />,
    )
    const order = () => screen.getAllByRole('listitem').map((li) => within(li).getByText(/^(slow|quick)/).textContent)
    expect(order()[0]).toMatch(/^slow/)

    await user.click(screen.getByRole('button', { name: 'Speed' }))
    expect(screen.getByRole('button', { name: 'Speed' })).toHaveAttribute('aria-pressed', 'true')
    expect(order()[0]).toMatch(/^quick/)
  })

  it('says so before any run', () => {
    render(<Leaderboard rows={[]} onRefresh={() => {}} />)
    expect(screen.getByText(/No Arena runs yet/)).toBeInTheDocument()
  })
})

describe('ArenaHistory', () => {
  it('opens a run to show each provider, and shows this session\'s prompt', async () => {
    const user = userEvent.setup()
    render(<ArenaHistory runs={runs} blueprints={[]} prompts={{ r2: 'Compare error handling' }} />)

    expect(screen.getByText(/Compare error handling/)).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { expanded: false })[0])
    const table = screen.getByRole('table', { name: 'Providers in run r2' })
    expect(within(table).getByText(/RATE_LIMITED/)).toBeInTheDocument()
  })

  it('filters by blueprint and by failures', async () => {
    const user = userEvent.setup()
    render(<ArenaHistory runs={runs} blueprints={[]} prompts={{}} />)
    expect(screen.getByText('Showing 2 of 2')).toBeInTheDocument()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Blueprint' }), 'coding/reviewer')
    expect(screen.getByText('Showing 1 of 2')).toBeInTheDocument()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Blueprint' }), '')
    await user.click(screen.getByRole('checkbox', { name: 'Only runs with a failure' }))
    expect(screen.getByText('Showing 1 of 2')).toBeInTheDocument()
    expect(within(screen.getByRole('list')).getByText('coding/architect')).toBeInTheDocument()
  })
})
