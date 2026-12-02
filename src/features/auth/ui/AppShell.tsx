import { createContext, useCallback, useContext, useEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { useLocation } from 'wouter'
import { InkDefs, Seal } from '../../../components/Art.tsx'
import { useAuth } from './AuthProvider.tsx'

/** Resolves false to stay. Asked before "Mis proyectos", the seal and "Salir" leave the current page. */
export type LeaveCheck = () => Promise<boolean> | boolean

// Registers a check and returns its unregister.
const LeaveSlot = createContext<((check: LeaveCheck) => () => void) | null>(null)

/** Registers a check (e.g. the editor's flush) while the caller is mounted. Outside AppShell it does nothing. */
// eslint-disable-next-line react-refresh/only-export-components
export function useLeaveGuard(check: LeaveCheck): void {
  const register = useContext(LeaveSlot)
  useEffect(() => register?.(check), [register, check])
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone'

/** Frame of the private app: a sober top bar in the landing's language, then the page. */
export function AppShell({ children }: { children: ReactNode }) {
  const { session, gateway } = useAuth()
  const [, navigate] = useLocation()
  const slot = useRef<LeaveCheck | null>(null)
  const register = useCallback((check: LeaveCheck) => {
    slot.current = check
    return () => {
      if (slot.current === check) slot.current = null
    }
  }, [])

  const mayLeave = async () => (slot.current ? await slot.current() : true)

  // Plain left click only: a new tab or window leaves nothing behind.
  const leaveTo = (go: () => void) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    void mayLeave().then((ok) => ok && go())
  }

  async function signOut() {
    if (!(await mayLeave())) return
    await gateway.signOut()
    navigate('/acceso', { replace: true })
  }

  return (
    <LeaveSlot value={register}>
      <InkDefs />
      <div className="grain" aria-hidden="true" />
      <header className="sticky top-0 z-50 border-b border-line bg-coal text-bone">
        <nav aria-label="Principal" className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:gap-6 sm:px-6">
          {/* Document reload: the landing starts clean (plan.md §4.1). */}
          <a href="/" onClick={leaveTo(() => window.location.assign('/'))} className={`flex items-center gap-3 rounded-sm ${focus}`}>
            <Seal className="size-8 text-bone" />
            <span className="label hidden sm:inline">Hyvento</span>
          </a>
          <a href="/app" onClick={leaveTo(() => navigate('/app'))} className={`label text-mute transition-colors hover:text-bone ${focus}`}>
            Mis proyectos
          </a>
          <span className="ml-auto hidden max-w-[16rem] truncate text-sm text-mute md:inline">{session?.email}</span>
          <button type="button" onClick={() => void signOut()} className={`label ml-auto border border-line px-3 py-2 transition-colors hover:border-bone md:ml-0 ${focus}`}>
            Salir
          </button>
        </nav>
      </header>
      {children}
    </LeaveSlot>
  )
}
