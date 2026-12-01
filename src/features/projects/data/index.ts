import type { ProjectRepository } from '../domain/repository'
import { createMemoryProjects } from './memoryProjects'

// T24 will pick the adapter by environment without changing this signature.
export function createProjects({ userId }: { userId: () => string | null }): ProjectRepository {
  return createMemoryProjects({ userId })
}
