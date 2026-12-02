import type { ReactNode } from 'react'
import { Redirect, useLocation } from 'wouter'
import { Seal } from '../../../components/Art.tsx'
import { AuthLayout } from './AuthLayout.tsx'
import { useAuth, useAuthStatus, useSession } from './AuthProvider.tsx'
import { PendingVerification } from './PendingVerification.tsx'

/** Paints its children only for a verified session. Waits for init() before deciding anything (plan.md §7.5). */
export function RequireVerified({ children }: { children: ReactNode }) {
  const { status, retry } = useAuthStatus()
  const session = useSession()
  const [path] = useLocation()

  if (status === 'red')
    return (
      <main className="grid min-h-screen place-items-center bg-coal px-6 text-bone">
        <div className="max-w-md" role="alert">
          <h1 className="deco text-3xl">No pudimos comprobar tu cuenta</h1>
          <p className="mt-4 text-mute">Revisa tu conexión e inténtalo de nuevo.</p>
          <button type="button" className="btn mt-6" onClick={retry}>
            Reintentar
          </button>
        </div>
      </main>
    )
  if (status !== 'listo')
    return (
      <main className="grid min-h-screen place-items-center bg-coal text-bone" role="status">
        <Seal className="size-12 motion-safe:animate-[spin_2.4s_linear_infinite]" />
        <span className="sr-only">Comprobando tu cuenta…</span>
      </main>
    )
  if (!session) return <Redirect to={`/acceso?volver=${encodeURIComponent(path)}`} replace />
  if (!session.verified) return <Unverified email={session.email} />
  return children
}

function Unverified({ email }: { email: string }) {
  const { gateway } = useAuth()
  return (
    <AuthLayout title="Confirma tu correo">
      <PendingVerification email={email} />
      <button
        type="button"
        className="mt-8 text-sm text-mute underline underline-offset-4 hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone"
        onClick={() => void gateway.signOut()}
      >
        Usar otra cuenta
      </button>
    </AuthLayout>
  )
}
