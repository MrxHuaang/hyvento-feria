import { AuthApiError, AuthRetryableFetchError, createClient, type SupabaseClient } from '@supabase/supabase-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSupabaseAuth } from './supabaseAuth.ts'

// The real adapter on a real supabase-js client; the network is a stubbed global fetch.
const URL_ = 'http://sb.test'
const KEY = 'sb_publishable_test'
const SETTINGS = { external: { email: true, google: true }, disable_signup: false, mailer_autoconfirm: false }
const USER = {
  id: 'u1',
  aud: 'authenticated',
  email: 'ana@correo.test',
  email_confirmed_at: '2026-01-01T00:00:00Z',
  user_metadata: { name: 'Ana' },
  app_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
}
const SESSION = { userId: 'u1', email: 'ana@correo.test', name: 'Ana', verified: true }

const fetchMock = vi.fn<typeof fetch>()
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const pathOf = (input: RequestInfo | URL) => new URL(input instanceof Request ? input.url : String(input)).pathname

function memoryStorage() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

let clients = 0
const adapter = () =>
  createSupabaseAuth({
    url: URL_,
    key: KEY,
    client: () =>
      createClient(URL_, KEY, {
        auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: false, storage: memoryStorage(), storageKey: `sb-test-${++clients}` },
      }),
  })

/** A client whose calls never resolve, except the ones a test overrides. */
function fakeClient(over: Record<string, unknown> = {}) {
  const never = () => new Promise(() => {})
  let emit: (event: string, session: unknown) => void = () => {}
  const unsubscribe = vi.fn()
  const auth = {
    getSession: never,
    getUser: never,
    signOut: vi.fn(never),
    onAuthStateChange: (cb: typeof emit) => {
      emit = cb
      return { data: { subscription: { unsubscribe } } }
    },
    ...over,
  }
  const gateway = createSupabaseAuth({ url: URL_, key: KEY, client: () => ({ auth }) as unknown as SupabaseClient })
  return { gateway, auth, unsubscribe, emit: (event: string, session: unknown) => emit(event, session) }
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  vi.unstubAllGlobals()
  history.replaceState(null, '', '/')
})

describe('supabaseAuth: sign-up canary', () => {
  it('opens sign-up only when both flags are strictly false, reading settings with the publishable key', async () => {
    fetchMock.mockResolvedValue(json(SETTINGS))
    expect(await adapter().capabilities()).toEqual({ google: true, signUpOpen: true })
    expect(String(fetchMock.mock.calls[0][0])).toBe(`${URL_}/auth/v1/settings`)
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ headers: { apikey: KEY } })
  })

  const { disable_signup: _d, ...noDisable } = SETTINGS
  const { mailer_autoconfirm: _m, ...noAutoconfirm } = SETTINGS
  const { external: _e, ...noExternal } = SETTINGS
  it.each<[string, () => Promise<Response>]>([
    ['mailer_autoconfirm true', async () => json({ ...SETTINGS, mailer_autoconfirm: true })],
    ['disable_signup true', async () => json({ ...SETTINGS, disable_signup: true })],
    ['status 500', async () => json(SETTINGS, 500)],
    ['network failure', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['a body that is not JSON', async () => new Response('<html>no</html>', { status: 200 })],
    ['no disable_signup', async () => json(noDisable)],
    ['no mailer_autoconfirm', async () => json(noAutoconfirm)],
    ['no external.google', async () => json(noExternal)],
  ])('%s closes sign-up without throwing', async (_name, respond) => {
    fetchMock.mockImplementation(respond)
    expect((await adapter().capabilities()).signUpOpen).toBe(false)
  })

  it('a sign-up that comes back with a session signs it out and throws registro-cerrado', async () => {
    fetchMock.mockImplementation(async (input) => {
      const path = pathOf(input)
      if (path === '/auth/v1/signup')
        return json({ access_token: 'at', refresh_token: 'rt', expires_in: 3600, token_type: 'bearer', user: USER })
      if (path === '/auth/v1/logout') return new Response(null, { status: 204 })
      throw new Error(`unexpected ${path}`)
    })
    const a = adapter()
    await expect(a.signUp('ana@correo.test', 'clave-segura-1', 'Ana')).rejects.toMatchObject({ code: 'registro-cerrado' })
    expect((await a.init()).session).toBeNull()
  })
})

describe('supabaseAuth: Google return', () => {
  beforeEach(() => {
    fetchMock.mockRejectedValue(new Error('no network expected'))
  })

  it.each([
    ['the query', '/acceso?error=access_denied&error_description=The+user+denied+access', 'google-cancelado'],
    ['the fragment', '/acceso#error=access_denied&error_description=The+user+denied+access', 'google-cancelado'],
    ['the fragment, sign-up closed', '/acceso#error=access_denied&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance', 'registro-cerrado'],
  ])('takes the error from %s once and cleans the URL', async (_where, url, code) => {
    history.replaceState(null, '', url)
    const a = adapter()
    expect(await a.init()).toEqual({ session: null, returnError: code })
    expect(location.pathname + location.search + location.hash).toBe('/acceso')
    expect(await a.init()).toEqual({ session: null, returnError: null })
  })

  it('keeps unrelated parameters', async () => {
    history.replaceState(null, '', '/acceso?x=1&error=access_denied#y=2')
    expect((await adapter().init()).returnError).toBe('google-cancelado')
    expect(location.search + location.hash).toBe('?x=1#y=2')
  })
})

describe('supabaseAuth: session', () => {
  it('onChange notifies in the same turn even when every client call hangs', () => {
    const f = fakeClient()
    const seen: unknown[] = []
    const off = f.gateway.onChange((s) => seen.push(s))
    f.emit('SIGNED_IN', { user: USER })
    expect(seen).toEqual([SESSION])
    f.emit('SIGNED_OUT', null)
    expect(seen).toEqual([SESSION, null])
    off()
    expect(f.unsubscribe).toHaveBeenCalled()
  })

  const stored = async () => ({ data: { session: { user: USER } }, error: null })
  it('init reads verified from getUser(), not from the stored user', async () => {
    const f = fakeClient({ getSession: stored, getUser: async () => ({ data: { user: { ...USER, email_confirmed_at: null } }, error: null }) })
    expect(await f.gateway.init()).toEqual({ session: { ...SESSION, verified: false }, returnError: null })
  })

  it('init drops the local session when Auth says the user is gone', async () => {
    const signOut = vi.fn(async () => ({ error: null }))
    const gone = new AuthApiError('User from sub claim in JWT does not exist', 403, 'user_not_found')
    const f = fakeClient({ getSession: stored, getUser: async () => ({ data: { user: null }, error: gone }), signOut })
    expect((await f.gateway.init()).session).toBeNull()
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' })
  })

  it('init rejects with red when getUser cannot reach Auth, keeping the session', async () => {
    const signOut = vi.fn()
    const down = new AuthRetryableFetchError('Failed to fetch', 0)
    const f = fakeClient({ getSession: stored, getUser: async () => ({ data: { user: null }, error: down }), signOut })
    await expect(f.gateway.init()).rejects.toMatchObject({ code: 'red' })
    expect(signOut).not.toHaveBeenCalled()
  })
})

describe('supabaseAuth: password recovery', () => {
  it('sets the password with the redeemed token, not with the session another tab may have replaced', async () => {
    const updateUser = vi.fn()
    const f = fakeClient({ verifyOtp: async () => ({ data: { user: USER, session: { access_token: 'tok-ana' } }, error: null }), updateUser })
    await f.gateway.redeemRecovery('hash')
    fetchMock.mockResolvedValue(json(USER))
    expect(await f.gateway.setPassword('nueva-clave-99')).toEqual(SESSION)
    expect(updateUser).not.toHaveBeenCalled()
    const [input, init] = fetchMock.mock.calls[0]
    expect(pathOf(input)).toBe('/auth/v1/user')
    expect(init).toMatchObject({ method: 'PUT', headers: { Authorization: 'Bearer tok-ana', apikey: KEY } })
    expect(JSON.parse(String(init?.body))).toEqual({ password: 'nueva-clave-99' })
  })

  it('maps the answers: expired token, weak password, no redeemed link', async () => {
    const f = fakeClient({ verifyOtp: async () => ({ data: { user: USER, session: { access_token: 't' } }, error: null }) })
    await expect(f.gateway.setPassword('nueva-clave-99')).rejects.toMatchObject({ code: 'enlace-vencido' })
    await f.gateway.redeemRecovery('hash')
    fetchMock.mockResolvedValueOnce(json({ error_code: 'weak_password', msg: 'weak' }, 422))
    await expect(f.gateway.setPassword('abc')).rejects.toMatchObject({ code: 'contrasena-debil' })
    fetchMock.mockResolvedValueOnce(json({ msg: 'expired' }, 401))
    await expect(f.gateway.setPassword('nueva-clave-99')).rejects.toMatchObject({ code: 'enlace-vencido' })
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await expect(f.gateway.setPassword('nueva-clave-99')).rejects.toMatchObject({ code: 'red' })
  })
})
