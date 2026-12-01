import { describe, expect, it } from 'vitest'
import { ConfigError, readEnv } from './env.ts'

const prod = { dev: false, test: false }
const supa = { VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x' }

describe('readEnv', () => {
  it('returns supabase with url and key', () => {
    expect(readEnv(supa, prod)).toEqual({ backend: 'supabase', url: 'https://x.supabase.co', key: 'sb_publishable_x' })
  })
  it('rejects memory outside dev and tests', () => {
    expect(() => readEnv({ VITE_BACKEND: 'memoria' }, prod)).toThrow(ConfigError)
    expect(readEnv({ VITE_BACKEND: 'memoria' }, { dev: true, test: false })).toEqual({ backend: 'memoria' })
  })
  it('throws a readable error without variables in production', () => {
    expect(() => readEnv({}, prod)).toThrow(/Falta configurar VITE_SUPABASE_URL/)
    expect(() => readEnv({}, { dev: true, test: false })).toThrow(ConfigError)
  })
  it('defaults to memory under tests', () => {
    expect(readEnv({}, { dev: false, test: true })).toEqual({ backend: 'memoria' })
  })
  it('rejects unknown backends and malformed urls', () => {
    expect(() => readEnv({ VITE_BACKEND: 'otro' }, prod)).toThrow(ConfigError)
    expect(() => readEnv({ ...supa, VITE_SUPABASE_URL: 'x.supabase.co' }, prod)).toThrow(ConfigError)
  })
})
