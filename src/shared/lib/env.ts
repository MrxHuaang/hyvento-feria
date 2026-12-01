// Reads and validates the build-time variables. Only the app imports this file, never the landing.
export class ConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigError'
  }
}

export type Env = { backend: 'memoria' } | { backend: 'supabase'; url: string; key: string }

type Vars = Record<string, string | undefined>

/**
 * Pure: `dev` and `test` say where we run. Under tests (Vitest) with no VITE_BACKEND the default is
 * `memoria`, so UI tests work without variables; everywhere else the default is `supabase`.
 * The memory backend exists only with DEV or tests.
 */
export function readEnv(vars: Vars, ctx: { dev: boolean; test: boolean }): Env {
  const backend = vars.VITE_BACKEND?.trim() || (ctx.test ? 'memoria' : 'supabase')
  if (backend === 'memoria') {
    if (!ctx.dev && !ctx.test) throw new ConfigError('El modo memoria solo existe en desarrollo y pruebas. Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY.')
    return { backend }
  }
  if (backend !== 'supabase') throw new ConfigError('VITE_BACKEND debe ser «supabase» o «memoria».')
  const url = vars.VITE_SUPABASE_URL?.trim()
  const key = vars.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!url || !key) throw new ConfigError('Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY.')
  if (!/^https?:\/\//.test(url)) throw new ConfigError('VITE_SUPABASE_URL debe empezar por http:// o https://.')
  return { backend, url, key }
}

export const getEnv = (): Env => readEnv(import.meta.env, { dev: import.meta.env.DEV, test: import.meta.env.MODE === 'test' })
