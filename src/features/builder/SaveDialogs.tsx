// The editor's save decisions (plan.md §9.4, §16.3): drafts found on open, a save conflict, and leaving
// with unsaved changes. Nothing is overwritten or dropped without an explicit choice.
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useLeaveGuard } from '../auth/ui/AppShell'
import { lookup } from '../catalog/registry'
import type { Project, ProjectDoc } from '../projects/domain/project'
import { normalizeDoc } from '../projects/domain/reducer'
import { Modal } from '../projects/ui/NewProjectDialog'
import { listDrafts, recoverable, removeDraft, type Draft } from './drafts'
import type { useAutosave } from './useAutosave'

type Autosave = ReturnType<typeof useAutosave>
type Choice = { label: string; onClick: () => void; solid?: boolean; focus?: boolean }

function Decision({ open, title, text, choices, busy = false, onCancel }: { open: boolean; title: string; text: ReactNode; choices: Choice[]; busy?: boolean; onCancel?: () => void }) {
  const id = useId()
  return (
    <Modal open={open} onClose={onCancel ?? (() => {})} labelledBy={id}>
      <h2 id={id} className="deco text-2xl sm:text-3xl">{title}</h2>
      <p className="mt-4 text-mute">{text}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        {choices.map((c) => (
          <button key={c.label} type="button" className={`btn ${c.solid ? 'btn-solid' : ''}`} disabled={busy} onClick={c.onClick} autoFocus={c.focus}>
            {c.label}
          </button>
        ))}
      </div>
    </Modal>
  )
}

function Conflict({ open, busy, onMine, onServer }: { open: boolean; busy?: boolean; onMine: () => void; onServer: () => void }) {
  return (
    <Decision
      open={open}
      busy={busy}
      title="Hay una versión guardada más reciente"
      text="Este proyecto se guardó después en otra pestaña o en otro dispositivo. Elige qué versión conservar: nada se sobrescribe hasta que decidas."
      choices={[
        { label: 'Quedarme con la versión guardada', onClick: onServer },
        { label: 'Sobrescribir con mi versión', onClick: onMine, solid: true },
      ]}
    />
  )
}

interface Props {
  userId: string
  project: Project
  autosave: Autosave
  /** The open decisions are made: from now on the autosave follows the editor's doc. */
  onReady: () => void
  /** Replaces the editor's doc. A doc other than the autosave's own counts as an edit. */
  onLoad: (doc: ProjectDoc) => void
}

/** Normalized for the components; the same object when normalizing changes nothing (then it is not an edit). */
function shown(doc: ProjectDoc): ProjectDoc {
  const n = normalizeDoc(doc, lookup)
  return JSON.stringify(n) === JSON.stringify(doc) ? doc : n
}

export function SaveDialogs({ userId, project, autosave, onReady, onLoad }: Props) {
  const { status, sinRespaldo, flush, resolveConflict } = autosave

  // ---- On open: the newest pending draft of this project (older ones are offered on later opens).
  const [offer, setOffer] = useState<Draft & { draftId: string } | null>(() => listDrafts(userId, project.id)[0] ?? null)
  useEffect(() => {
    if (!offer) onReady()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on open
  }, [])
  const decide = (recover: boolean) => {
    if (!offer) return
    removeDraft(userId, project.id, offer.draftId)
    setOffer(null)
    if (recover) onLoad(normalizeDoc(offer.doc, lookup)) // saved over the current base by the autosave
    onReady()
  }

  // ---- A save that met a newer version.
  const [busy, setBusy] = useState(false)
  const resolve = async (choice: 'mio' | 'servidor') => {
    setBusy(true)
    try {
      const server = await resolveConflict(choice)
      if (server) onLoad(shown(server.doc)) // as is, the autosave's own doc, unless it needs normalizing
    } catch {
      // Could not read the current version: the dialog stays and the choice can be repeated.
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {offer && recoverable(offer, project.updatedAt) === 'igual' ? (
        <Decision
          open
          title="Recuperar cambios sin guardar"
          text="En este equipo quedaron cambios de este proyecto que no alcanzaron a guardarse."
          choices={[
            { label: 'Descartar', onClick: () => decide(false) },
            { label: 'Recuperar', onClick: () => decide(true), solid: true, focus: true },
          ]}
        />
      ) : (
        <Conflict open={!!offer} onMine={() => decide(true)} onServer={() => decide(false)} />
      )}
      <Conflict open={!offer && status === 'conflicto'} busy={busy} onMine={() => void resolve('mio')} onServer={() => void resolve('servidor')} />
      <LeaveDialog flush={flush} sinRespaldo={sinRespaldo} unsaved={status !== 'guardado'} conflict={status === 'conflicto'} />
    </>
  )
}

/**
 * One decision for every way out: AppShell's links and «Salir» wait for flush(); with no local backup and
 * unsaved changes, Back is undone and asks the same question. beforeunload warns while anything is unsaved.
 */
function LeaveDialog({ flush, sinRespaldo, unsaved, conflict }: { flush: () => Promise<boolean>; sinRespaldo: boolean; unsaved: boolean; conflict: boolean }) {
  // How to finish the pending exit: true leaves, false stays.
  const [asking, setAsking] = useState<((leave: boolean) => void) | null>(null)
  const [busy, setBusy] = useState(false)
  const leaving = useRef(false)

  const check = useCallback(async () => (await flush()) || new Promise<boolean>((ok) => setAsking(() => ok)), [flush])
  useLeaveGuard(check)

  const guardBack = sinRespaldo && unsaved
  useEffect(() => {
    if (!guardBack) return
    const ask = () =>
      setAsking(() => (leave: boolean) => {
        if (!leave) return
        leaving.current = true
        history.back()
      })
    // Navigation API: the traversal is cancelled before the URL changes, so the router never sees it.
    // (In browsers the router's popstate listener runs first and unmounts the editor.) Cross-document or
    // non-cancelable traversals fall to beforeunload.
    const nav = (globalThis as { navigation?: EventTarget }).navigation
    if (nav) {
      const onNavigate = (e: Event) => {
        const n = e as Event & { navigationType?: string }
        if (leaving.current || n.navigationType !== 'traverse' || !n.cancelable) return
        n.preventDefault()
        ask()
      }
      nav.addEventListener('navigate', onNavigate)
      return () => nav.removeEventListener('navigate', onNavigate)
    }
    // Without it (older browsers, jsdom): restore the editor's URL on popstate, before the route re-renders.
    const here = location.href
    const state: unknown = history.state
    const onPop = () => {
      if (leaving.current) return
      history.pushState(state, '', here)
      ask()
    }
    addEventListener('popstate', onPop, true)
    return () => removeEventListener('popstate', onPop, true)
  }, [guardBack])

  useEffect(() => {
    if (!unsaved) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = '' // older browsers
    }
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [unsaved])

  const finish = (leave: boolean) => {
    asking?.(leave)
    setAsking(null)
  }
  const retry = async () => {
    setBusy(true)
    const ok = await flush()
    setBusy(false)
    if (ok) finish(true)
  }

  return (
    <Decision
      open={asking !== null && !conflict}
      busy={busy}
      onCancel={() => finish(false)}
      title="No pudimos guardar tus cambios"
      text={
        sinRespaldo
          ? 'Este navegador no deja guardar un respaldo en el equipo: si sales ahora, se pierden los cambios sin guardar.'
          : 'Si sales ahora, los cambios quedan como borrador en este equipo y te ofreceremos recuperarlos al volver al proyecto.'
      }
      choices={[
        { label: sinRespaldo ? 'Salir y perder los cambios' : 'Salir y conservar el borrador en este equipo', onClick: () => finish(true) },
        { label: 'Reintentar', onClick: () => void retry(), solid: true },
      ]}
    />
  )
}
