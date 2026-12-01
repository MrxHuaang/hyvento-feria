import { createClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import { ultimoCorreo } from '../../../test/int/mailpit'
import { supabaseLocal } from '../../../test/int/supabase'
import { randomEmail } from '../../../test/int/users'
import { createSupabaseAuth } from './supabaseAuth.ts'

// Requires `npm run db:start`. The real adapter against local Supabase and Mailpit. Node has no
// localStorage: each "browser" is a client with its own in-memory storage, PKCE as in production.

const { url, key, secret } = supabaseLocal()
const PW = 'contrasena-segura-1'
const NEW_PW = 'contrasena-nueva-2'

function browser(storage = new Map<string, string>()) {
  const client = () =>
    createClient(url, key, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storage: { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => void storage.set(k, v), removeItem: (k) => void storage.delete(k) },
      },
    })
  return { auth: createSupabaseAuth({ url, key, client }), storage }
}

/** token_hash of the latest email for `email` whose link goes to `path` (waits for it to arrive). */
async function tokenFrom(email: string, path: '/verificar' | '/restablecer'): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const { link } = await ultimoCorreo(email)
    if (link.includes(path)) return new URL(link).searchParams.get('token_hash') ?? ''
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Mailpit: no ${path} link for ${email}`)
}

async function verifiedUser(tag: string) {
  const email = randomEmail(tag)
  const b = browser()
  await b.auth.signUp(email, PW, 'Ana')
  const session = await b.auth.verifyEmail(await tokenFrom(email, '/verificar'))
  return { email, session, ...b }
}

describe('supabaseAuth against local Supabase', () => {
  it('capabilities: Google off, sign-up open', async () => {
    expect(await browser().auth.capabilities()).toEqual({ google: false, signUpOpen: true })
  })

  it('sign-up gives no session; verification does, once; init reads verified from getUser()', async () => {
    const email = randomEmail('t15')
    const a = browser()
    await a.auth.signUp(email, PW, 'Ana')
    expect((await a.auth.init()).session).toBeNull()
    await expect(a.auth.signIn(email, PW)).rejects.toMatchObject({ code: 'sin-verificar' })

    const token = await tokenFrom(email, '/verificar')
    expect(await a.auth.verifyEmail(token)).toMatchObject({ email, name: 'Ana', verified: true })

    // Stored session with a stale user: a new adapter on the same storage must ask the server.
    const [k, raw] = [...a.storage].find(([name]) => name.endsWith('-auth-token')) ?? []
    expect(k).toBeDefined()
    const stored = JSON.parse(raw ?? '{}')
    stored.user.email_confirmed_at = null
    a.storage.set(k ?? '', JSON.stringify(stored))
    expect(await browser(a.storage).auth.init()).toMatchObject({ session: { email, verified: true }, returnError: null })

    await expect(browser().auth.verifyEmail(token)).rejects.toMatchObject({ code: 'enlace-vencido' })
    await expect(browser().auth.signIn(email, 'otra-clave-123')).rejects.toMatchObject({ code: 'credenciales' })
  })

  it('the link works in another browser with no storage', async () => {
    const email = randomEmail('t15b')
    await browser().auth.signUp(email, PW, 'Bea')
    const other = browser()
    expect(await other.auth.verifyEmail(await tokenFrom(email, '/verificar'))).toMatchObject({ email, verified: true })
    expect((await other.auth.init()).session).toMatchObject({ email, verified: true })
  })

  it('recovery: redeem, a weak password, then a valid one without redeeming again', async () => {
    const { email } = await verifiedUser('t15r')
    await expect(browser().auth.requestPasswordReset(randomEmail('nadie'))).resolves.toBeUndefined()

    const b = browser()
    await b.auth.requestPasswordReset(email)
    await b.auth.redeemRecovery(await tokenFrom(email, '/restablecer'))
    await expect(b.auth.setPassword('abc')).rejects.toMatchObject({ code: 'contrasena-debil' })
    expect(await b.auth.setPassword(NEW_PW)).toMatchObject({ email, verified: true })

    await expect(browser().auth.signIn(email, PW)).rejects.toMatchObject({ code: 'credenciales' })
    expect(await browser().auth.signIn(email, NEW_PW)).toMatchObject({ email, verified: true })
  })

  it('init drops a stored session whose user no longer exists', async () => {
    const { session, storage } = await verifiedUser('t15d')
    const res = await fetch(`${url}/auth/v1/admin/users/${session.userId}`, { method: 'DELETE', headers: { apikey: secret } })
    expect(res.ok).toBe(true)
    expect((await browser(storage).auth.init()).session).toBeNull()
    expect([...storage.keys()].filter((name) => name.endsWith('-auth-token'))).toEqual([])
  })
})
