// Autosave with local drafts and conditional save (plan.md §9.4, §16.3).
//
//   const a = useAutosave({ userId, projectId, draftId, doc, baseUpdatedAt, repo })
//   a.status          'guardado' | 'guardando' | 'pendiente' | 'error' | 'conflicto'
//   a.sinRespaldo     true when the last draft write failed (storage full or blocked)
//   a.gone            true once a save found the project deleted: no more retries, the draft stays
//   a.baseUpdatedAt   server version the current edits are based on
//   a.retry()         saves now after an 'error' (automatic retries back off up to 30 s)
//   a.flush()         saves pending edits now; resolves true if everything is saved
//   a.resolveConflict('mio')       saves over the current server version; resolves null
//   a.resolveConflict('servidor')  drops the draft and resolves the saved Project:
//                                  load `project.doc` as is (same object), so it does not count as an edit
//
// `doc` is compared by reference; the doc present when a session starts is not an edit.
// A session is (repo, userId, projectId, draftId): changing any of them ends it, which cancels
// timers and retries and fires one last unawaited save if edits were pending (no conflict).
// The draft stays until that save is confirmed; a failed last save leaves it for recovery.
// `baseUpdatedAt` is read only when a session starts. Keep `repo` stable.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Project, ProjectDoc } from '../projects/domain/project'
import { ProjectError } from '../projects/domain/repository'
import type { ProjectRepository } from '../projects/domain/repository'
import { holdDraft, removeDraft, writeDraft } from './drafts'

export type SaveStatus = 'guardado' | 'guardando' | 'pendiente' | 'error' | 'conflicto'

export interface AutosaveOptions {
  userId: string
  projectId: string
  draftId: string
  doc: ProjectDoc
  baseUpdatedAt: string
  repo: ProjectRepository
}

interface Snapshot { status: SaveStatus; sinRespaldo: boolean; baseUpdatedAt: string; gone: boolean }

export const SAVE_DELAY = 1500
export const RETRY_MAX = 30_000

function createSession(o: AutosaveOptions, emit: (s: Snapshot) => void) {
  const { userId, projectId, draftId, repo } = o
  let doc = o.doc
  let base = o.baseUpdatedAt
  let rev = 0
  let savedRev = 0
  let status: SaveStatus = 'guardado'
  let sinRespaldo = false
  let inFlight: Promise<void> | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let attempts = 0
  let disposed = false
  let gone = false

  const dirty = () => rev > savedRev
  const set = (s: SaveStatus) => {
    status = s
    if (!disposed) emit({ status, sinRespaldo, baseUpdatedAt: base, gone })
  }
  const backup = () => {
    sinRespaldo = !writeDraft(userId, projectId, draftId, { doc, baseUpdatedAt: base })
  }
  const schedule = (ms: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
      run()
    }, ms)
  }

  function run(): void {
    if (inFlight || gone || status === 'conflicto') return
    if (!dirty()) return set('guardado')
    const sentRev = rev
    // new Promise turns a synchronous throw from the adapter into a rejection.
    const p = new Promise<string>((ok) => ok(repo.save(projectId, doc, base))).then(
      (updatedAt) => {
        inFlight = null
        base = updatedAt
        savedRev = sentRev
        attempts = 0
        if (!dirty()) {
          removeDraft(userId, projectId, draftId)
          if (!disposed) set('guardado')
          return
        }
        backup() // later edits: keep them backed up on the new base
        if (disposed) run() // the last save after unmount
        else if (timer === undefined) run()
        else set('pendiente')
      },
      (e: unknown) => {
        inFlight = null
        if (disposed) return
        if (e instanceof ProjectError && e.code === 'no-encontrado') {
          // Deleted (elsewhere) while editing: retrying cannot help; the editor offers a new project.
          gone = true
          clearTimeout(timer)
          timer = undefined
          return set('error')
        }
        if (e instanceof ProjectError && e.code === 'conflicto') {
          clearTimeout(timer)
          timer = undefined
          return set('conflicto')
        }
        schedule(Math.min(1000 * 2 ** attempts++, RETRY_MAX))
        set('error')
      },
    )
    inFlight = p
    set('guardando')
  }

  return {
    snapshot: (): Snapshot => ({ status, sinRespaldo, baseUpdatedAt: base, gone }),
    edit(next: ProjectDoc) {
      if (next === doc) return
      doc = next
      rev++
      backup()
      if (gone) return set('error')
      if (status === 'conflicto') return set('conflicto') // keep the draft, wait for a decision
      schedule(SAVE_DELAY)
      set(inFlight ? 'guardando' : 'pendiente')
    },
    retry() {
      clearTimeout(timer)
      timer = undefined
      run()
    },
    async flush(): Promise<boolean> {
      while (inFlight) await inFlight
      clearTimeout(timer)
      timer = undefined
      run()
      while (inFlight) await inFlight
      return status !== 'conflicto' && !dirty()
    },
    async resolveConflict(choice: 'mio' | 'servidor'): Promise<Project | null> {
      const server = await repo.get(projectId)
      if (disposed || status !== 'conflicto') return null
      base = server.updatedAt
      if (choice === 'servidor') {
        removeDraft(userId, projectId, draftId)
        doc = server.doc
        savedRev = rev
        set('guardado')
        return server
      }
      backup()
      status = 'pendiente'
      run()
      while (inFlight) await inFlight
      return null
    },
    dispose() {
      disposed = true
      clearTimeout(timer)
      timer = undefined
      if (dirty() && status !== 'conflicto') run()
    },
  }
}

export function useAutosave(o: AutosaveOptions) {
  const { userId, projectId, draftId, doc, repo } = o
  const session = useRef<ReturnType<typeof createSession> | null>(null)
  const [snap, setSnap] = useState<Snapshot>(() => ({ status: 'guardado', sinRespaldo: false, baseUpdatedAt: o.baseUpdatedAt, gone: false }))

  useEffect(() => {
    // Reads doc and baseUpdatedAt of the render that starts the session.
    const s = createSession(o, setSnap)
    session.current = s
    // Other tabs must not offer this editor's draft for recovery (and delete it) while it is open.
    const release = holdDraft(userId, projectId, draftId)
    // A new session must not show the previous one's status (e.g. a stale 'conflicto').
    // eslint-disable-next-line react/set-state-in-effect
    setSnap(s.snapshot())
    return () => {
      release()
      s.dispose()
      if (session.current === s) session.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- doc and baseUpdatedAt only seed a session
  }, [repo, userId, projectId, draftId])

  useEffect(() => {
    session.current?.edit(doc)
  }, [doc])

  const retry = useCallback(() => session.current?.retry(), [])
  const flush = useCallback(() => session.current?.flush() ?? Promise.resolve(true), [])
  const resolveConflict = useCallback(
    (choice: 'mio' | 'servidor') => session.current?.resolveConflict(choice) ?? Promise.resolve(null),
    [],
  )

  return { ...snap, retry, flush, resolveConflict }
}
