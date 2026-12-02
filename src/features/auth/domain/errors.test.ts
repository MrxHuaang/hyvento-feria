import { describe, expect, it } from 'vitest'
import { messageFor, toAuthError } from './errors.ts'

describe('toAuthError', () => {
  it.each([
    [{ code: 'invalid_credentials', status: 400 }, 'credenciales'],
    [{ message: 'Invalid login credentials' }, 'credenciales'],
    [{ code: 'email_not_confirmed' }, 'sin-verificar'],
    [{ code: 'over_email_send_rate_limit', status: 429 }, 'demasiados-intentos'],
    [{ status: 429 }, 'demasiados-intentos'],
    [{ code: 'signup_disabled' }, 'registro-cerrado'],
    [{ code: 'weak_password' }, 'contrasena-debil'],
    [{ code: 'otp_expired' }, 'enlace-vencido'],
    [new TypeError('Failed to fetch'), 'red'],
    [{ name: 'AuthRetryableFetchError', status: 0 }, 'red'],
    [new Error('boom'), 'desconocido'],
    [undefined, 'desconocido'],
  ])('%j -> %s', (input, code) => {
    expect(toAuthError(input).code).toBe(code)
  })
  it('does not reveal accounts', () => {
    expect(messageFor('credenciales')).toBe('Correo o contraseña incorrectos')
  })
})
