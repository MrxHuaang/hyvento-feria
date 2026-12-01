import { getEnv } from '../../../shared/lib/env'
import { getSupabase } from '../../../shared/lib/supabase'
import type { ProjectRepository } from '../domain/repository'
import { createMemoryProjects } from './memoryProjects'
import { createSupabaseProjects } from './supabaseProjects'

export function createProjects({ userId }: { userId: () => string | null }): ProjectRepository {
  return getEnv().backend === 'memoria' ? createMemoryProjects({ userId }) : createSupabaseProjects(getSupabase())
}
