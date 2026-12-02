import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryAuth, type MemoryAuth } from '../data/memoryAuth.ts'
import { AuthError } from '../domain/types.ts'
import { AuthProvider } from './AuthProvider.tsx'
import { ResetPage } from './ResetPage.tsx'

const EMAIL = 'ana@correo.test'
const NEW_PASSWORD = 'otra-clave-nueva'

async function account(): Promise<MemoryAuth> {
  const auth = createMemoryAuth()
  await auth.signUp(EMAIL, 'clave-secreta-1', 'Ana')
  await auth.verifyEmail(new URL(auth.pendingLink(EMAIL)!, 'http://x').searchParams.get('token_hash')!)
  await auth.signOut()
  return auth
}

function open(auth: MemoryAuth, search: string) {
  window.history.replaceState(null, '', `/restablecer${search}`)
  render(
    <AuthProvider gateway={auth}>
      <ResetPage />
    </AuthProvider>,
  )
}

async function recoveryToken(auth: MemoryAuth): Promise<string> {
  await auth.requestPasswordReset(EMAIL)
  return new URL(auth.pendingLink(EMAIL)!, 'http://x').searchParams.get('token_hash')!
}

beforeEach(() => sessionStorage.clear())
afterEach(() => window.history.replaceState(null, '', '/'))

describe('ResetPage', () => {
  it('answers the same for an existing and an unknown email', async () => {
    const auth = await account()
    const ask = vi.spyOn(auth, 'requestPasswordReset')
    open(auth, '')
    const user = userEvent.setup()
    const field = await screen.findByLabelText('Correo')
    for (const email of ['nadie@correo.test', EMAIL]) {
      await user.clear(field)
      await user.type(field, email)
      await user.click(screen.getByRole('button', { name: 'Enviar enlace' }))
      await vi.waitFor(() => expect(ask).toHaveBeenLastCalledWith(email))
      expect(await screen.findByText('Si ese correo existe, te enviamos un enlace.')).toBeInTheDocument()
    }
    expect(ask).toHaveBeenCalledTimes(2)
  })

  it('redeems only on the button, then sets the password, signs in with it and goes to /app', async () => {
    const auth = await account()
    const token = await recoveryToken(auth)
    const redeem = vi.spyOn(auth, 'redeemRecovery')
    open(auth, `?token_hash=${token}&type=recovery`)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Continuar' }))
    const field = await screen.findByLabelText('Contraseña nueva')
    expect(redeem).toHaveBeenCalledTimes(1)
    expect(redeem).toHaveBeenCalledWith(token)
    expect(window.location.search).not.toContain('token_hash')
    expect(window.location.pathname).toBe('/restablecer')
    expect(field).toHaveAttribute('minlength', '8')
    expect(field).toHaveAttribute('autocomplete', 'new-password')
    await user.type(field, NEW_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
    await vi.waitFor(() => expect(window.location.pathname).toBe('/app'))
    await expect(auth.signIn(EMAIL, NEW_PASSWORD)).resolves.toMatchObject({ email: EMAIL })
  })

  it('does not redeem on load', async () => {
    const auth = await account()
    const token = await recoveryToken(auth)
    const redeem = vi.spyOn(auth, 'redeemRecovery')
    open(auth, `?token_hash=${token}&type=recovery`)
    expect(await screen.findByRole('button', { name: 'Continuar' })).toBeInTheDocument()
    expect(redeem).not.toHaveBeenCalled()
  })

  it('retries setPassword without redeeming again and stays until it succeeds', async () => {
    const auth = await account()
    const token = await recoveryToken(auth)
    const redeem = vi.spyOn(auth, 'redeemRecovery')
    const set = vi.spyOn(auth, 'setPassword').mockRejectedValueOnce(new AuthError('red'))
    open(auth, `?token_hash=${token}&type=recovery`)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Continuar' }))
    await user.type(await screen.findByLabelText('Contraseña nueva'), NEW_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/No pudimos conectar/)
    expect(window.location.pathname).toBe('/restablecer')
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
    await vi.waitFor(() => expect(window.location.pathname).toBe('/app'))
    expect(set).toHaveBeenCalledTimes(2)
    expect(redeem).toHaveBeenCalledTimes(1)
  })

  it('does not navigate to /app while setPassword is pending', async () => {
    const auth = await account()
    const token = await recoveryToken(auth)
    let finish!: () => void
    vi.spyOn(auth, 'setPassword').mockImplementation(() => new Promise((res) => (finish = () => res({ userId: 'u', email: EMAIL, name: null, verified: true }))))
    open(auth, `?token_hash=${token}&type=recovery`)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Continuar' }))
    await user.type(await screen.findByLabelText('Contraseña nueva'), NEW_PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'Guardar contraseña' })).toBeDisabled())
    expect(window.location.pathname).toBe('/restablecer')
    finish()
    await vi.waitFor(() => expect(window.location.pathname).toBe('/app'))
  })

  it('shows an invalid link for type=email and never redeems', async () => {
    const auth = await account()
    const redeem = vi.spyOn(auth, 'redeemRecovery')
    open(auth, '?token_hash=abc&type=email')
    expect(await screen.findByRole('heading', { name: 'Este enlace no es válido' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Continuar' })).not.toBeInTheDocument()
    expect(redeem).not.toHaveBeenCalled()
  })

  it('shows the expired state with the request form when the token was already used', async () => {
    const auth = await account()
    const token = await recoveryToken(auth)
    await auth.redeemRecovery(token)
    open(auth, `?token_hash=${token}&type=recovery`)
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar' }))
    expect(await screen.findByRole('heading', { name: 'Este enlace ya venció' })).toBeInTheDocument()
    expect(screen.getByLabelText('Correo')).toBeInTheDocument()
  })
})
