import { useState, type FormEvent } from 'react'
import { useLocation } from 'wouter'
import { messageFor, toAuthError } from '../domain/errors.ts'
import { AuthLayout } from './AuthLayout.tsx'
import { useAuth } from './AuthProvider.tsx'

const linkClass = 'underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone'

type Phase = 'request' | 'continue' | 'busy' | 'password' | 'expired'

/** Password recovery: request a link, or redeem it (button) and then set the new password. */
export function ResetPage() {
  const { gateway } = useAuth()
  const [, navigate] = useLocation()
  const [{ token, badType }] = useState(() => {
    const q = new URLSearchParams(window.location.search)
    const t = q.get('token_hash')
    return { token: t, badType: !!t && q.get('type') !== 'recovery' }
  })
  const [phase, setPhase] = useState<Phase>(token ? 'continue' : 'request')
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (badType)
    return (
      <AuthLayout title="Este enlace no es válido">
        <p className="text-mute">Puede que esté incompleto o que sea de otro tipo.</p>
        <a href="/acceso" className={`${linkClass} mt-6 inline-block`}>Ir a ingresar</a>
      </AuthLayout>
    )

  const stripToken = () => window.history.replaceState(null, '', window.location.pathname)

  async function request(ev: FormEvent) {
    ev.preventDefault()
    setPending(true)
    setError(null)
    try {
      await gateway.requestPasswordReset(email)
      setSent(true)
    } catch (e) {
      setError(messageFor(toAuthError(e).code))
    } finally {
      setPending(false)
    }
  }

  async function redeem() {
    if (!token || phase === 'busy') return
    setPhase('busy')
    setError(null)
    try {
      await gateway.redeemRecovery(token)
      stripToken()
      setPhase('password')
    } catch (e) {
      const code = toAuthError(e).code
      if (code === 'enlace-vencido' || code === 'enlace-invalido') {
        stripToken()
        setPhase('expired')
      } else {
        setPhase('continue')
        setError(messageFor(code))
      }
    }
  }

  async function save(ev: FormEvent) {
    ev.preventDefault()
    if (confirmation && confirmation !== password) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setPending(true)
    setError(null)
    try {
      await gateway.setPassword(password) // a failure is retried here without redeeming again
      navigate('/app', { replace: true })
    } catch (e) {
      setError(messageFor(toAuthError(e).code))
      setPending(false)
    }
  }

  const requestForm = (
    <>
      <form onSubmit={request} className="mt-6 grid gap-4">
        <label className="grid gap-2">
          <span className="label">Correo</span>
          <input className="field" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button type="submit" className="btn" disabled={pending}>Enviar enlace</button>
      </form>
      {sent && <p role="status" className="mt-4 text-sm">Si ese correo existe, te enviamos un enlace.</p>}
      {error && <p role="alert" className="mt-4 text-sm">{error}</p>}
      <a href="/acceso" className={`${linkClass} mt-6 inline-block text-sm`}>Volver a ingresar</a>
    </>
  )

  if (phase === 'request') return <AuthLayout title="Restablece tu contraseña">{requestForm}</AuthLayout>

  if (phase === 'expired')
    return (
      <AuthLayout title="Este enlace ya venció">
        <p className="text-mute">Pide uno nuevo con tu correo.</p>
        {requestForm}
      </AuthLayout>
    )

  if (phase === 'password')
    return (
      <AuthLayout title="Nueva contraseña">
        <form onSubmit={save} className="grid gap-4">
          <label className="grid gap-2">
            <span className="label">Contraseña nueva</span>
            <input className="field" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <label className="grid gap-2">
            <span className="label">Repite la contraseña</span>
            <input className="field" type="password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
          </label>
          <p className="text-sm text-mute">Mínimo 8 caracteres.</p>
          <button type="submit" className="btn" disabled={pending}>Guardar contraseña</button>
        </form>
        {error && <p role="alert" className="mt-4 text-sm">{error}</p>}
      </AuthLayout>
    )

  return (
    <AuthLayout title="Restablece tu contraseña">
      <p className="text-mute">Continúa para elegir una contraseña nueva.</p>
      <button type="button" className="btn mt-6" onClick={redeem} disabled={phase === 'busy'}>
        {phase === 'busy' ? 'Un momento…' : 'Continuar'}
      </button>
      {error && <p role="alert" className="mt-4 text-sm">{error}</p>}
    </AuthLayout>
  )
}
