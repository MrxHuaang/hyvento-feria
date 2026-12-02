// Port for persisting projects (plan.md §4.2, §5.2, §9.4). Pure TypeScript:
// no React, no Supabase. Adapters live in data/.
import type { Platform, Project, ProjectDoc } from './project'

export interface ProjectSummary {
  id: string
  name: string
  platform: Platform
  createdAt: string
  updatedAt: string
  whatsappAt: string | null
}

export interface ProjectRepository {
  /** Own projects without the document, newest `updatedAt` first. */
  list(): Promise<ProjectSummary[]>
  get(id: string): Promise<Project>
  create(doc: ProjectDoc): Promise<Project>
  /** Writes only if the stored `updatedAt` is still `baseUpdatedAt`; else 'conflicto'. Returns the new `updatedAt`. */
  save(id: string, doc: ProjectDoc, baseUpdatedAt: string): Promise<string>
  remove(id: string): Promise<void>
  /** Stamps `whatsappAt` (set by the adapter); never changes `updatedAt`. Returns it. */
  markWhatsapp(id: string): Promise<string>
}

export type ProjectErrorCode =
  | 'no-encontrado'
  | 'conflicto'
  | 'cupo'
  | 'invalido'
  | 'demasiado-grande'
  | 'red'
  | 'desconocido'

export class ProjectError extends Error {
  code: ProjectErrorCode
  constructor(code: ProjectErrorCode, message?: string) {
    super(message ?? messageForProject(code))
    this.name = 'ProjectError'
    this.code = code
  }
}

export function messageForProject(code: ProjectErrorCode): string {
  switch (code) {
    case 'no-encontrado': return 'No encontramos ese proyecto.'
    case 'conflicto': return 'Hay una versión guardada más reciente de este proyecto.'
    case 'cupo': return 'Llegaste al límite de 20 proyectos. Elimina uno para crear otro.'
    case 'invalido': return 'El proyecto tiene datos que no se pueden guardar.'
    case 'demasiado-grande': return 'El proyecto es demasiado grande para guardarlo.'
    case 'red': return 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.'
    case 'desconocido': return 'Algo salió mal. Inténtalo de nuevo.'
  }
}
