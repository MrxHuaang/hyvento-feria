import {
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
  type AuthError as SupabaseAuthError,
  type SupabaseClient,
  type User,
} from '@supabase/supabase-js'
import { toAuthError } from '../domain/errors.ts'
import { AuthError, type AuthErrorCode, type AuthGateway, type Capabilities, type Session } from '../domain/types.ts'

export interface SupabaseAuthOptions {
  /** Called once, after init() has taken the OAuth error out of the URL (the app passes getSupabase). */
  client: () => SupabaseClient
  /** Project URL and publishable key, for the /auth/v1/settings canary. */
  url: string
  key: string
}

const CLOSED: Capabilities = { google: false, signUpOpen: false }
const RETURN_PARAMS = ['error', 'error_code', 'error_description']
// Auth answers these when the stored session no longer belongs to a live user or session.
const GONE_CODES = ['user_not_found', 'session_not_found', 'bad_jwt']

const isGone = (e: SupabaseAuthError) =>
  isAuthSessionMissingError(e) || e.status === 401 || e.status === 403 || GONE_CODES.includes(e.code ?? '')

function toSession(u: User): Session {
  const meta = u.user_metadata ?? {}
  const name = [meta.name, meta.full_name].find((v): v is string => typeof v === 'string' && v.trim() !== '')
  return { userId: u.id, email: u.email ?? '', name: name?.trim() ?? null, verified: u.email_confirmed_at != null }
}

/** Takes the error Google or Auth left in the query or the fragment of the return URL, and removes it from the URL. */
function takeReturnError(): AuthErrorCode | null {
  if (typeof location === 'undefined') return null
  const url = new URL(location.href)
  const hash = new URLSearchParams(url.hash.slice(1))
  const [error, code, description] = RETURN_PARAMS.map((n) => url.searchParams.get(n) ?? hash.get(n))
  if (error === null && code === null && description === null) return null
  for (const n of RETURN_PARAMS) {
    url.searchParams.delete(n)
    hash.delete(n)
  }
  url.hash = hash.toString()
  history.replaceState(history.state, '', url.pathname + url.search + url.hash)
  // Closed sign-up (also refused on a first Google login) has its own message; anything else reads as cancelled.
  const closed = toAuthError({ code: code ?? undefined, message: description ?? '' }).code === 'registro-cerrado'
  return closed ? 'registro-cerrado' : 'google-cancelado'
}

export function createSupabaseAuth(opts: SupabaseAuthOptions): AuthGateway {
  let client: SupabaseClient | undefined
  let returnError: AuthErrorCode | null = null
  // Access token of the account the recovery link was redeemed for. setPassword uses it, never the
  // shared session: another tab may sign in as someone else between both steps.
  let recoveryToken: string | null = null

  // The OAuth error is read before the client exists: its URL detection would otherwise consume it.
  const auth = () => {
    if (!client) {
      returnError = takeReturnError()
      client = opts.client()
    }
    return client.auth
  }
  // Local scope clears this device first, so it never depends on the network; it also revokes this session.
  const dropSession = () => auth().signOut({ scope: 'local' })
  const done = (session: Session | null) => {
    const r = returnError
    returnError = null
    return { session, returnError: r }
  }
  const redeem = async (token_hash: string, type: 'email' | 'recovery') => {
    const { data, error } = await auth().verifyOtp({ token_hash, type })
    if (error) throw toAuthError(error)
    if (!data.user) throw new AuthError('desconocido')
    if (type === 'recovery') recoveryToken = data.session?.access_token ?? null
    return toSession(data.user)
  }

  return {
    async init() {
      const a = auth()
      // Resolves once the client has finished the PKCE exchange of a Google return.
      const { data, error } = await a.getSession()
      if (error && isAuthRetryableFetchError(error)) throw new AuthError('red')
      if (!data.session) return done(null)
      // Fresh from the server: the stored user may be stale (deleted, unconfirmed).
      const { data: fresh, error: userError } = await a.getUser()
      if (userError) {
        if (!isGone(userError)) throw new AuthError('red')
        await dropSession()
        return done(null)
      }
      return done(toSession(fresh.user))
    },

    onChange(cb) {
      // Synchronous on purpose: awaiting a Supabase call inside this callback can block the client.
      const { data } = auth().onAuthStateChange((_event, s) => cb(s ? toSession(s.user) : null))
      return () => data.subscription.unsubscribe()
    },

    async capabilities() {
      try {
        const res = await fetch(`${opts.url}/auth/v1/settings`, { headers: { apikey: opts.key } })
        if (res.status !== 200) return CLOSED
        const s = (await res.json()) as { external?: { google?: unknown }; disable_signup?: unknown; mailer_autoconfirm?: unknown } | null
        const google = s?.external?.google
        if (typeof google !== 'boolean' || typeof s?.disable_signup !== 'boolean' || typeof s.mailer_autoconfirm !== 'boolean') return CLOSED
        return { google: google === true, signUpOpen: s.disable_signup === false && s.mailer_autoconfirm === false }
      } catch {
        return CLOSED
      }
    },

    async signUp(email, password, name) {
      const { data, error } = await auth().signUp({ email, password, options: { data: { name: name.trim() } } })
      if (error) throw toAuthError(error)
      // A session here means "Confirm email" is off: never let that account in.
      if (data.session) {
        await dropSession()
        throw new AuthError('registro-cerrado')
      }
    },

    async signIn(email, password) {
      const { data, error } = await auth().signInWithPassword({ email, password })
      if (error) throw toAuthError(error)
      return toSession(data.user)
    },

    async signInWithGoogle() {
      const { error } = await auth().signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/acceso` } })
      if (error) throw toAuthError(error)
    },

    async resendVerification(email) {
      const { error } = await auth().resend({ type: 'signup', email })
      if (error) throw toAuthError(error)
    },

    verifyEmail: (tokenHash) => redeem(tokenHash, 'email'),

    async requestPasswordReset(email) {
      // Auth answers the same whether the address exists or not.
      const { error } = await auth().resetPasswordForEmail(email)
      if (error) throw toAuthError(error)
    },

    async redeemRecovery(tokenHash) {
      await redeem(tokenHash, 'recovery')
    },

    async setPassword(newPassword) {
      if (!recoveryToken) throw new AuthError('enlace-vencido')
      const res = await fetch(`${opts.url}/auth/v1/user`, {
        method: 'PUT',
        headers: { apikey: opts.key, Authorization: `Bearer ${recoveryToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      }).catch((e: unknown) => {
        throw toAuthError(e)
      })
      const body = (await res.json().catch(() => ({}))) as Record<string, unknown>
      if (res.status === 401 || res.status === 403) throw new AuthError('enlace-vencido')
      if (!res.ok) throw toAuthError({ code: body.error_code ?? body.code, status: res.status, message: body.msg ?? body.message })
      recoveryToken = null
      return toSession(body as unknown as User)
    },

    async signOut() {
      await dropSession()
    },
  }
}
