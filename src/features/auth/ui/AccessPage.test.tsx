import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { Router, useLocation } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { createMemoryAuth, type MemoryAuthOptions } from '../data/memoryAuth.ts'
import { GOOGLE_KEY, saveReturnTo, takeReturnTo } from '../domain/redirect.ts'
import { AccessPage } from './AccessPage.tsx'
import { AuthProvider } from './AuthProvider.tsx'

const UUID = '123e4567-e89b-42d3-a456-426614174000'

function Where() {
  const [path] = useLocation()
  return <output data-testid="where">{path}</output>
}

function mount(opts: MemoryAuthOptions = {}, searchPath = '', auth = createMemoryAuth(opts)) {
  const { hook, searchHook } = memoryLocation({ path: '/acceso', searchPath })
  render(
    <Router hook={hook} searchHook={searchHook}>
      <AuthProvider gateway={auth}>
        <AccessPage />
        <Where />
      </AuthProvider>
    </Router>,
  )
  return auth
}

async function verifiedAuth() {
  const auth = createMemoryAuth()
  await auth.signUp('ana@correo.test', 'clave-secreta-1', 'Ana')
  const token = new URLSearchParams(auth.pendingLink('ana@correo.test')!.split('?')[1]).get('token_hash')!
  await auth.verifyEmail(token)
  return auth
}

async function signUpWith(user: ReturnType<typeof userEvent.setup>, password = 'clave-secreta-1') {
  await user.click(await screen.findByRole('tab', { name: 'Crear cuenta' }))
  await user.type(screen.getByLabelText('Nombre'), 'Ana')
  await user.type(screen.getByLabelText('Correo'), 'ana@correo.test')
  await user.type(screen.getByLabelText(/^Contraseña/), password)
  await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))
}

afterEach(() => sessionStorage.clear())

describe('AccessPage', () => {
  it('signs up and shows the pending screen with the typed email', async () => {
    const user = userEvent.setup()
    mount()
    await signUpWith(user)
    expect(await screen.findByRole('heading', { name: 'Revisa tu correo' })).toBeInTheDocument()
    expect(screen.getByText('ana@correo.test')).toBeInTheDocument()
  })

  it('does not submit a 7 character password', async () => {
    const user = userEvent.setup()
    const auth = mount()
    let calls = 0
    const signUp = auth.signUp
    auth.signUp = (...a) => (calls++, signUp(...a))
    await signUpWith(user, '1234567')
    const password = screen.getByLabelText<HTMLInputElement>(/^Contraseña/)
    expect(password).toHaveAttribute('minlength', '8')
    expect(await screen.findByRole('alert')).toHaveTextContent('La contraseña es muy débil')
    expect(calls).toBe(0)
  })

  it('links to /privacidad from the sign-up tab', async () => {
    const user = userEvent.setup()
    mount()
    await user.click(await screen.findByRole('tab', { name: 'Crear cuenta' }))
    expect(screen.getByText(/Al crear tu cuenta aceptas el/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'tratamiento de tus datos' })).toHaveAttribute('href', '/privacidad')
  })

  it('shows an alert for wrong credentials', async () => {
    const user = userEvent.setup()
    mount()
    await user.type(await screen.findByLabelText('Correo'), 'nadie@correo.test')
    await user.type(screen.getByLabelText('Contraseña'), 'clave-secreta-1')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos')
  })

  it('shows the pending screen when signing in without verifying', async () => {
    const user = userEvent.setup()
    const auth = createMemoryAuth()
    await auth.signUp('ana@correo.test', 'clave-secreta-1', 'Ana')
    mount({}, '', auth)
    await user.type(await screen.findByLabelText('Correo'), 'ana@correo.test')
    await user.type(screen.getByLabelText('Contraseña'), 'clave-secreta-1')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))
    expect(await screen.findByRole('heading', { name: 'Revisa tu correo' })).toBeInTheDocument()
    expect(screen.getByText('ana@correo.test')).toBeInTheDocument()
  })

  it('links the forgotten password to /restablecer', async () => {
    mount()
    expect(await screen.findByRole('link', { name: 'Olvidé mi contraseña' })).toHaveAttribute('href', '/restablecer')
  })

  it('uses the right autocomplete and tab roles', async () => {
    const user = userEvent.setup()
    mount()
    expect(await screen.findByLabelText('Correo')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Contraseña')).toHaveAttribute('autocomplete', 'current-password')
    expect(screen.getByRole('tab', { name: 'Ingresar' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toBeInTheDocument()
    await user.click(screen.getByRole('tab', { name: 'Crear cuenta' }))
    expect(screen.getByLabelText(/^Contraseña/)).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('autocomplete', 'name')
  })

  it('walks the fields with Tab in order', async () => {
    const user = userEvent.setup()
    mount({ capabilities: { google: false } })
    const email = await screen.findByLabelText('Correo')
    await user.click(screen.getByRole('tab', { name: 'Ingresar' }))
    await user.tab()
    expect(email).toHaveFocus()
    await user.tab()
    expect(screen.getByLabelText('Contraseña')).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Ingresar' })).toHaveFocus()
  })

  it('hides the Google button when google is off', async () => {
    mount({ capabilities: { google: false } })
    await screen.findByLabelText('Correo')
    expect(screen.queryByRole('button', { name: 'Continuar con Google' })).not.toBeInTheDocument()
  })

  it('shows the Google button when google is on', async () => {
    mount()
    expect(await screen.findByRole('button', { name: 'Continuar con Google' })).toBeInTheDocument()
  })

  it('hides the sign-up form and explains when sign-up is closed', async () => {
    const user = userEvent.setup()
    mount({ capabilities: { signUpOpen: false } })
    await user.click(await screen.findByRole('tab', { name: 'Crear cuenta' }))
    expect(await screen.findByText('El registro no está disponible por ahora. Si ya tienes cuenta, ingresa.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument()
  })

  it('navigates to the validated destination with a verified session', async () => {
    mount({}, `volver=/app/p/${UUID}`, await verifiedAuth())
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(`/app/p/${UUID}`))
  })

  it('falls back to /app for a foreign destination', async () => {
    mount({}, 'volver=//malo.test', await verifiedAuth())
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(/^\/app$/))
  })

  it('shows the Google error and allows retrying', async () => {
    const user = userEvent.setup()
    mount({ returnError: 'google-cancelado' })
    expect(await screen.findByRole('alert')).toHaveTextContent('No se completó el ingreso con Google')
    await user.click(screen.getByRole('button', { name: 'Continuar con Google' }))
    await waitFor(() => expect(screen.queryByText('No se completó el ingreso con Google')).not.toBeInTheDocument())
  })

  it('shows the closed notice for a registro-cerrado return error', async () => {
    mount({ returnError: 'registro-cerrado' })
    expect(await screen.findByRole('alert')).toHaveTextContent('El registro no está disponible por ahora. Si ya tienes cuenta, ingresa.')
  })

  it('saves the destination when signing up', async () => {
    const user = userEvent.setup()
    mount({}, `volver=/app/p/${UUID}`)
    await signUpWith(user)
    await screen.findByRole('heading', { name: 'Revisa tu correo' })
    expect(takeReturnTo(window.location.origin)).toBe(`/app/p/${UUID}`)
  })

  it('Google: saves the destination before leaving and the return to the fixed /acceso takes it once', async () => {
    const leaving = createMemoryAuth()
    leaving.signInWithGoogle = async () => {} // the browser leaves for Google here
    const user = userEvent.setup()
    mount({}, `volver=/app/p/${UUID}`, leaving)
    await user.click(await screen.findByRole('button', { name: 'Continuar con Google' }))
    expect(sessionStorage.getItem(GOOGLE_KEY)).toBe(`/app/p/${UUID}`)
  })

  it('Google: back at /acceso without volver, goes to the saved destination and consumes it', async () => {
    const auth = await verifiedAuth() // the session Google left
    saveReturnTo(`/app/p/${UUID}`, window.location.origin, undefined, GOOGLE_KEY)
    mount({}, '', auth)
    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent(`/app/p/${UUID}`))
    expect(sessionStorage.getItem(GOOGLE_KEY)).toBeNull()
    expect(takeReturnTo(window.location.origin)).toBe('/app') // the email destination is a different one
  })
})
