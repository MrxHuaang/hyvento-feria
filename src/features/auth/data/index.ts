import { ConfigError, getEnv } from '../../../shared/lib/env.ts'
import type { AuthGateway } from '../domain/types.ts'
import { createMemoryAuth } from './memoryAuth.ts'

/** Picks the adapter from the environment. Throws ConfigError when called (never on import). */
export function createAuth(): AuthGateway {
  if (getEnv().backend === 'memoria') return createMemoryAuth()
  // T15 adds the Supabase adapter here.
  throw new ConfigError('El acceso con Supabase aún no está disponible en esta compilación.')
}

/** True when the memory backend is active (used for the "test data" strip). */
export function isMemoryBackend(): boolean {
  try {
    return getEnv().backend === 'memoria'
  } catch {
    return false
  }
}
