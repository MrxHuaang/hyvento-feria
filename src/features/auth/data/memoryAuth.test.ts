import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryAuth } from './memoryAuth.ts'

const PW = 'clave-secreta-1'
const tokenOf = (link: string | null) => new URL(link ?? '', 'http://x').searchParams.get('token_hash') ?? ''

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})

describe('memoryAuth', () => {
  it('starts without a session', async () => {
    expect(await createMemoryAuth().init()).toEqual({ session: null, returnError: null })
  })

  it('signUp leaves no session and sign-in waits for verification', async () => {
    const a = createMemoryAuth()
    await a.signUp('Ana@Correo.test', PW, 'Ana')
    expect((await a.init()).session).toBeNull()
    await expect(a.signIn('ana@correo.test', PW)).rejects.toMatchObject({ code: 'sin-verificar' })
    await expect(a.signIn('ana@correo.test', 'otra-clave-1')).rejects.toMatchObject({ code: 'credenciales' })
  })

  it('verifies once with the right token', async () => {
    const a = createMemoryAuth()
    await a.signUp('ana@correo.test', PW, 'Ana')
    const link = a.pendingLink('ana@correo.test')
    expect(link).toMatch(/^\/verificar\?token_hash=.+&type=email$/)
    const s = await a.verifyEmail(tokenOf(link))
    expect(s).toMatchObject({ email: 'ana@correo.test', verified: true })
    expect((await a.init()).session).toEqual(s)
    await expect(a.verifyEmail(tokenOf(link))).rejects.toMatchObject({ code: 'enlace-vencido' })
    await expect(a.verifyEmail('nada')).rejects.toMatchObject({ code: 'enlace-invalido' })
    expect(a.pendingLink('ana@correo.test')).toBeNull()
  })

  it('resend replaces the pending link', async () => {
    const a = createMemoryAuth()
    await a.signUp('ana@correo.test', PW, 'Ana')
    const first = a.pendingLink('ana@correo.test')
    await a.resendVerification('ana@correo.test')
    expect(a.pendingLink('ana@correo.test')).not.toBe(first)
    await expect(a.verifyEmail(tokenOf(first))).rejects.toMatchObject({ code: 'enlace-invalido' })
  })

  it('recovers a password in two steps', async () => {
    const a = createMemoryAuth()
    await a.signUp('ana@correo.test', PW, 'Ana')
    await a.verifyEmail(tokenOf(a.pendingLink('ana@correo.test')))
    await a.signOut()
    await a.requestPasswordReset('ana@correo.test')
    const link = a.pendingLink('ana@correo.test')
    expect(link).toMatch(/^\/restablecer\?token_hash=.+&type=recovery$/)
    await a.redeemRecovery(tokenOf(link))
    await expect(a.setPassword('corta')).rejects.toMatchObject({ code: 'contrasena-debil' })
    await a.setPassword('nueva-clave-99')
    await a.signOut()
    await expect(a.signIn('ana@correo.test', PW)).rejects.toMatchObject({ code: 'credenciales' })
    expect(await a.signIn('ana@correo.test', 'nueva-clave-99')).toMatchObject({ verified: true })
  })

  it('changes the password of the redeemed account even if another one signs in between', async () => {
    const a = createMemoryAuth()
    for (const e of ['ana@correo.test', 'bea@correo.test']) {
      await a.signUp(e, PW, e)
      await a.verifyEmail(tokenOf(a.pendingLink(e)))
    }
    await a.signOut()
    await a.requestPasswordReset('ana@correo.test')
    await a.redeemRecovery(tokenOf(a.pendingLink('ana@correo.test')))
    await a.signIn('bea@correo.test', PW) // another tab
    expect(await a.setPassword('nueva-clave-99')).toMatchObject({ email: 'ana@correo.test' })
    await a.signOut()
    expect(await a.signIn('bea@correo.test', PW)).toMatchObject({ email: 'bea@correo.test' })
    expect(await a.signIn('ana@correo.test', 'nueva-clave-99')).toMatchObject({ email: 'ana@correo.test' })
  })

  it('refuses setPassword without a redeemed recovery', async () => {
    const a = createMemoryAuth()
    await a.signInWithGoogle()
    await expect(a.setPassword('nueva-clave-99')).rejects.toMatchObject({ code: 'enlace-vencido' })
  })

  it('google and signOut', async () => {
    const a = createMemoryAuth()
    await a.signInWithGoogle()
    expect((await a.init()).session).toMatchObject({ email: 'google@memoria.test', verified: true })
    await a.signOut()
    expect((await a.init()).session).toBeNull()
  })

  it('onChange notifies synchronously and can unsubscribe', async () => {
    const a = createMemoryAuth()
    const cb = vi.fn()
    const off = a.onChange(cb)
    await a.signInWithGoogle()
    expect(cb).toHaveBeenLastCalledWith(expect.objectContaining({ verified: true }))
    await a.signOut()
    expect(cb).toHaveBeenLastCalledWith(null)
    off()
    await a.signInWithGoogle()
    expect(cb).toHaveBeenCalledTimes(2)
  })

  it('options: capabilities, returnError, network failure', async () => {
    const a = createMemoryAuth({ capabilities: { signUpOpen: false }, returnError: 'google-cancelado' })
    expect(await a.capabilities()).toEqual({ google: true, signUpOpen: false })
    expect((await a.init()).returnError).toBe('google-cancelado')
    await expect(a.signUp('x@y.test', PW, 'X')).rejects.toMatchObject({ code: 'registro-cerrado' })
    await expect(createMemoryAuth({ initFails: true }).init()).rejects.toMatchObject({ code: 'red' })
  })

  it('never writes passwords to browser storage', async () => {
    const a = createMemoryAuth()
    await a.signUp('ana@correo.test', PW, 'Ana')
    await a.verifyEmail(tokenOf(a.pendingLink('ana@correo.test')))
    await a.signOut()
    await a.signIn('ana@correo.test', PW)
    await a.requestPasswordReset('ana@correo.test')
    await a.redeemRecovery(tokenOf(a.pendingLink('ana@correo.test')))
    await a.setPassword('nueva-clave-99')
    const dump = JSON.stringify({ ...sessionStorage }) + JSON.stringify({ ...localStorage })
    expect(dump).not.toContain(PW)
    expect(dump).not.toContain('nueva-clave-99')
  })
})
