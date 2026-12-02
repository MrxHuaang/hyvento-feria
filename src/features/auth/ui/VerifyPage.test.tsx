import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryAuth, type MemoryAuth } from '../data/memoryAuth.ts'
import { saveReturnTo, takeReturnTo } from '../domain/redirect.ts'
import { AuthProvider } from './AuthProvider.tsx'
import { VerifyPage } from './VerifyPage.tsx'

const UUID = '3f2b8c1e-5a4d-4e6f-9b0a-1c2d3e4f5a6b'

async function setup(search: (token: string) => string) {
  const auth: MemoryAuth = createMemoryAuth()
  await auth.signUp('ana@correo.test', 'clave-secreta-1', 'Ana')
  const token = new URL(auth.pendingLink('ana@correo.test')!, 'http://x').searchParams.get('token_hash')!
  window.history.replaceState(null, '', `/verificar${search(token)}`)
  const verify = vi.spyOn(auth, 'verifyEmail')
  render(
    <AuthProvider gateway={auth}>
      <VerifyPage />
    </AuthProvider>,
  )
  return { auth, token, verify }
}

beforeEach(() => sessionStorage.clear())
afterEach(() => window.history.replaceState(null, '', '/'))

describe('VerifyPage', () => {
  it('redeems once, only on the button press, then goes to /app without the token in the URL', async () => {
    const { token, verify } = await setup((t) => `?token_hash=${t}&type=email`)
    const btn = await screen.findByRole('button', { name: 'Confirmar mi correo' })
    expect(verify).not.toHaveBeenCalled()
    const user = userEvent.setup()
    await user.dblClick(btn)
    await vi.waitFor(() => expect(window.location.pathname).toBe('/app'))
    expect(verify).toHaveBeenCalledTimes(1)
    expect(verify).toHaveBeenCalledWith(token)
    expect(window.location.search).not.toContain('token_hash')
  })

  it('goes to the saved destination once, and /app when there is none', async () => {
    saveReturnTo(`/app/p/${UUID}`, window.location.origin)
    const first = await setup((t) => `?token_hash=${t}&type=email`)
    await userEvent.click(await screen.findByRole('button', { name: 'Confirmar mi correo' }))
    await vi.waitFor(() => expect(window.location.pathname).toBe(`/app/p/${UUID}`))
    expect(first.verify).toHaveBeenCalledTimes(1)
    expect(takeReturnTo(window.location.origin)).toBe('/app')
  })

  it('shows the expired state with a neutral resend when the token was already used', async () => {
    const { auth, token } = await setup((t) => `?token_hash=${t}&type=email`)
    await auth.verifyEmail(token) // spent elsewhere
    const resend = vi.spyOn(auth, 'resendVerification')
    await userEvent.click(await screen.findByRole('button', { name: 'Confirmar mi correo' }))
    expect(await screen.findByRole('heading', { name: 'Este enlace ya venció' })).toBeInTheDocument()
    expect(window.location.search).not.toContain('token_hash')
    await userEvent.type(screen.getByLabelText('Correo'), 'otra@correo.test')
    await userEvent.click(screen.getByRole('button', { name: 'Pedir otro enlace' }))
    expect(resend).toHaveBeenCalledWith('otra@correo.test')
    expect(await screen.findByText('Si ese correo existe, te enviamos un enlace nuevo.')).toBeInTheDocument()
  })

  it.each([
    ['no token', () => '?type=email'],
    ['type=recovery', (t: string) => `?token_hash=${t}&type=recovery`],
    ['no type', (t: string) => `?token_hash=${t}`],
  ])('shows an invalid link and never redeems (%s)', async (_n, search) => {
    const { verify } = await setup(search)
    expect(await screen.findByRole('heading', { name: 'Este enlace no es válido' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirmar mi correo' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ingresar/ })).toHaveAttribute('href', '/acceso')
    expect(verify).not.toHaveBeenCalled()
  })

  it('shows a translated alert on a network error and lets the user retry', async () => {
    const { auth, verify } = await setup((t) => `?token_hash=${t}&type=email`)
    verify.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const btn = await screen.findByRole('button', { name: 'Confirmar mi correo' })
    await userEvent.click(btn)
    expect(await screen.findByRole('alert')).toHaveTextContent(/No pudimos conectar/)
    verify.mockRestore()
    expect(auth).toBeDefined()
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar mi correo' }))
    await vi.waitFor(() => expect(window.location.pathname).toBe('/app'))
  })
})
