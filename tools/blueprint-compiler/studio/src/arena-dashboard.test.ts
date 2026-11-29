import { describe, expect, it } from 'vitest'
import type { ArenaRunRecord } from './api'
import { kpis, sortRows, winnerOf } from './arena'
import { timeAgo } from './format'
import { row } from './test/fake-api'

const rows = [
  row({ provider: 'xai', runs: 4, ok: 3, failed: 1, avgLatencyMs: 1500, costUsd: 0.08 }),
  row({ provider: 'gemini', runs: 4, ok: 4, failed: 0, avgLatencyMs: 640, costUsd: 0.008 }),
  row({ provider: 'mock', runs: 4, ok: 4, failed: 0, avgLatencyMs: 12, costUsd: 0, inputTokens: 0, outputTokens: 0 }),
]

describe('sortRows', () => {
  it('orders by the chosen measure, best first', () => {
    expect(sortRows(rows, 'success').map((r) => r.provider)).toEqual(['mock', 'gemini', 'xai'])
    expect(sortRows(rows, 'speed').map((r) => r.provider)).toEqual(['mock', 'gemini', 'xai'])
    expect(sortRows(rows, 'cost').map((r) => r.provider)).toEqual(['mock', 'gemini', 'xai'])
    expect(sortRows(rows, 'tokens').map((r) => r.provider)).toEqual(['gemini', 'xai', 'mock'])
  })

  it('does not change the list it is given', () => {
    const before = rows.map((r) => r.provider)
    sortRows(rows, 'cost')
    expect(rows.map((r) => r.provider)).toEqual(before)
  })
})

describe('kpis', () => {
  it('totals the scoreboard and finds the fastest provider', () => {
    const k = kpis(rows, [])
    expect(k.runs).toBe(4)
    expect(k.successRate).toBeCloseTo(11 / 12)
    expect(k.fastest).toEqual({ provider: 'mock', ms: 12 })
    expect(k.costUsd).toBeCloseTo(0.088)
  })

  it('has no success rate or fastest provider before any run', () => {
    expect(kpis([], [])).toEqual({ runs: 0, successRate: null, fastest: undefined, costUsd: 0 })
  })
})

describe('winnerOf', () => {
  const record = (results: ArenaRunRecord['results']): ArenaRunRecord => ({ id: '1', at: '', durationMs: 0, blueprint: 'b', results })
  const r = (provider: string, ok: boolean, latencyMs: number) => ({ provider, ok, latencyMs, inputTokens: 0, outputTokens: 0, costUsd: 0 })

  it('is the fastest provider that answered', () => {
    expect(winnerOf(record([r('a', true, 900), r('b', true, 300), r('c', false, 10)]))?.provider).toBe('b')
  })

  it('is undefined when nobody answered', () => {
    expect(winnerOf(record([r('a', false, 0)]))).toBeUndefined()
  })
})

describe('timeAgo', () => {
  const now = Date.parse('2026-11-29T12:00:00Z')
  it('describes recent times in words', () => {
    expect(timeAgo('2026-11-29T11:59:50Z', now)).toBe('just now')
    expect(timeAgo('2026-11-29T11:55:00Z', now)).toBe('5 min ago')
    expect(timeAgo('2026-11-29T09:00:00Z', now)).toBe('3 h ago')
    expect(timeAgo('2026-11-27T12:00:00Z', now)).toBe('2 d ago')
  })
})
