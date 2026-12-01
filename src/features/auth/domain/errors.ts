import { AuthError, type AuthErrorCode } from './types.ts'

const BY_CODE: Record<string, AuthErrorCode> = {
  invalid_credentials: 'credenciales',
  email_not_confirmed: 'sin-verificar',
  over_email_send_rate_limit: 'demasiados-intentos',
  over_request_rate_limit: 'demasiados-intentos',
  signup_disabled: 'registro-cerrado',
  weak_password: 'contrasena-debil',
  otp_expired: 'enlace-vencido',
  otp_disabled: 'enlace-invalido',
  access_denied: 'google-cancelado',
}

/** Translates a provider error (Supabase Auth shape: code, status, message) into an AuthError. */
export function toAuthError(err: unknown): AuthError {
  if (err instanceof AuthError) return err
  const e = (err ?? {}) as { code?: unknown; status?: unknown; message?: unknown; name?: unknown }
  const code = typeof e.code === 'string' ? e.code : ''
  const msg = typeof e.message === 'string' ? e.message.toLowerCase() : ''
  if (code in BY_CODE) return new AuthError(BY_CODE[code])
  if (err instanceof TypeError || e.name === 'AuthRetryableFetchError' || /failed to fetch|network/.test(msg)) return new AuthError('red')
  if (e.status === 429) return new AuthError('demasiados-intentos')
  if (/invalid login credentials/.test(msg)) return new AuthError('credenciales')
  if (/email not confirmed/.test(msg)) return new AuthError('sin-verificar')
  if (/signups? not allowed|signup is disabled/.test(msg)) return new AuthError('registro-cerrado')
  if (/password/.test(msg) && /(weak|at least|characters)/.test(msg)) return new AuthError('contrasena-debil')
  if (/expired/.test(msg)) return new AuthError('enlace-vencido')
  if (/invalid|not found/.test(msg) && /token|otp|link/.test(msg)) return new AuthError('enlace-invalido')
  return new AuthError('desconocido')
}

const MESSAGES: Record<AuthErrorCode, string> = {
  credenciales: 'Correo o contraseña incorrectos',
  'sin-verificar': 'Falta confirmar tu correo. Revisa tu bandeja.',
  'enlace-invalido': 'Este enlace no es válido',
  'enlace-vencido': 'Este enlace ya se usó o venció. Pide uno nuevo.',
  'demasiados-intentos': 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
  'contrasena-debil': 'La contraseña es muy débil. Usa al menos 8 caracteres.',
  'registro-cerrado': 'El registro no está disponible por ahora. Si ya tienes cuenta, ingresa.',
  'google-cancelado': 'No se completó el ingreso con Google',
  red: 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.',
  desconocido: 'Algo salió mal. Inténtalo de nuevo.',
}

export const messageFor = (code: AuthErrorCode): string => MESSAGES[code]
