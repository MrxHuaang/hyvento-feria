import { execSync } from 'node:child_process'

// Configuración de Supabase local. Prioridad: SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY / SUPABASE_SECRET_KEY;
// si faltan, se lee `npx supabase status -o env` (una vez, en caché).
let cache: { url: string; key: string; secret: string } | undefined

export function supabaseLocal() {
  if (cache) return cache
  let url = process.env.SUPABASE_URL
  let key = process.env.SUPABASE_PUBLISHABLE_KEY
  let secret = process.env.SUPABASE_SECRET_KEY
  if (!url || !key || !secret) {
    const env = execSync('npx supabase status -o env', { encoding: 'utf8' })
    const v = (n: string) => env.match(new RegExp(`^${n}="?([^"\r\n]*)"?`, 'm'))?.[1]
    url ||= v('API_URL')
    key ||= v('PUBLISHABLE_KEY') ?? v('ANON_KEY')
    secret ||= v('SECRET_KEY') ?? v('SERVICE_ROLE_KEY')
  }
  if (!url || !key || !secret) throw new Error('Supabase local no responde: ejecuta npm run db:start')
  return (cache = { url, key, secret })
}
