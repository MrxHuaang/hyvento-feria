import { randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { ultimoCorreo } from '../../src/test/int/mailpit'
import { supabaseLocal } from '../../src/test/int/supabase'

// Requiere `npm run db:start`. La URL y la clave salen de SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY / SUPABASE_SECRET_KEY
// o, si faltan, de `npx supabase status -o env` (ver src/test/int/supabase.ts).
//
// Respuesta real de GET /auth/v1/settings (Supabase local, CLI 3.5.0):
//   { external: { email: true, google: false, apple: false, ... }, disable_signup: false,
//     mailer_autoconfirm: false, phone_autoconfirm: true, sms_provider: '', saml_enabled: false, ... }
// Campos que usa el canario: disable_signup, mailer_autoconfirm y external.google.

const { url, key, secret } = supabaseLocal()
const post = (ruta: string, cuerpo: object) =>
  fetch(`${url}/auth/v1${ruta}`, {
    method: 'POST',
    headers: { apikey: key, 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })

describe('Supabase local: correo de marca', () => {
  const email = `t07-${randomBytes(6).toString('hex')}@example.test`

  it('settings: registro abierto, sin autoconfirmar y sin Google', async () => {
    const s = await (await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })).json()
    expect(s.disable_signup).toBe(false)
    expect(s.mailer_autoconfirm).toBe(false)
    expect(s.external.google).toBe(false)
  })

  it('el registro no devuelve sesión y envía el correo de confirmación', async () => {
    const res = await post('/signup', { email, password: 'contrasena-segura-1' })
    expect(res.ok).toBe(true)
    expect((await res.json()).access_token).toBeUndefined()

    const correo = await ultimoCorreo(email)
    expect(correo.subject).toBe('Confirma tu correo en Hyvento')
    expect(correo.html).toContain('HYVENTO')
    expect(correo.link).toMatch(/^http:\/\/localhost:5173\/verificar\?token_hash=[^&]+&type=email$/)
  })

  it('la recuperación envía el correo con enlace a /restablecer', async () => {
    // El correo de recuperación solo se envía a cuentas confirmadas; se confirma por la API de administración.
    const admin = { apikey: secret, 'Content-Type': 'application/json' }
    const { users } = await (await fetch(`${url}/auth/v1/admin/users?per_page=200`, { headers: admin })).json()
    const id = users.find((u: { email: string }) => u.email === email).id
    await fetch(`${url}/auth/v1/admin/users/${id}`, { method: 'PUT', headers: admin, body: JSON.stringify({ email_confirm: true }) })

    expect((await post('/recover', { email })).ok).toBe(true)
    const correo = await recuperacion(email)
    expect(correo.subject).toBe('Restablece tu contraseña de Hyvento')
    expect(correo.link).toMatch(/^http:\/\/localhost:5173\/restablecer\?token_hash=[^&]+&type=recovery$/)
  })
})

async function recuperacion(to: string) {
  for (let i = 0; i < 20; i++) {
    const c = await ultimoCorreo(to)
    if (c.link.includes('type=recovery')) return c
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('no llegó el correo de recuperación')
}
