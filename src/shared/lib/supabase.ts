import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { ConfigError, getEnv } from './env.ts'

export type { SupabaseClient }

let client: SupabaseClient | undefined

/** The app's single Supabase client, created on first use. Throws ConfigError without Supabase variables. */
export function getSupabase(): SupabaseClient {
  if (client) return client
  const env = getEnv()
  if (env.backend !== 'supabase') throw new ConfigError('El backend activo no es Supabase.')
  client = createClient(env.url, env.key, { auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true } })
  return client
}
