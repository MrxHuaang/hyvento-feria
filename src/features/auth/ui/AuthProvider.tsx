import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createAuth } from '../data/index.ts'
import type { AuthErrorCode, AuthGateway, Init, Session } from '../domain/types.ts'

export type AuthStatus = 'cargando' | 'listo' | 'red' | 'config'

interface AuthState {
  gateway: AuthGateway | null
  status: AuthStatus
  session: Session | null
  returnError: AuthErrorCode | null
  configError: string | null
  consumeReturnError: () => void
  retry: () => void
}

const Ctx = createContext<AuthState | null>(null)

function build(injected?: AuthGateway): { gateway: AuthGateway | null; configError: string | null } {
  if (injected) return { gateway: injected, configError: null }
  try {
    return { gateway: createAuth(), configError: null }
  } catch (e) {
    return { gateway: null, configError: e instanceof Error ? e.message : 'Configuración de acceso inválida.' }
  }
}

/** Mounted only by AppRoot. `gateway` is for tests; otherwise the adapter comes from the environment. */
export function AuthProvider({ gateway: injected, children }: { gateway?: AuthGateway; children: ReactNode }) {
  const [{ gateway, configError }] = useState(() => build(injected))
  const [status, setStatus] = useState<AuthStatus>(gateway ? 'cargando' : 'config')
  const [session, setSession] = useState<Session | null>(null)
  const [returnError, setReturnError] = useState<AuthErrorCode | null>(null)
  const [attempt, setAttempt] = useState(0)
  // One init() per attempt, even when StrictMode runs the effect twice.
  const initRef = useRef<Promise<Init> | null>(null)

  useEffect(() => {
    if (!gateway) return
    let alive = true
    // Latest identity reported by events. An init() answer about another identity is older than the event
    // (e.g. started with one account while another tab signed in with a different one) and is dropped.
    let event: { session: Session | null } | null = null
    const off = gateway.onChange((s) => {
      event = { session: s }
      if (alive) setSession(s)
    })
    initRef.current ??= gateway.init()
    initRef.current.then(
      (r) => {
        if (!alive) return
        if (!event || event.session?.userId === r.session?.userId) setSession(r.session)
        setReturnError((prev) => prev ?? r.returnError)
        setStatus('listo')
      },
      () => alive && setStatus('red'),
    )
    return () => {
      alive = false
      off()
    }
  }, [gateway, attempt])

  const retry = useCallback(() => {
    initRef.current = null
    setStatus('cargando')
    setAttempt((n) => n + 1)
  }, [])
  const consumeReturnError = useCallback(() => setReturnError(null), [])

  return <Ctx value={{ gateway, status, session, returnError, configError, consumeReturnError, retry }}>{children}</Ctx>
}

function useCtx(): AuthState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('AuthProvider no está montado')
  return ctx
}

/** Everything the access screens need. Only call it where the status is 'listo' (AppRoot guards that). */
export function useAuth(): Omit<AuthState, 'gateway'> & { gateway: AuthGateway } {
  const ctx = useCtx()
  if (!ctx.gateway) throw new Error('El acceso no está configurado')
  return ctx as Omit<AuthState, 'gateway'> & { gateway: AuthGateway }
}

export const useSession = (): Session | null => useCtx().session

/** For AppRoot: the status screens need the state even when there is no gateway. */
export const useAuthStatus = (): Pick<AuthState, 'status' | 'configError' | 'retry'> => useCtx()
