import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { describe, expect, it } from 'vitest'
import { createMemoryAuth } from '../data/memoryAuth.ts'
import { AuthError, type AuthGateway, type Session } from '../domain/types.ts'
import { AuthProvider } from './AuthProvider.tsx'
import { RequireVerified } from './RequireVerified.tsx'

const ID = '3f0c2a5e-8d7b-4c1a-9e2f-0b6d4a8c7e31'
const ana: Session = { userId: 'u-ana', email: 'ana@prueba.co', name: 'Ana', verified: true }

const withSession = (session: Session | null): AuthGateway => ({
  ...createMemoryAuth(),
  init: async () => ({ session, returnError: null }),
})

function mount(gateway: AuthGateway, path = `/app/p/${ID}`) {
  const loc = memoryLocation({ path, record: true })
  render(
    <Router hook={loc.hook} searchHook={loc.searchHook}>
      <AuthProvider gateway={gateway}>
        <RequireVerified>
          <p>contenido privado</p>
        </RequireVerified>
      </AuthProvider>
    </Router>,
  )
  return loc.history!
}

describe('RequireVerified', () => {
  it('shows the seal and decides nothing while init() is pending', async () => {
    const history = mount({ ...createMemoryAuth(), init: () => new Promise(() => {}) })
    await act(async () => {})
    expect(screen.getByText('Comprobando tu cuenta…')).toBeInTheDocument()
    expect(screen.queryByText('contenido privado')).not.toBeInTheDocument()
    expect(history).toEqual([`/app/p/${ID}`])
  })

  it('without a session replaces the route with /acceso and where to come back', async () => {
    const history = mount(withSession(null))
    await act(async () => {})
    expect(history).toEqual([`/acceso?volver=%2Fapp%2Fp%2F${ID}`])
    expect(screen.queryByText('contenido privado')).not.toBeInTheDocument()
  })

  it('with an unverified session shows the pending screen, not the children', async () => {
    mount(withSession({ ...ana, verified: false }))
    expect(await screen.findByText('ana@prueba.co')).toBeInTheDocument()
    expect(screen.queryByText('contenido privado')).not.toBeInTheDocument()
  })

  it('with a verified session paints the children, and stops when signing out', async () => {
    const gateway = withSession(ana)
    const history = mount(gateway)
    expect(await screen.findByText('contenido privado')).toBeInTheDocument()
    await act(() => gateway.signOut())
    expect(screen.queryByText('contenido privado')).not.toBeInTheDocument()
    expect(history.at(-1)).toBe(`/acceso?volver=%2Fapp%2Fp%2F${ID}`)
  })

  it('offers to retry when init() fails by network', async () => {
    const ok = withSession(ana)
    let calls = 0
    mount({ ...ok, init: () => (++calls === 1 ? Promise.reject(new AuthError('red')) : ok.init()) })
    expect(await screen.findByText('No pudimos comprobar tu cuenta')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText('contenido privado')).toBeInTheDocument()
    expect(calls).toBe(2)
  })
})
