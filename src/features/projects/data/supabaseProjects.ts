// Supabase adapter for ProjectRepository (plan.md §5.2, §9.4). The only place that talks to the projects table.
// `updated_at` is an opaque string: it is handed back exactly as the server wrote it and sent back unchanged
// as the optimistic-lock base. Never parsed into a Date.
import type { SupabaseClient } from '@supabase/supabase-js'
import { fitsToSave, parseProject } from '../domain/project'
import type { Project, ProjectDoc } from '../domain/project'
import { ProjectError } from '../domain/repository'
import type { ProjectErrorCode, ProjectRepository, ProjectSummary } from '../domain/repository'

const INVALID_CODES = new Set(['23514', '23502', '22P05', '22P02', 'PGRST102'])

/** Maps a PostgREST error (or a thrown network failure) to a ProjectError. */
export function toProjectError(e: unknown): ProjectError {
  if (e instanceof ProjectError) return e
  const { code, message } = (e ?? {}) as { code?: unknown; message?: unknown }
  const c = typeof code === 'string' ? code : ''
  const m = typeof message === 'string' ? message : ''
  let out: ProjectErrorCode
  if (c === 'P0020') out = 'cupo'
  else if (INVALID_CODES.has(c)) out = 'invalido'
  else if (c === 'PGRST116') out = 'no-encontrado'
  else if (!c && (e instanceof TypeError || /fetch failed|failed to fetch|network/i.test(m))) out = 'red'
  else out = 'desconocido'
  return new ProjectError(out)
}

interface Row {
  id: string
  name: string
  platform: ProjectSummary['platform']
  whatsapp_at: string | null
  created_at: string
  updated_at: string
}

export function createSupabaseProjects(client: SupabaseClient): ProjectRepository {
  // Runs a query and unwraps it: thrown failures and `error` results both become ProjectError.
  async function q<T>(run: () => PromiseLike<{ data: T | null; error: unknown }>): Promise<T | null> {
    let res
    try {
      res = await run()
    } catch (e) {
      throw toProjectError(e)
    }
    if (res.error) throw toProjectError(res.error)
    return res.data
  }

  // Client-side barriers: no round trip for a document the server would refuse anyway.
  function check(doc: ProjectDoc): ProjectDoc {
    const p = parseProject(doc)
    if (!p.ok) throw new ProjectError('invalido', p.reason)
    if (!fitsToSave(p.doc)) throw new ProjectError('demasiado-grande')
    return p.doc
  }

  return {
    async list() {
      const rows = await q<Row[]>(() =>
        client.from('projects').select('id, name, platform, whatsapp_at, created_at, updated_at').order('updated_at', { ascending: false }),
      )
      return (rows ?? []).map((r): ProjectSummary => ({ id: r.id, name: r.name, platform: r.platform, whatsappAt: r.whatsapp_at, createdAt: r.created_at, updatedAt: r.updated_at }))
    },

    async get(id) {
      const r = await q<Row & { content: unknown }>(() =>
        client.from('projects').select('id, content, whatsapp_at, created_at, updated_at').eq('id', id).maybeSingle(),
      )
      if (!r) throw new ProjectError('no-encontrado')
      const p = parseProject(r.content)
      if (!p.ok) throw new ProjectError('invalido', p.reason)
      return { id: r.id, doc: p.doc, whatsappAt: r.whatsapp_at, createdAt: r.created_at, updatedAt: r.updated_at } satisfies Project
    },

    async create(doc) {
      const content = check(doc)
      const r = await q<{ id: string; created_at: string; updated_at: string }>(() =>
        client.from('projects').insert({ content }).select('id, created_at, updated_at').single(),
      )
      if (!r) throw new ProjectError('desconocido')
      return { id: r.id, doc: content, whatsappAt: null, createdAt: r.created_at, updatedAt: r.updated_at }
    },

    async save(id, doc, baseUpdatedAt) {
      const content = check(doc)
      const rows = await q<{ updated_at: string }[]>(() =>
        client.from('projects').update({ content }).eq('id', id).eq('updated_at', baseUpdatedAt).select('updated_at'),
      )
      if (rows?.[0]) return rows[0].updated_at
      // Nothing written: either the row is gone (or not ours) or the base is stale.
      const exists = await q<{ id: string }>(() => client.from('projects').select('id').eq('id', id).maybeSingle())
      throw new ProjectError(exists ? 'conflicto' : 'no-encontrado')
    },

    async remove(id) {
      const rows = await q<{ id: string }[]>(() => client.from('projects').delete().eq('id', id).select('id'))
      if (!rows?.length) throw new ProjectError('no-encontrado')
    },

    async markWhatsapp(id) {
      // The server trigger overwrites the value with now(); the client one only marks the change.
      const rows = await q<{ whatsapp_at: string }[]>(() =>
        client.from('projects').update({ whatsapp_at: new Date().toISOString() }).eq('id', id).select('whatsapp_at'),
      )
      if (!rows?.[0]) throw new ProjectError('no-encontrado')
      return rows[0].whatsapp_at
    },
  }
}
