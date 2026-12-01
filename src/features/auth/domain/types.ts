export interface Session { userId: string; email: string; name: string | null; verified: boolean }
// verified = email_confirmed_at is not null
export interface Capabilities { google: boolean; signUpOpen: boolean }
export type AuthErrorCode =
  | 'credenciales' | 'sin-verificar' | 'enlace-invalido' | 'enlace-vencido'
  | 'demasiados-intentos' | 'contrasena-debil' | 'registro-cerrado'
  | 'google-cancelado' | 'red' | 'desconocido'
export interface Init { session: Session | null; returnError: AuthErrorCode | null }

export interface AuthGateway {
  init(): Promise<Init> // stored session, Google return and its error; rejects with 'red' if it could not check
  onChange(cb: (s: Session | null) => void): () => void
  capabilities(): Promise<Capabilities> // never rejects: when in doubt, everything closed
  signUp(email: string, password: string, name: string): Promise<void>
  signIn(email: string, password: string): Promise<Session>
  signInWithGoogle(): Promise<void> // fixed return to /acceso
  resendVerification(email: string): Promise<void>
  verifyEmail(tokenHash: string): Promise<Session>
  requestPasswordReset(email: string): Promise<void>
  redeemRecovery(tokenHash: string): Promise<void>
  setPassword(newPassword: string): Promise<Session>
  signOut(): Promise<void>
}

export class AuthError extends Error {
  code: AuthErrorCode
  constructor(code: AuthErrorCode) {
    super(code)
    this.name = 'AuthError'
    this.code = code
  }
}
