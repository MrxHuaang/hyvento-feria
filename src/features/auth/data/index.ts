import { getEnv } from '../../../shared/lib/env.ts'
import { getSupabase } from '../../../shared/lib/supabase.ts'
import type { AuthGateway } from '../domain/types.ts'
import { createMemoryAuth } from './memoryAuth.ts'
import { createSupabaseAuth } from './supabaseAuth.ts'

/** Picks the adapter from the environment. Throws ConfigError when called (never on import). */
export function createAuth(): AuthGateway {
  const env = getEnv()
  if (env.backend === 'memoria') return createMemoryAuth()
  return createSupabaseAuth({ client: getSupabase, url: env.url, key: env.key })
}

/** True when the memory backend is active (used for the "test data" strip). */
export function isMemoryBackend(): boolean {
  try {
    return getEnv().backend === 'memoria'
  } catch {
    return false
  }
}
