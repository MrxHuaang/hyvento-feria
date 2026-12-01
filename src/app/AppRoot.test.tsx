import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { describe, expect, it } from 'vitest'
import { createMemoryAuth } from '../features/auth/data/memoryAuth.ts'
import type { AuthGateway } from '../features/auth/domain/types.ts'
import { AuthError } from '../features/auth/domain/types.ts'
import { useAuth } from '../features/auth/ui/AuthProvider.tsx'
import { AppRootWith } from './AppRoot.tsx'

function at(path: string, gateway: AuthGateway = createMemoryAuth()) {
  const { hook } = memoryLocation({ path })
  render(
    <Router hook={hook}>
      <AppRootWith gateway={gateway} />
    </Router>,
  )
}

describe('AppRoot', () => {
  it('shows the not-found page for unknown routes', async () => {
    at('/nada')
    expect(await screen.findByText('No encontramos esa página')).toBeInTheDocument()
  })
  it('mounts the access page', async () => {
    at('/acceso')
    expect(await screen.findByRole('heading', { name: 'Acceso' })).toBeInTheDocument()
  })
  it('mounts the editor with the project id', async () => {
    at('/app/p/abc')
    expect(await screen.findByTestId('editor')).toHaveTextContent('Editor · abc')
  })
  it('shows the memory strip in tests', async () => {
    at('/acceso')
    expect(await screen.findByText('Modo memoria: datos de prueba')).toBeInTheDocument()
  })

  it('offers to retry when init fails by network, then continues', async () => {
    const ok = createMemoryAuth()
    let calls = 0
    const flaky: AuthGateway = {
      ...ok,
      init: () => (++calls === 1 ? Promise.reject(new AuthError('red')) : ok.init()),
    }
    at('/acceso', flaky)
    const retry = await screen.findByRole('button', { name: 'Reintentar' })
    await userEvent.click(retry)
    expect(await screen.findByRole('heading', { name: 'Acceso' })).toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('keeps privacy reachable when the access state is an error', async () => {
    at('/privacidad', createMemoryAuth({ initFails: true }))
    expect(await screen.findByRole('heading', { name: 'Privacidad' })).toBeInTheDocument()
  })

  it('exposes returnError until it is consumed', async () => {
    function Probe() {
      const { returnError, consumeReturnError } = useAuth()
      return (
        <>
          <output data-testid="err">{returnError ?? 'none'}</output>
          <button onClick={consumeReturnError}>consumir</button>
        </>
      )
    }
    const { AuthProvider } = await import('../features/auth/ui/AuthProvider.tsx')
    render(
      <AuthProvider gateway={createMemoryAuth({ returnError: 'google-cancelado' })}>
        <Probe />
      </AuthProvider>,
    )
    expect(await screen.findByText('google-cancelado')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'consumir' }))
    expect(screen.getByTestId('err')).toHaveTextContent('none')
  })
})
