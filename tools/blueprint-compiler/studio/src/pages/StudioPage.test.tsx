import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { fakeApi } from '../test/fake-api'
import { StudioPage } from './StudioPage'

const saved = { id: 'abc', name: 'Sentinel — Security Agent', markdown: '# Sentinel', updatedAt: '2026-11-29T10:00:00.000Z' }

describe('StudioPage import', () => {
  it('imports a URL persona and saves it in one step', async () => {
    const importBlueprint = vi.fn(async () => ({ ok: true as const, blueprint: saved }))
    const api = fakeApi({ importBlueprint })
    render(<StudioPage api={api} />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('radio', { name: 'Load from URL' }))
    const save = screen.getByRole('button', { name: 'Import and save' })
    expect(save).toBeDisabled()

    await user.type(screen.getByRole('textbox', { name: /Persona URL/ }), 'https://example.com/core.md')
    expect(save).toBeEnabled()
    await user.click(save)

    expect(importBlueprint).toHaveBeenCalledWith({ kind: 'url', url: 'https://example.com/core.md' }, undefined)
    expect(await screen.findByText('Imported and saved "Sentinel — Security Agent".')).toBeInTheDocument()
    // The editor now holds the saved text, so it saves like any other blueprint.
    expect(screen.getByRole('radio', { name: 'Write it here' })).toBeChecked()
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Sentinel — Security Agent')
    expect(api.listBlueprints).toHaveBeenCalledTimes(2)
  })

  it('imports a registry ref with a chosen name', async () => {
    const importBlueprint = vi.fn(async () => ({ ok: true as const, blueprint: { ...saved, name: 'Bolt' } }))
    render(<StudioPage api={fakeApi({ importBlueprint })} />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('radio', { name: 'Load from registry' }))
    await user.type(screen.getByRole('textbox', { name: /Registry ref/ }), 'coding/bolt')
    await user.type(screen.getByRole('textbox', { name: /Name/ }), 'Bolt')
    await user.click(screen.getByRole('button', { name: 'Import and save' }))

    expect(importBlueprint).toHaveBeenCalledWith({ kind: 'registry', ref: 'coding/bolt' }, 'Bolt')
  })

  it('shows why an import failed and saves nothing', async () => {
    const api = fakeApi({
      importBlueprint: vi.fn(async () => ({
        ok: false as const,
        stage: 'load' as const,
        errors: [{ code: 'LOAD', message: 'Host "example.com" is not in the allowed host list.' }],
      })),
    })
    render(<StudioPage api={api} />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('radio', { name: 'Load from URL' }))
    await user.type(screen.getByRole('textbox', { name: /Persona URL/ }), 'https://example.com/core.md')
    await user.click(screen.getByRole('button', { name: 'Import and save' }))

    expect(await screen.findByText(/Could not import that persona/)).toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent('not in the allowed host list')
    // Still a URL source; nothing was saved.
    expect(screen.getByRole('radio', { name: 'Load from URL' })).toBeChecked()
    expect(api.saveBlueprint).not.toHaveBeenCalled()
  })
})
