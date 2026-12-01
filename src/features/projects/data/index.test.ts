import { beforeEach, describe, expect, it, vi } from 'vitest'
import { newProject } from '../domain/project'

const env = vi.hoisted(() => ({ backend: 'memoria' as 'memoria' | 'supabase' }))
const sentinel = vi.hoisted(() => ({ repo: { marker: 'supabase' } }))
vi.mock('../../../shared/lib/env', () => ({ getEnv: () => ({ backend: env.backend }) }))
vi.mock('../../../shared/lib/supabase', () => ({ getSupabase: () => ({ fake: true }) }))
vi.mock('./supabaseProjects', () => ({ createSupabaseProjects: vi.fn(() => sentinel.repo) }))

import { createProjects } from './index'
import { createSupabaseProjects } from './supabaseProjects'

describe('createProjects', () => {
  beforeEach(() => vi.mocked(createSupabaseProjects).mockClear())

  it('uses the memory adapter when the backend is memoria', async () => {
    env.backend = 'memoria'
    const repo = createProjects({ userId: () => 'u1' })
    expect(createSupabaseProjects).not.toHaveBeenCalled()
    expect(repo).not.toBe(sentinel.repo)
    expect((await repo.create(newProject('web', 'X'))).id).toBeTruthy()
  })

  it('uses the Supabase adapter with the app client otherwise', () => {
    env.backend = 'supabase'
    expect(createProjects({ userId: () => 'u1' })).toBe(sentinel.repo)
    expect(createSupabaseProjects).toHaveBeenCalledWith({ fake: true })
  })
})
