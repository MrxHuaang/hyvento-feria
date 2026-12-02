// Local drafts for autosave (plan.md §9.4, §16.3). One draft per editor instance:
// key `borrador:<user>:<project>:<draftId>`. Writes and removals never throw.
import { parseProject } from '../projects/domain/project'
import type { ProjectDoc } from '../projects/domain/project'

export interface Draft {
  doc: ProjectDoc
  /** Server `updatedAt` the draft was edited on. Opaque. */
  baseUpdatedAt: string
  savedAt: string
}

const prefix = (user: string, project: string) => `borrador:${user}:${project}:`
/** Storage key of a draft; also the name of the Web Lock its editor holds while it is open. */
export const draftKey = (user: string, project: string, draftId: string) => prefix(user, project) + draftId

type Locks = Pick<LockManager, 'request' | 'query'>
const locks = (): Locks | undefined => (globalThis.navigator as { locks?: Locks } | undefined)?.locks
export const hasLocks = () => locks() !== undefined

/** Marks a draft as owned by an open editor, in every tab, until the returned release runs. */
export function holdDraft(user: string, project: string, draftId: string): () => void {
  const lm = locks()
  if (!lm) return () => {}
  const stop = new AbortController()
  let release = () => {}
  lm.request(draftKey(user, project, draftId), { signal: stop.signal }, () => new Promise<void>((ok) => (release = ok))).catch(() => {})
  return () => {
    stop.abort()
    release()
  }
}

/** listDrafts without the drafts an open editor (this tab or another) still owns. */
export async function recoverableDrafts(user: string, project: string): Promise<Array<Draft & { draftId: string }>> {
  const all = listDrafts(user, project)
  const lm = locks()
  if (!lm) return all
  try {
    const busy = new Set(((await lm.query()).held ?? []).map((l) => l.name))
    return all.filter((d) => !busy.has(draftKey(user, project, d.draftId)))
  } catch {
    return all
  }
}

function parseDraft(raw: string | null): Draft | null {
  if (raw === null) return null
  try {
    const v = JSON.parse(raw) as Partial<Draft> | null
    const p = parseProject(v?.doc)
    if (!p.ok || typeof v?.baseUpdatedAt !== 'string' || typeof v.savedAt !== 'string') return null
    return { doc: p.doc, baseUpdatedAt: v.baseUpdatedAt, savedAt: v.savedAt }
  } catch {
    return null
  }
}

/** False when storage is full or blocked. Stamps `savedAt`. */
export function writeDraft(
  user: string,
  project: string,
  draftId: string,
  value: { doc: ProjectDoc; baseUpdatedAt: string },
): boolean {
  try {
    const draft: Draft = { doc: value.doc, baseUpdatedAt: value.baseUpdatedAt, savedAt: new Date().toISOString() }
    localStorage.setItem(prefix(user, project) + draftId, JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}

export function removeDraft(user: string, project: string, draftId: string): boolean {
  try {
    localStorage.removeItem(prefix(user, project) + draftId)
    return true
  } catch {
    return false
  }
}

/** A corrupt draft is removed and reads as null. */
export function readDraft(user: string, project: string, draftId: string): Draft | null {
  let raw: string | null
  try {
    raw = localStorage.getItem(prefix(user, project) + draftId)
  } catch {
    return null
  }
  const draft = parseDraft(raw)
  if (raw !== null && !draft) removeDraft(user, project, draftId)
  return draft
}

/** Pending drafts of this user and project, newest first, to offer when opening it. */
export function listDrafts(user: string, project: string): Array<Draft & { draftId: string }> {
  const p = prefix(user, project)
  let ids: string[]
  try {
    ids = Object.keys(localStorage)
      .filter((k) => k.startsWith(p) && !k.slice(p.length).includes(':'))
      .map((k) => k.slice(p.length))
  } catch {
    return []
  }
  return ids
    .flatMap((draftId) => {
      const d = readDraft(user, project, draftId)
      return d ? [{ ...d, draftId }] : []
    })
    .sort((a, b) => (a.savedAt < b.savedAt ? 1 : a.savedAt > b.savedAt ? -1 : 0))
}

/** 'igual': the draft was edited on the server's current version (offer to recover); 'distinta': conflict dialog. */
export function recoverable(draft: Draft, serverUpdatedAt: string): 'igual' | 'distinta' {
  return draft.baseUpdatedAt === serverUpdatedAt ? 'igual' : 'distinta'
}
