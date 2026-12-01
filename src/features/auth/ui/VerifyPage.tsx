import { useRef, useState, type FormEvent } from 'react'
import { useLocation } from 'wouter'
import { messageFor, toAuthError } from '../domain/errors.ts'
import { takeReturnTo } from '../domain/redirect.ts'
import { AuthLayout } from './AuthLayout.tsx'
import { useAuth } from './AuthProvider.tsx'

const linkClass = 'underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone'

type Phase = 'ready' | 'busy' | 'expired'

/** Email confirmation landing: nothing is redeemed on load, only on the explicit button press. */
export function VerifyPage() {
  const { gateway } = useAuth()
  const [, navigate] = useLocation()
  // Read once: the URL token is stripped after redeeming.
  const [{ token, valid }] = useState(() => {
    const q = new URLSearchParams(window.location.search)
    const t = q.get('token_hash')
    return { token: t, valid: !!t && q.get('type') === 'email' }
  })
  const [phase, setPhase] = useState<Phase>('ready')
  const [error, setError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const called = useRef(false)

  if (!valid || !token)
    return (
      <AuthLayout title="Este enlace no es válido">
        <p className="text-mute">Puede que esté incompleto o que sea de otro tipo.</p>
        <a href="/acceso" className={`${linkClass} mt-6 inline-block`}>Ir a ingresar</a>
      </AuthLayout>
    )

  const stripToken = () => window.history.replaceState(null, '', window.location.pathname)

  async function confirm() {
    if (called.current || !token) return
    called.current = true
    setPhase('busy')
    setError(null)
    try {
      await gateway.verifyEmail(token)
      stripToken()
      navigate(takeReturnTo(window.location.origin), { replace: true })
    } catch (e) {
      const code = toAuthError(e).code
      if (code === 'enlace-vencido' || code === 'enlace-invalido') {
        stripToken()
        setPhase('expired')
      } else {
        called.current = false // not spent (network, throttling): allow another press
        setPhase('ready')
        setError(messageFor(code))
      }
    }
  }

  async function resend(ev: FormEvent) {
    ev.preventDefault()
    setSending(true)
    setError(null)
    try {
      await gateway.resendVerification(email)
      setSent(true)
    } catch (e) {
      setError(messageFor(toAuthError(e).code))
    } finally {
      setSending(false)
    }
  }

  if (phase === 'expired')
    return (
      <AuthLayout title="Este enlace ya venció">
        <p className="text-mute">Pide uno nuevo con tu correo.</p>
        <form onSubmit={resend} className="mt-6 grid gap-4">
          <label className="grid gap-2">
            <span className="label">Correo</span>
            <input className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <button type="submit" className="btn" disabled={sending}>Pedir otro enlace</button>
        </form>
        {sent && <p role="status" className="mt-4 text-sm">Si ese correo existe, te enviamos un enlace nuevo.</p>}
        {error && <p role="alert" className="mt-4 text-sm">{error}</p>}
      </AuthLayout>
    )

  return (
    <AuthLayout title="Confirma tu correo">
      <p className="text-mute">Un último paso para activar tu cuenta.</p>
      <button type="button" className="btn mt-6" onClick={confirm} disabled={phase === 'busy'}>
        {phase === 'busy' ? 'Confirmando…' : 'Confirmar mi correo'}
      </button>
      {error && <p role="alert" className="mt-4 text-sm">{error}</p>}
    </AuthLayout>
  )
}
