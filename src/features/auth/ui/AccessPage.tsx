import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type KeyboardEvent, type SubmitEvent } from 'react'
import { Link, useLocation, useSearch } from 'wouter'
import { Seal } from '../../../components/Art.tsx'
import { messageFor, toAuthError } from '../domain/errors.ts'
import { GOOGLE_KEY, safeReturnTo, saveReturnTo, takeReturnTo } from '../domain/redirect.ts'
import type { Capabilities } from '../domain/types.ts'
import { AuthLayout } from './AuthLayout.tsx'
import { useAuth } from './AuthProvider.tsx'
import { PendingVerification } from './PendingVerification.tsx'

type Tab = 'ingresar' | 'crear'
const TABS: { id: Tab; label: string }[] = [
  { id: 'ingresar', label: 'Ingresar' },
  { id: 'crear', label: 'Crear cuenta' },
]
const CLOSED = 'El registro no está disponible por ahora. Si ya tienes cuenta, ingresa.'
const linkClass = 'underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone'

function Field({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div className="mt-6">
      <label htmlFor={id} className="label text-mute">{label}</label>
      <input id={id} className="field mt-1" {...props} />
    </div>
  )
}

/** Sign in / sign up. Also the return point of Google (the adapter reads the URL error; the provider hands it over). */
export function AccessPage() {
  const { gateway, status, session, returnError, consumeReturnError } = useAuth()
  const [, navigate] = useLocation()
  const search = useSearch()
  const [tab, setTab] = useState<Tab>('ingresar')
  const [caps, setCaps] = useState<Capabilities | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<string | null>(null)
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ ingresar: null, crear: null })

  const asked = new URLSearchParams(search).get('volver')
  const dest = safeReturnTo(asked, window.location.origin)

  useEffect(() => {
    let alive = true
    void gateway.capabilities().then((c) => alive && setCaps(c))
    return () => {
      alive = false
    }
  }, [gateway])

  const left = useRef(false) // once: leaving changes the URL, and so would the destination read from it
  useEffect(() => {
    if (!session?.verified || left.current) return
    left.current = true
    // Google comes back to the fixed /acceso, without `volver`: its destination was saved before leaving.
    // Taken (consumed) in every case, so a stale one never applies to a later sign-in.
    const saved = takeReturnTo(window.location.origin, undefined, GOOGLE_KEY)
    navigate(asked === null ? saved : dest, { replace: true })
  }, [session, asked, dest, navigate])

  if (status !== 'listo')
    return (
      <main className="grid min-h-screen place-items-center bg-coal text-bone" role="status" aria-label="Cargando">
        <Seal className="size-16 animate-spin text-bone motion-reduce:animate-none" />
      </main>
    )

  const shownError = error ?? (returnError ? messageFor(returnError) : null)

  function start() {
    setBusy(true)
    setError(null)
    consumeReturnError()
  }

  function fail(err: unknown) {
    setBusy(false)
    setError(messageFor(toAuthError(err).code))
  }

  const values = (form: HTMLFormElement) => {
    const d = new FormData(form)
    const get = (k: string) => String(d.get(k) ?? '')
    return { email: get('email').trim(), password: get('password'), name: get('name').trim() }
  }

  function onSignIn(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const { email, password } = values(e.currentTarget)
    start()
    gateway.signIn(email, password).then(
      () => setBusy(false), // the session change triggers the redirect
      (err: unknown) => {
        if (toAuthError(err).code === 'sin-verificar') setPending(email)
        else fail(err)
      },
    )
  }

  function onSignUp(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    const { email, password, name } = values(e.currentTarget)
    if (password.length < 8) return setError(messageFor('contrasena-debil')) // native minLength covers browsers; this covers the rest
    saveReturnTo(dest, window.location.origin)
    start()
    gateway.signUp(email, password, name).then(() => setPending(email), fail)
  }

  function onGoogle() {
    saveReturnTo(dest, window.location.origin, undefined, GOOGLE_KEY)
    start()
    gateway.signInWithGoogle().then(() => setBusy(false), fail)
  }

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    const next: Tab = tab === 'ingresar' ? 'crear' : 'ingresar'
    setTab(next)
    tabRefs.current[next]?.focus()
  }

  if (pending)
    return (
      <AuthLayout title="Acceso">
        <PendingVerification email={pending} />
      </AuthLayout>
    )

  return (
    <AuthLayout title="Acceso">
      <div role="tablist" aria-label="Acceso" className="flex border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el
            }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={onTabKey}
            className={`label -mb-px flex-1 border-b-2 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bone ${
              tab === t.id ? 'border-bone text-bone' : 'border-transparent text-mute hover:text-bone'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {shownError && (
        <p role="alert" className="mt-6 border border-line px-4 py-3 text-sm text-bone">
          {shownError}
        </p>
      )}

      {caps?.google && (
        <button type="button" className="btn mt-6 w-full justify-center" onClick={onGoogle} disabled={busy}>
          Continuar con Google
        </button>
      )}

      {tab === 'ingresar' ? (
        <div role="tabpanel" id="panel-ingresar" aria-labelledby="tab-ingresar">
          <form onSubmit={onSignIn} aria-label="Ingresar">
            <Field label="Correo" name="email" type="email" required autoComplete="email" />
            <Field label="Contraseña" name="password" type="password" required autoComplete="current-password" />
            <button type="submit" className="btn btn-solid mt-8 w-full justify-center" disabled={busy}>
              {busy ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>
          <p className="mt-6 text-sm">
            <Link href="/restablecer" className={linkClass}>Olvidé mi contraseña</Link>
          </p>
        </div>
      ) : (
        <div role="tabpanel" id="panel-crear" aria-labelledby="tab-crear">
          {caps && !caps.signUpOpen && <p className="mt-6 text-mute">{CLOSED}</p>}
          {caps?.signUpOpen && (
            <form onSubmit={onSignUp} aria-label="Crear cuenta">
              <Field label="Nombre" name="name" type="text" required autoComplete="name" />
              <Field label="Correo" name="email" type="email" required autoComplete="email" />
              <Field label="Contraseña (mínimo 8 caracteres)" name="password" type="password" required minLength={8} autoComplete="new-password" />
              <button type="submit" className="btn btn-solid mt-8 w-full justify-center" disabled={busy}>
                {busy ? 'Creando cuenta…' : 'Crear cuenta'}
              </button>
            </form>
          )}
          <p className="mt-6 text-sm text-mute">
            Al crear tu cuenta aceptas el{' '}
            <Link href="/privacidad" className={linkClass}>tratamiento de tus datos</Link>
          </p>
        </div>
      )}
    </AuthLayout>
  )
}
