import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode, useEffect, useState, type ReactNode } from 'react'
import { Route, Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { describe, expect, it } from 'vitest'
import { createMemoryAuth } from '../features/auth/data/memoryAuth.ts'
import type { AuthGateway, Session } from '../features/auth/domain/types.ts'
import { AuthError } from '../features/auth/domain/types.ts'
import { useLeaveGuard } from '../features/auth/ui/AppShell.tsx'
import { AuthProvider, useAuth, useSession } from '../features/auth/ui/AuthProvider.tsx'
import { useProjects } from '../features/projects/ui/ProjectsProvider.tsx'
import type { ProjectRepository } from '../features/projects/domain/repository.ts'
import { AppRootWith, Protected } from './AppRoot.tsx'

const ana: Session = { userId: 'u-ana', email: 'ana@prueba.co', name: 'Ana', verified: true }
const verified = (): AuthGateway => ({ ...createMemoryAuth(), init: async () => ({ session: ana, returnError: null }) })

function inRouter(path: string, ui: ReactNode) {
  const loc = memoryLocation({ path, record: true })
  render(
    <Router hook={loc.hook} searchHook={loc.searchHook}>
      {ui}
    </Router>,
  )
  return loc.history!
}

const at = (path: string, gateway: AuthGateway = createMemoryAuth()) => inRouter(path, <AppRootWith gateway={gateway} />)

// Test page behind the guard, the provider and the shell, mounted under /app like AppRoot does.
const protectedAt = (path: string, page: ReactNode, gateway = verified()) =>
  inRouter(
    path,
    <AuthProvider gateway={gateway}>
      <Route path="/app/*?">
        <Protected>{page}</Protected>
      </Route>
    </AuthProvider>,
  )

describe('AppRoot', () => {
  it('shows the not-found page for unknown routes', async () => {
    at('/nada')
    expect(await screen.findByText('No encontramos esa página')).toBeInTheDocument()
  })
  // Public pages: only the route and the absence of the guard are checked, never their content.
  it.each(['/acceso', '/verificar', '/restablecer', '/privacidad'])('mounts %s without a session and without the guard', async (path) => {
    const history = at(path)
    await waitFor(() => expect(screen.queryByText('Cargando…')).not.toBeInTheDocument())
    expect(history).toEqual([path])
    expect(screen.queryByText('Comprobando tu cuenta…')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Salir' })).not.toBeInTheDocument()
    expect(screen.queryByText('No encontramos esa página')).not.toBeInTheDocument()
  })
  it('sends /app without a session to /acceso with where to come back', async () => {
    const history = at('/app')
    await waitFor(() => expect(history).toEqual(['/acceso?volver=%2Fapp']))
  })
  it('mounts the editor for a verified session (unknown id shows not found)', async () => {
    at('/app/p/abc', verified())
    expect(await screen.findByRole('heading', { name: 'No encontramos ese proyecto' })).toBeInTheDocument()
  })
  it('frames /app with the shell and leaves Lenis out', async () => {
    at('/app', verified())
    expect(await screen.findByRole('link', { name: 'Mis proyectos' })).toHaveAttribute('href', '/app')
    expect(screen.getByRole('button', { name: 'Salir' })).toBeInTheDocument()
    expect(document.documentElement).not.toHaveClass('has-lenis')
  })
  it('lets a page under /app use the projects repository', async () => {
    function Probe() {
      const repo = useProjects()
      const [count, setCount] = useState<number | null>(null)
      useEffect(() => void repo.list().then((l) => setCount(l.length)), [repo])
      return <output>{count === null ? 'cargando' : `${count} proyectos`}</output>
    }
    protectedAt('/app', <Probe />)
    expect(await screen.findByText('0 proyectos')).toBeInTheDocument()
  })
  it('asks the leave guard before signing out', async () => {
    let allow = false
    function Page() {
      useLeaveGuard(() => allow)
      return <p>página</p>
    }
    const history = protectedAt('/app', <Page />)
    const out = await screen.findByRole('button', { name: 'Salir' })
    await userEvent.click(out)
    expect(screen.getByText('página')).toBeInTheDocument()
    expect(history).toEqual(['/app'])
    allow = true
    await userEvent.click(out)
    await waitFor(() => expect(history.at(-1)).toBe('/acceso'))
    expect(screen.queryByText('página')).not.toBeInTheDocument()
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
    await waitFor(() => expect(screen.queryByText('No pudimos conectar')).not.toBeInTheDocument())
    expect(screen.queryByText('Cargando…')).not.toBeInTheDocument()
    expect(calls).toBe(2)
  })

  it('keeps privacy reachable when the access state is an error', async () => {
    at('/privacidad', createMemoryAuth({ initFails: true }))
    await act(async () => {})
    expect(screen.queryByText('No pudimos conectar')).not.toBeInTheDocument()
    expect(screen.queryByText('No encontramos esa página')).not.toBeInTheDocument()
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
    render(
      <AuthProvider gateway={createMemoryAuth({ returnError: 'google-cancelado' })}>
        <Probe />
      </AuthProvider>,
    )
    expect(await screen.findByText('google-cancelado')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'consumir' }))
    expect(screen.getByTestId('err')).toHaveTextContent('none')
  })

  describe('switching accounts without leaving /app', () => {
    async function twoAccounts() {
      const auth = createMemoryAuth()
      for (const e of ['ana@prueba.co', 'bea@prueba.co']) {
        await auth.signUp(e, 'clave-secreta-1', e)
        await auth.verifyEmail(new URL(auth.pendingLink(e)!, 'http://x').searchParams.get('token_hash')!)
      }
      await auth.signIn('ana@prueba.co', 'clave-secreta-1')
      return auth
    }

    it('drops what the previous account had on screen in the same render and retires its repository', async () => {
      const auth = await twoAccounts()
      const repos: ProjectRepository[] = []
      function Page() {
        // State seeded once per mount, like a loaded list, an open document or a dialog.
        const [owner] = useState(() => useSessionEmail.current)
        repos.push(useProjects())
        return <p>datos de {owner}</p>
      }
      const useSessionEmail = { current: '' }
      function Track() {
        useSessionEmail.current = useSession()?.email ?? ''
        return null
      }
      inRouter(
        '/app',
        <StrictMode>
          <AuthProvider gateway={auth}>
            <Track />
          <Route path="/app/*?">
            <Protected>
              <Page />
            </Protected>
          </Route>
          </AuthProvider>
        </StrictMode>,
      )
      expect(await screen.findByText('datos de ana@prueba.co')).toBeInTheDocument()
      const first = repos.at(-1)!
      expect(await first.list()).toEqual([]) // StrictMode's extra cleanup does not retire a live repository
      await act(() => auth.signIn('bea@prueba.co', 'clave-secreta-1').then(() => {}))
      expect(screen.queryByText('datos de ana@prueba.co')).not.toBeInTheDocument()
      expect(screen.getByText('datos de bea@prueba.co')).toBeInTheDocument()
      await expect(first.list()).rejects.toMatchObject({ code: 'no-encontrado' })
      expect(await repos.at(-1)!.list()).toEqual([])
    })

    it('ignores an init() answer about an account that an event already replaced', async () => {
      const auth = createMemoryAuth()
      let answer: (s: Session) => void = () => {}
      const slow: AuthGateway = { ...auth, init: () => new Promise((ok) => (answer = (s) => ok({ session: s, returnError: null }))) }
      function Who() {
        return <output data-testid="who">{useSession()?.userId ?? 'nadie'}</output>
      }
      render(
        <AuthProvider gateway={slow}>
          <Who />
        </AuthProvider>,
      )
      await act(() => auth.signInWithGoogle())
      const google = screen.getByTestId('who').textContent
      expect(google).not.toBe('nadie')
      await act(async () => answer(ana))
      expect(screen.getByTestId('who')).toHaveTextContent(google!)
    })
  })
})
