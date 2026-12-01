// In-memory adapter (sessionStorage, fictitious data) with the same rules as the database.
// Identity is injected: this file must not import auth, env or supabase.
import { fitsToSave, newId, parseProject } from '../domain/project'
import type { Project, ProjectDoc } from '../domain/project'
import { ProjectError } from '../domain/repository'
import type { ProjectRepository, ProjectSummary } from '../domain/repository'

const QUOTA = 20
let seq = 0

// `updatedAt` is opaque. ISO millis plus a 3-digit counter standing in for micros,
// so two saves in the same millisecond still differ and sort in order.
function stamp(): string {
  seq = (seq + 1) % 1000
  return `${new Date().toISOString().slice(0, -1)}${String(seq).padStart(3, '0')}Z`
}

// Turns synchronous throws into rejections so callers always get a promise.
async function run<T>(fn: () => T): Promise<T> {
  return fn()
}

export function createMemoryProjects(
  { userId }: { userId: () => string | null },
  storage: Storage = globalThis.sessionStorage,
): ProjectRepository {
  // No signed-in user: 'desconocido' (the app guards routes, so this is a bug, not a user case).
  const key = () => {
    const u = userId()
    if (!u) throw new ProjectError('desconocido')
    return `proyectos:${u}`
  }

  function load(): Project[] {
    const k = key()
    let rows: unknown
    try {
      const raw = storage.getItem(k)
      rows = raw === null ? [] : JSON.parse(raw)
    } catch {
      throw new ProjectError('desconocido')
    }
    if (!Array.isArray(rows)) throw new ProjectError('desconocido')
    return rows.map((r): Project => {
      const o = (r ?? {}) as Partial<Project>
      const p = parseProject(o.doc)
      if (!p.ok || typeof o.id !== 'string' || typeof o.createdAt !== 'string' || typeof o.updatedAt !== 'string') {
        throw new ProjectError('desconocido')
      }
      return { id: o.id, doc: p.doc, whatsappAt: typeof o.whatsappAt === 'string' ? o.whatsappAt : null, createdAt: o.createdAt, updatedAt: o.updatedAt }
    })
  }

  function persist(rows: Project[]): void {
    const k = key()
    try {
      storage.setItem(k, JSON.stringify(rows))
    } catch {
      throw new ProjectError('desconocido')
    }
  }

  function check(doc: ProjectDoc): ProjectDoc {
    const p = parseProject(doc)
    if (!p.ok) throw new ProjectError('invalido', p.reason)
    if (!fitsToSave(p.doc)) throw new ProjectError('demasiado-grande')
    return structuredClone(p.doc)
  }

  function find(rows: Project[], id: string): Project {
    const row = rows.find((r) => r.id === id)
    if (!row) throw new ProjectError('no-encontrado')
    return row
  }

  return {
    list: () =>
      run(() =>
        load()
          .map((p): ProjectSummary => ({ id: p.id, name: p.doc.name, platform: p.doc.platform, createdAt: p.createdAt, updatedAt: p.updatedAt, whatsappAt: p.whatsappAt }))
          .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0)),
      ),
    get: (id) => run(() => structuredClone(find(load(), id))),
    create: (doc) =>
      run(() => {
        const clean = check(doc)
        const rows = load()
        if (rows.length >= QUOTA) throw new ProjectError('cupo')
        const now = stamp()
        const project: Project = { id: newId(), doc: clean, whatsappAt: null, createdAt: now, updatedAt: now }
        persist([...rows, project])
        return structuredClone(project)
      }),
    save: (id, doc, baseUpdatedAt) =>
      run(() => {
        const clean = check(doc)
        const rows = load()
        const row = find(rows, id)
        if (row.updatedAt !== baseUpdatedAt) throw new ProjectError('conflicto')
        row.doc = clean
        row.updatedAt = stamp()
        persist(rows)
        return row.updatedAt
      }),
    remove: (id) =>
      run(() => {
        const rows = load()
        find(rows, id)
        persist(rows.filter((r) => r.id !== id))
      }),
    markWhatsapp: (id) =>
      run(() => {
        const rows = load()
        const row = find(rows, id)
        row.whatsappAt = new Date().toISOString()
        persist(rows)
        return row.whatsappAt
      }),
  }
}
