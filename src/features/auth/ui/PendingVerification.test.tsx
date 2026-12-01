import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryAuth } from '../data/memoryAuth.ts'
import { AuthProvider } from './AuthProvider.tsx'
import { PendingVerification } from './PendingVerification.tsx'

afterEach(() => vi.useRealTimers())

describe('PendingVerification', () => {
  it('shows the email, locks resend for 60 s and shows the memory link', async () => {
    vi.useFakeTimers()
    const auth = createMemoryAuth()
    await auth.signUp('ana@correo.test', 'clave-secreta-1', 'Ana')
    const resend = vi.spyOn(auth, 'resendVerification')
    render(
      <AuthProvider gateway={auth}>
        <PendingVerification email="ana@correo.test" />
      </AuthProvider>,
    )
    await act(async () => {}) // init() settles
    expect(screen.getByText('ana@correo.test')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /modo memoria/ })).toHaveAttribute('href', expect.stringMatching(/^\/verificar\?token_hash=/))

    const btn = screen.getByRole('button', { name: 'Reenviar' })
    expect(btn).toBeEnabled()
    await act(async () => {
      fireEvent.click(btn)
    })
    expect(resend).toHaveBeenCalledWith('ana@correo.test')
    expect(screen.getByRole('button', { name: /Reenviar \(60 s\)/ })).toBeDisabled()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(59_000)
    })
    expect(screen.getByRole('button', { name: /Reenviar \(1 s\)/ })).toBeDisabled()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expect(screen.getByRole('button', { name: 'Reenviar' })).toBeEnabled()
  })

  it('shows a translated error when resend fails', async () => {
    const auth = createMemoryAuth()
    vi.spyOn(auth, 'resendVerification').mockRejectedValue(new TypeError('Failed to fetch'))
    render(
      <AuthProvider gateway={auth}>
        <PendingVerification email="ana@correo.test" />
      </AuthProvider>,
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Reenviar' }))
    expect(await screen.findByText(/No pudimos conectar/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reenviar' })).toBeEnabled()
  })
})
