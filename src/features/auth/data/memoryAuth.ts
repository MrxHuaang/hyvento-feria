import { AuthError, type AuthErrorCode, type AuthGateway, type Capabilities, type Session } from '../domain/types.ts'

// Fake backend for local work and tests. Users and passwords live only in this instance's memory;
// the session (never the password) goes to sessionStorage.

const SESSION_KEY = 'hyvento:memory-session'
const GOOGLE_EMAIL = 'google@memoria.test'

export interface MemoryAuthOptions {
  capabilities?: Partial<Capabilities>
  /** Error that init() reports as if it came back from Google. */
  returnError?: AuthErrorCode
  /** Makes init() reject with 'red'. */
  initFails?: boolean
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
}

export interface MemoryAuth extends AuthGateway {
  /** The pending "email" for an address, as a link to show on screen. */
  pendingLink(email: string): string | null
}

interface User { id: string; email: string; name: string | null; password: string | null; verified: boolean }
interface Token { email: string; kind: 'email' | 'recovery'; used: boolean }

const norm = (email: string) => email.trim().toLowerCase()

export function createMemoryAuth(opts: MemoryAuthOptions = {}): MemoryAuth {
  const store = opts.storage ?? globalThis.sessionStorage
  const users = new Map<string, User>()
  const tokens = new Map<string, Token>()
  const listeners = new Set<(s: Session | null) => void>()
  let recovered: User | null = null // the account setPassword changes, whatever the session says later

  const toSession = (u: User): Session => ({ userId: u.id, email: u.email, name: u.name, verified: u.verified })
  const readSession = (): Session | null => {
    try {
      const raw = store.getItem(SESSION_KEY)
      return raw ? (JSON.parse(raw) as Session) : null
    } catch {
      return null
    }
  }
  const setSession = (s: Session | null) => {
    try {
      if (s) store.setItem(SESSION_KEY, JSON.stringify(s))
      else store.removeItem(SESSION_KEY)
    } catch {
      /* storage unavailable: the session lives only until reload anyway */
    }
    listeners.forEach((cb) => cb(s))
  }
  const issue = (email: string, kind: Token['kind']) => {
    for (const [t, v] of tokens) if (v.email === email && v.kind === kind) tokens.delete(t)
    tokens.set(crypto.randomUUID(), { email, kind, used: false })
  }
  const redeem = (tokenHash: string): User => {
    const t = tokens.get(tokenHash)
    if (!t) throw new AuthError('enlace-invalido')
    if (t.used) throw new AuthError('enlace-vencido')
    const user = users.get(t.email)
    if (!user) throw new AuthError('enlace-invalido')
    t.used = true
    user.verified = true // the type is not checked: both prove control of the mailbox (plan 7.5)
    const s = toSession(user)
    setSession(s)
    return user
  }

  return {
    async init() {
      if (opts.initFails) throw new AuthError('red')
      return { session: readSession(), returnError: opts.returnError ?? null }
    },
    onChange(cb) {
      listeners.add(cb)
      return () => void listeners.delete(cb)
    },
    async capabilities() {
      return { google: true, signUpOpen: true, ...opts.capabilities }
    },
    async signUp(email, password, name) {
      if (opts.capabilities?.signUpOpen === false) throw new AuthError('registro-cerrado')
      if (password.length < 8) throw new AuthError('contrasena-debil')
      const key = norm(email)
      // an existing address is silent: the screen never reveals accounts
      if (!users.has(key)) {
        users.set(key, { id: crypto.randomUUID(), email: key, name: name.trim() || null, password, verified: false })
        issue(key, 'email')
      }
    },
    async signIn(email, password) {
      const user = users.get(norm(email))
      if (!user || user.password === null || user.password !== password) throw new AuthError('credenciales')
      if (!user.verified) throw new AuthError('sin-verificar')
      const s = toSession(user)
      setSession(s)
      return s
    },
    async signInWithGoogle() {
      let user = users.get(GOOGLE_EMAIL)
      if (!user) {
        user = { id: crypto.randomUUID(), email: GOOGLE_EMAIL, name: 'Usuario Google', password: null, verified: true }
        users.set(GOOGLE_EMAIL, user)
      }
      setSession(toSession(user))
    },
    async resendVerification(email) {
      const key = norm(email)
      if (users.get(key)?.verified === false) issue(key, 'email')
    },
    async verifyEmail(tokenHash) {
      return toSession(redeem(tokenHash))
    },
    async requestPasswordReset(email) {
      const key = norm(email)
      if (users.has(key)) issue(key, 'recovery')
    },
    async redeemRecovery(tokenHash) {
      recovered = redeem(tokenHash)
    },
    async setPassword(newPassword) {
      const user = recovered
      if (!user) throw new AuthError('enlace-vencido')
      if (newPassword.length < 8) throw new AuthError('contrasena-debil')
      user.password = newPassword
      recovered = null
      return toSession(user)
    },
    async signOut() {
      setSession(null)
    },
    pendingLink(email) {
      const key = norm(email)
      for (const [t, v] of tokens) {
        if (v.email !== key || v.used) continue
        return v.kind === 'email' ? `/verificar?token_hash=${t}&type=email` : `/restablecer?token_hash=${t}&type=recovery`
      }
      return null
    },
  }
}
