import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import type { MemoryAuth } from '../data/memoryAuth.ts'
import { messageFor, toAuthError } from '../domain/errors.ts'
import { useAuth } from './AuthProvider.tsx'

const COOLDOWN = 60

/** "Check your email" with a resend button that waits 60 s between sends. */
export function PendingVerification({ email }: { email: string }) {
  const { gateway } = useAuth()
  const [left, setLeft] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const waiting = left > 0
  useEffect(() => {
    if (!waiting) return
    const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000)
    return () => clearInterval(t)
  }, [waiting])

  async function resend() {
    setBusy(true)
    setError(null)
    try {
      await gateway.resendVerification(email)
      setLeft(COOLDOWN)
    } catch (e) {
      setError(messageFor(toAuthError(e).code))
    } finally {
      setBusy(false)
    }
  }

  // memory mode only: the "email" shows up on screen
  const link = (gateway as Partial<MemoryAuth>).pendingLink?.(email) ?? null

  return (
    <section aria-labelledby="pv-title">
      <h2 id="pv-title" className="deco text-3xl">Revisa tu correo</h2>
      <p className="mt-4 text-mute">
        Enviamos un enlace de confirmación a <strong className="text-bone">{email}</strong>. Ábrelo para activar tu cuenta.
      </p>
      <button type="button" className="btn mt-6" onClick={resend} disabled={busy || left > 0}>
        {left > 0 ? `Reenviar (${left} s)` : 'Reenviar'}
      </button>
      <p className="mt-4 text-sm text-bone" aria-live="polite">
        {error}
      </p>
      {link && (
        <p className="mt-6 text-sm">
          {/* In-app navigation: a full reload would drop the in-memory user this link belongs to. */}
          <Link href={link} className="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone">
            Abrir el enlace de verificación (modo memoria)
          </Link>
        </p>
      )}
    </section>
  )
}
