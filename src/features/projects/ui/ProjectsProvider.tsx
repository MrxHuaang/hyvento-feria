import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import type { ProjectRepository } from '../domain/repository'

const ProjectsContext = createContext<ProjectRepository | null>(null)

export function ProjectsProvider({ repo, children }: { repo: ProjectRepository; children: ReactNode }) {
  return <ProjectsContext.Provider value={repo}>{children}</ProjectsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useProjects(): ProjectRepository {
  const repo = useContext(ProjectsContext)
  if (!repo) throw new Error('useProjects debe usarse dentro de ProjectsProvider')
  return repo
}
