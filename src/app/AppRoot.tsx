import { useLayoutEffect, useMemo, type ReactNode } from 'react'
import { Route, Switch, useLocation } from 'wouter'
import { isMemoryBackend } from '../features/auth/data/index.ts'
import type { AuthGateway } from '../features/auth/domain/types.ts'
import { AccessPage } from '../features/auth/ui/AccessPage.tsx'
import { AppShell } from '../features/auth/ui/AppShell.tsx'
import { AuthProvider, useAuthStatus, useSession } from '../features/auth/ui/AuthProvider.tsx'
import { PrivacyPage } from '../features/auth/ui/PrivacyPage.tsx'
import { RequireVerified } from '../features/auth/ui/RequireVerified.tsx'
import { ResetPage } from '../features/auth/ui/ResetPage.tsx'
import { VerifyPage } from '../features/auth/ui/VerifyPage.tsx'
import { Editor } from '../features/builder/Editor.tsx'
import { createProjects } from '../features/projects/data/index.ts'
import { ProjectError, type ProjectRepository } from '../features/projects/domain/repository.ts'
import { ProjectsPage } from '../features/projects/ui/ProjectsPage.tsx'
import { ProjectsProvider } from '../features/projects/ui/ProjectsProvider.tsx'
import { NotFound } from '../shared/ui/NotFound.tsx'

function Screen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center bg-coal px-6 text-bone">
      <div className="max-w-md" role="status">
        <h1 className="deco text-3xl">{title}</h1>
        <div className="mt-4 text-mute">{children}</div>
      </div>
    </main>
  )
}

const linkClass = 'underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone'

/** Wraps a repository so it refuses every call while retired (answers as if the project did not exist). */
export function retirable(repo: ProjectRepository): { repo: ProjectRepository; setLive: (live: boolean) => void } {
  let live = true
  const guard =
    <A extends unknown[], R>(f: (...a: A) => Promise<R>) =>
    (...a: A): Promise<R> =>
      live ? f(...a) : Promise.reject(new ProjectError('no-encontrado'))
  return {
    repo: {
      list: guard(repo.list),
      get: guard(repo.get),
      create: guard(repo.create),
      save: guard(repo.save),
      remove: guard(repo.remove),
      markWhatsapp: guard(repo.markWhatsapp),
    },
    setLive: (v) => void (live = v),
  }
}

function UserProjects({ userId, children }: { userId: string | null; children: ReactNode }) {
  // One repository per user: another account never sees the previous one's in-memory projects.
  const { repo, setLive } = useMemo(() => retirable(createProjects({ userId: () => userId })), [userId])
  // A layout cleanup runs before the children's effect cleanups: the last save of an editor that is going away
  // never reaches the network with the token of the account that replaced this one. Revived on (re)mount,
  // as StrictMode runs this cleanup once on a live tree.
  useLayoutEffect(() => {
    setLive(true)
    return () => setLive(false)
  }, [setLive])
  return <ProjectsProvider repo={repo}>{children}</ProjectsProvider>
}

/** Everything under /app goes through here, in this order. The only place that mounts the projects provider. */
export function Protected({ children }: { children: ReactNode }) {
  const userId = useSession()?.userId ?? null
  // Keyed by identity: on a switch from one account to another, lists, documents and dialogs of the first
  // one leave the screen in the same render instead of waiting for the new account's queries.
  return (
    <RequireVerified>
      <UserProjects key={userId ?? ''} userId={userId}>
        <AppShell>{children}</AppShell>
      </UserProjects>
    </RequireVerified>
  )
}

const isAppPath = (path: string) => path === '/app' || path.startsWith('/app/')

// Public pages stay reachable when access fails; /app gets its loading and retry screens from RequireVerified.
function Gate() {
  const { status, configError, retry } = useAuthStatus()
  const [path] = useLocation()
  const ownScreens = path === '/privacidad' || (isAppPath(path) && status !== 'config')
  if (!ownScreens) {
    if (status === 'config')
      return (
        <Screen title="Falta configurar el acceso">
          <p>{configError}</p>
          <a href="/" className={`${linkClass} mt-4 inline-block`}>Volver al inicio</a>
        </Screen>
      )
    if (status === 'red')
      return (
        <Screen title="No pudimos conectar">
          <p>Revisa tu conexión e inténtalo de nuevo.</p>
          <button type="button" className="btn mt-4" onClick={retry}>Reintentar</button>
        </Screen>
      )
    if (status === 'cargando')
      return (
        <main className="grid min-h-screen place-items-center bg-coal text-mute" role="status">
          Cargando…
        </main>
      )
  }
  return (
    <Switch>
      <Route path="/acceso" component={AccessPage} />
      <Route path="/verificar" component={VerifyPage} />
      <Route path="/restablecer" component={ResetPage} />
      <Route path="/privacidad" component={PrivacyPage} />
      {/* One Protected for both pages, so the shell and the repository survive moving between them. */}
      <Route path="/app/*?">
        <Protected>
          <Switch>
            <Route path="/app" component={ProjectsPage} />
            <Route path="/app/p/:id">{(params) => <Editor id={params.id} />}</Route>
            <Route component={NotFound} />
          </Switch>
        </Protected>
      </Route>
      <Route component={NotFound} />
    </Switch>
  )
}

// Composition root of the app. `gateway` is only for tests (the router needs a prop-less default export).
export function AppRootWith({ gateway }: { gateway?: AuthGateway }) {
  return (
    <AuthProvider gateway={gateway}>
      <Gate />
      {isMemoryBackend() && (
        <div className="label fixed inset-x-0 bottom-0 z-[70] bg-bone px-3 py-1 text-center text-coal">Modo memoria: datos de prueba</div>
      )}
    </AuthProvider>
  )
}

export default function AppRoot() {
  return <AppRootWith />
}
