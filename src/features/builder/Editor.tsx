// The project editor at /app/p/:id (plan.md §9.1, §9.4). Only composes: the loader fetches and normalizes the
// project, the workbench keeps the document in a reducer over reduce(), autosaves it and lays out top bar,
// library, screen tabs + canvas and the right panel. Below 1024 px (plan.md §9.2) the same pieces form one
// screen: canvas on top and a bottom panel whose tabs include the library.
// One DndContext covers library, canvas and Capas (plan.md §9.3); resolveDrop decides every drop.
import {
  closestCenter,
  DndContext,
  DragOverlay,
  pointerWithin,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type Modifier,
} from '@dnd-kit/core'
import { getEventCoordinates } from '@dnd-kit/utilities'
import { ArrowClockwise, ArrowCounterClockwise, Receipt } from '@phosphor-icons/react'
import { useEffect, useReducer, useRef, useState, useSyncExternalStore, type FocusEvent, type KeyboardEvent } from 'react'
import { Link, useLocation } from 'wouter'
import { useSession } from '../auth/ui/AuthProvider'
import { REGISTRY, lookup } from '../catalog/registry'
import { newId, type Platform, type Project, type ProjectDoc, type Screen } from '../projects/domain/project'
import { applyAction, canRedo, canUndo, initHistory, redo, resetHistory, undo, type History } from '../projects/domain/history'
import { normalizeDoc, type Action } from '../projects/domain/reducer'
import { ProjectError, messageForProject } from '../projects/domain/repository'
import { layout, motivoText, zoneOf } from '../projects/domain/zones'
import { useProjects } from '../projects/ui/ProjectsProvider'
import { Canvas, blockAction, type BlockAction, type Line } from './Canvas'
import { announceCancel, announceDrop, announceLibAdded, announceLibTarget, announceMove, announcePick } from './dnd/announce'
import { parseId } from './dnd/ids'
import { dropSlots, resolveDrop, type Drop, type Half } from './dnd/resolveDrop'
import { useEditorSensors } from './dnd/sensors'
import { Inspector } from './Inspector'
import { Layers } from './Layers'
import { Library } from './Library'
import { SaveDialogs } from './SaveDialogs'
import { SaveStatus } from './SaveStatus'
import { ScreenTabs } from './ScreenTabs'
import { StylePanel } from './StylePanel'
import { Summary } from './Summary'
import { listDrafts, removeDraft } from './drafts'
import { useAutosave } from './useAutosave'
import { useEntrance } from './useBuildAnimation'

// 3.6875rem is AppShell's sticky header: the editor fills the rest of the viewport without page scroll.
const PLATFORM: Record<Platform, string> = { web: 'Web', escritorio: 'Escritorio', movil: 'Móvil' }
const nameOf = (type: string) => REGISTRY.get(type)?.name ?? 'Componente no disponible'
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)


type Rescue = { doc: ProjectDoc; draftId: string }
type Load = { kind: 'loading' } | { kind: 'missing'; rescue?: Rescue } | { kind: 'error'; message: string } | { kind: 'ready'; project: Project; doc: ProjectDoc }

export function Editor({ id }: { id: string }) {
  const repo = useProjects()
  const userId = useSession()?.userId ?? null
  const [attempt, setAttempt] = useState(0)
  const key = `${id}#${attempt}`
  // Tagged with the request it answers, so a new id or a retry reads as loading without resetting state.
  const [result, setResult] = useState<{ key: string; load: Load } | null>(null)
  const load: Load = result?.key === key ? result.load : { kind: 'loading' }

  useEffect(() => {
    let live = true
    const done = (l: Load) => live && setResult({ key, load: l })
    repo.get(id).then(
      (project) => done({ kind: 'ready', project, doc: normalizeDoc(project.doc, lookup) }),
      (e: unknown) =>
        done(
          e instanceof ProjectError && e.code === 'no-encontrado'
            ? { kind: 'missing' }
            : { kind: 'error', message: e instanceof ProjectError ? e.message : messageForProject('desconocido') },
        ),
    )
    return () => {
      live = false
    }
  }, [repo, id, key])

  if (load.kind === 'ready' && userId)
    return (
      <Workbench
        key={load.project.id}
        userId={userId}
        project={load.project}
        initial={load.doc}
        onGone={(rescue) => setResult({ key, load: { kind: 'missing', rescue } })}
      />
    )
  return (
    <main className="grid min-h-[calc(100dvh-3.6875rem)] place-items-center bg-coal px-6 text-bone">
      {(load.kind === 'loading' || load.kind === 'ready') && (
        <p role="status" className="label text-mute">
          Cargando proyecto…
        </p>
      )}
      {load.kind === 'missing' && (
        <div className="max-w-md text-center">
          <h1 className="deco text-3xl">No encontramos ese proyecto</h1>
          <p className="mt-4 text-mute">Puede que se haya eliminado o que pertenezca a otra cuenta.</p>
          {userId && <Orphan userId={userId} id={id} rescue={load.rescue} />}
          <Link href="/app" className="btn mt-8">
            Volver a mis proyectos
          </Link>
        </div>
      )}
      {load.kind === 'error' && (
        <div role="alert" className="max-w-md text-center">
          <h1 className="deco text-3xl">No pudimos abrir el proyecto</h1>
          <p className="mt-4 text-mute">{load.message}</p>
          <button type="button" className="btn mt-8" onClick={() => setAttempt((n) => n + 1)}>
            <ArrowClockwise size={16} aria-hidden="true" />
            Reintentar
          </button>
        </div>
      )}
    </main>
  )
}

/** Unsaved changes of a project that no longer exists: offered as a new project; the draft stays until it is created. */
function Orphan({ userId, id, rescue }: { userId: string; id: string; rescue?: Rescue }) {
  const repo = useProjects()
  const [, navigate] = useLocation()
  const [found] = useState<Rescue | undefined>(() => rescue ?? listDrafts(userId, id)[0])
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({ busy: false, error: null })
  if (!found) return null
  const save = async () => {
    setState({ busy: true, error: null })
    try {
      const created = await repo.create(found.doc)
      removeDraft(userId, id, found.draftId)
      navigate(`/app/p/${created.id}`)
    } catch (e) {
      setState({ busy: false, error: e instanceof ProjectError ? e.message : messageForProject('desconocido') })
    }
  }
  return (
    <div className="mt-6 border border-line p-4 text-left">
      <p>Tienes cambios sin guardar de «{found.doc.name}» en este equipo.</p>
      <button type="button" className="btn btn-solid mt-4" disabled={state.busy} onClick={() => void save()}>
        Guardarlos como proyecto nuevo
      </button>
      {state.error && (
        <p role="alert" className="mt-3 text-sm">
          {state.error}
        </p>
      )}
    </div>
  )
}

// ---- Editor state: the document plus what the UI points at -------------------------------------------

interface EditorState {
  doc: ProjectDoc // always h.present
  h: History
  screenId: string
  selectedId: string | null
  note: string // last status-line message (aria-live)
}

type EditorEvent =
  | { type: 'edit'; action: Action }
  | { type: 'select'; id: string | null }
  | { type: 'screen'; id: string }
  | { type: 'load'; doc: ProjectDoc }
  | { type: 'note'; note: string }
  | { type: 'undo' }
  | { type: 'redo' }

/** Shows `h.present`, keeping the screen and the selection when they still exist. */
function show(s: EditorState, h: History, note: string): EditorState {
  const doc = h.present
  const screen = doc.screens.find((x) => x.id === s.screenId) ?? doc.screens[0]
  const selectedId = screen.blocks.some((b) => b.id === s.selectedId) ? s.selectedId : null
  return { ...s, h, doc, screenId: screen.id, selectedId, note }
}

function editorReducer(s: EditorState, e: EditorEvent): EditorState {
  if (e.type === 'select') return { ...s, selectedId: e.id }
  if (e.type === 'note') return { ...s, note: e.note }
  if (e.type === 'screen') return { ...s, screenId: e.id, selectedId: null }
  // A loaded doc (recovered draft, server version) is not an undoable step: the history restarts.
  if (e.type === 'load') return e.doc === s.doc ? s : { ...show(s, resetHistory(s.h, e.doc), s.note), selectedId: null }
  if (e.type === 'undo') return canUndo(s.h) ? show(s, undo(s.h), 'Se deshizo el último cambio') : s
  if (e.type === 'redo') return canRedo(s.h) ? show(s, redo(s.h), 'Se rehízo el cambio') : s

  const a = e.action
  const { history, result: r } = applyAction(s.h, a, lookup)
  const screen = s.doc.screens.find((x) => x.id === s.screenId)
  const blockType = a.type === 'addBlock' ? a.blockType : screen?.blocks.find((b) => 'id' in a && b.id === a.id)?.type
  const name = blockType ? nameOf(blockType) : ''
  if (r.motivo) return { ...s, note: motivoText(r.motivo, lowerFirst(name)) }
  if (r.doc === s.doc) return s

  const next = { ...s, doc: r.doc, h: history }
  switch (a.type) {
    case 'addBlock': return { ...next, selectedId: r.id ?? null, note: `Se añadió «${name}»` }
    case 'duplicateBlock': return { ...next, selectedId: r.id ?? null, note: `Se duplicó «${name}»` }
    case 'moveBlock': return { ...next, note: `Se movió «${name}»` }
    case 'removeBlock': return { ...next, selectedId: s.selectedId === a.id ? null : s.selectedId, note: `Se eliminó «${name}»` }
    case 'toggleHidden': {
      const hidden = r.doc.screens.find((x) => x.id === s.screenId)?.blocks.find((b) => b.id === a.id)?.hidden
      return { ...next, selectedId: hidden && s.selectedId === a.id ? null : s.selectedId, note: hidden ? `Se ocultó «${name}»` : `Se mostró «${name}»` }
    }
    case 'addScreen': return { ...next, screenId: r.id ?? s.screenId, selectedId: null, note: 'Se añadió una pantalla' }
    case 'removeScreen': {
      if (a.id !== s.screenId) return { ...next, note: 'Se eliminó la pantalla' }
      const at = s.doc.screens.findIndex((x) => x.id === a.id)
      return { ...next, screenId: r.doc.screens[Math.max(0, at - 1)].id, selectedId: null, note: 'Se eliminó la pantalla' }
    }
    default: return next
  }
}

// ---- Workbench: desktop (≥ 1024 px) and phone compositions of the same pieces --------------------------

// One query decides the layout: CSS breakpoints (lg:) and the tabs below must agree.
const DESKTOP = '(min-width: 1024px)'
const onDesktopChange = (cb: () => void) => {
  const m = window.matchMedia(DESKTOP)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}
const useDesktop = () => useSyncExternalStore(onDesktopChange, () => window.matchMedia(DESKTOP).matches)

// «Biblioteca» is a tab only on phones; on desktop the library has its own column and «Bloque» stands in for it.
type PanelTab = 'biblioteca' | 'bloque' | 'estilo' | 'capas'
const DESKTOP_TABS: readonly (readonly [PanelTab, string])[] = [['bloque', 'Bloque'], ['estilo', 'Estilo'], ['capas', 'Capas']]
const PHONE_TABS: readonly (readonly [PanelTab, string])[] = [['biblioteca', 'Biblioteca'], ['capas', 'Capas'], ['estilo', 'Estilo'], ['bloque', 'Bloque']]

// ---- Drag and drop (plan.md §9.3) ----------------------------------------------------------------------

// Canvas: the target under the pointer (blocks before zones). Capas and the keyboard: the nearest centre.
// The first collision carries the half of the target the drop lands in: by the pointer, or by list order.
const isBlk = (id: string | number) => String(id).startsWith('blk:')
const collide: CollisionDetection = (args) => {
  const p = args.pointerCoordinates
  if (p && !String(args.active.id).startsWith('lay:')) {
    const [hit] = pointerWithin(args).sort((x, y) => Number(isBlk(y.id)) - Number(isBlk(x.id)))
    const r = hit && args.droppableRects.get(hit.id)
    return hit && r ? [{ ...hit, data: { ...hit.data, half: p.y < r.top + r.height / 2 ? 'antes' : 'despues' } }] : []
  }
  const [hit] = closestCenter(args)
  if (!hit) return []
  const from = args.active.data.current?.sortable?.index ?? 0
  const to = hit.data?.droppableContainer?.data.current?.sortable?.index ?? 0
  return [{ ...hit, data: { ...hit.data, half: to > from ? 'despues' : 'antes' } }]
}

// The drag label sits by the pointer, not at the corner of a wide card or block.
const nearPointer: Modifier = ({ activatorEvent, draggingNodeRect, transform }) => {
  const p = activatorEvent && getEventCoordinates(activatorEvent)
  return p && draggingNodeRect ? { ...transform, x: transform.x + p.x - draggingNodeRect.left + 12, y: transform.y + p.y - draggingNodeRect.top + 12 } : transform
}

// Our own status line speaks (announce.ts); dnd-kit's region stays quiet.
const quiet = () => undefined
const A11Y = {
  announcements: { onDragStart: quiet, onDragOver: quiet, onDragEnd: quiet, onDragCancel: quiet },
  screenReaderInstructions: { draggable: 'Espacio toma el bloque; las flechas lo mueven dentro de su zona; Espacio lo suelta y Escape cancela.' },
}

const NEW = 'nuevo' // focus target: the block just added (the selected one after addBlock)
// Focusable part of a drag source: the card, the block's selectable element, the row's handle.
const focusSelector = (id: string) => `[data-dnd="${id}"]${id.startsWith('blk:') ? ' > [role="button"]' : id.startsWith('lay:') ? ' button' : ''}`

function Workbench({ userId, project, initial, onGone }: { userId: string; project: Project; initial: ProjectDoc; onGone: (rescue: Rescue) => void }) {
  const repo = useProjects()
  // Shows the normalized doc (components need normalized props). Same object as the stored one when nothing changed.
  const [start] = useState(() => (JSON.stringify(initial) === JSON.stringify(project.doc) ? project.doc : initial))
  const [state, dispatch] = useReducer(editorReducer, { doc: start, h: initHistory(start), screenId: start.screens[0].id, selectedId: null, note: '' })
  const { doc, selectedId } = state
  const screen: Screen = doc.screens.find((x) => x.id === state.screenId) ?? doc.screens[0]
  const edit = (action: Action) => dispatch({ type: 'edit', action })

  const [draftId] = useState(newId) // this editor's own draft (plan.md §16.3)
  // The autosave starts on the stored doc and follows the editor's once the open decisions are made
  // (SaveDialogs calls onReady), so a doc that normalization changed is saved as an edit.
  const [ready, setReady] = useState(false)
  const autosave = useAutosave({ userId, projectId: project.id, draftId, doc: ready ? doc : project.doc, baseUpdatedAt: project.updatedAt, repo })
  // Deleted while editing: the missing-project screen takes over with these changes (also when there is no local backup).
  const gone = autosave.gone
  useEffect(() => {
    if (gone) onGone({ doc, draftId })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the save finds the project gone
  }, [gone])

  // Library: under the chosen block when it shares the new block's zone, else at the end of the zone.
  const add = (type: string) => {
    const sel = screen.blocks.find((b) => b.id === selectedId)
    const zone = zoneOf(type, lookup)
    const index = sel && zoneOf(sel.type, lookup) === zone ? layout(screen, lookup)[zone].indexOf(sel) + 1 : undefined
    edit({ type: 'addBlock', screenId: screen.id, blockType: type, index })
  }
  const act = (kind: BlockAction, id: string) => {
    const action = blockAction(kind, id, screen)
    if (action) edit(action)
  }
  const note = (text: string) => dispatch({ type: 'note', note: text })

  // Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z; inside a text field they stay the field's own undo.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 'z') return
      if ((e.target as HTMLElement | null)?.closest?.('input, textarea, select, [contenteditable]')) return
      e.preventDefault()
      dispatch({ type: e.shiftKey ? 'redo' : 'undo' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // After a drop or a cancel the focus goes to the moved element, or to the block just added.
  const root = useRef<HTMLElement>(null)
  useEntrance(root)
  const focusNext = useRef<string | null>(null)
  useEffect(() => {
    const target = focusNext.current
    if (!target) return
    focusNext.current = null
    root.current?.querySelector<HTMLElement>(target === NEW ? focusSelector(`blk:${selectedId}`) : target)?.focus()
  })

  const nameOfDrag = (id: string) => {
    const a = parseId(id)
    return nameOf(a?.kind === 'lib' ? a.value : (screen.blocks.find((b) => b.id === a?.value)?.type ?? ''))
  }
  /** Zone index and zone size of a dragged block or row. */
  const placeOf = (id: string) => {
    const b = screen.blocks.find((x) => x.id === parseId(id)?.value)
    const zone = b ? layout(screen, lookup)[zoneOf(b.type, lookup)] : []
    return { from: b ? zone.indexOf(b) : 0, total: zone.length }
  }

  // Keyboard placement from the library: Space takes the card, arrows walk dropSlots, Space or Enter drops,
  // Escape (or leaving the card) cancels. Enter on a card that is not taken keeps adding at once (its click).
  const [placing, setPlacing] = useState<{ defId: string; at: number } | null>(null)
  const slots = placing ? dropSlots(placing.defId, screen, lookup) : []
  const at = Math.min(placing?.at ?? 0, slots.length - 1)
  const onCardKey = (defId: string, e: KeyboardEvent) => {
    const name = nameOf(defId)
    if (placing?.defId !== defId) {
      if (e.key !== ' ') return
      e.preventDefault()
      const s = dropSlots(defId, screen, lookup)
      if (!s.length) return
      setPlacing({ defId, at: 0 })
      return note(announceLibTarget(name, 0, s.length))
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = Math.max(0, Math.min(slots.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))
      setPlacing({ defId, at: next })
      note(announceLibTarget(name, next, slots.length))
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      setPlacing(null)
      if (at < 0) return note(announceCancel())
      edit({ type: 'addBlock', screenId: screen.id, blockType: defId, index: slots[at].index })
      focusNext.current = NEW
      note(announceLibAdded(name, slots[at].index))
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setPlacing(null)
      note(announceCancel())
    }
  }
  const onCardBlur = (defId: string) => {
    if (placing?.defId !== defId) return
    setPlacing(null)
    note(announceCancel())
  }

  // Pointer and keyboard drags (dnd-kit): `drop` is what the line shows and what a release applies.
  const [drag, setDrag] = useState<{ id: string; drop: Drop | null } | null>(null)
  const dropRef = useRef<Drop | null>(null)
  const onDragStart = ({ active }: DragStartEvent) => {
    const id = String(active.id)
    setPlacing(null)
    dropRef.current = null
    setDrag({ id, drop: null })
    note(announcePick(nameOfDrag(id)))
  }
  const onDragMove = ({ active, over, collisions }: DragMoveEvent) => {
    const id = String(active.id)
    const half = (collisions?.[0]?.data?.half as Half | undefined) ?? 'antes'
    const d = over ? resolveDrop(id, String(over.id), half, screen, lookup) : null
    const was = dropRef.current
    if (d?.kind === was?.kind && d?.index === was?.index) return
    dropRef.current = d
    setDrag({ id, drop: d })
    if (!id.startsWith('lib:')) {
      const { from, total } = placeOf(id)
      note(announceMove(nameOfDrag(id), d ? d.index : from, total))
    }
  }
  const onDragEnd = ({ active }: DragEndEvent) => {
    const id = String(active.id)
    const d = dropRef.current
    dropRef.current = null
    setDrag(null)
    focusNext.current = d?.kind === 'add' ? NEW : focusSelector(id)
    if (!d) return note(announceCancel())
    if (d.kind === 'add') {
      edit({ type: 'addBlock', screenId: screen.id, blockType: d.defId, index: d.index })
      note(announceLibAdded(nameOfDrag(id), d.index))
    } else {
      edit({ type: 'moveBlock', screenId: screen.id, id: d.id, index: d.index })
      note(announceDrop(nameOfDrag(id), d.index, placeOf(id).total))
    }
  }
  const onDragCancel = ({ active }: DragEndEvent) => {
    dropRef.current = null
    setDrag(null)
    focusNext.current = focusSelector(String(active.id))
    note(announceCancel())
  }

  const lineOf = (d: Drop): Line => {
    if (d.kind === 'add') return { zone: zoneOf(d.defId, lookup), index: d.index }
    const b = screen.blocks.find((x) => x.id === d.id)!
    const { from } = placeOf(`blk:${b.id}`)
    return { zone: zoneOf(b.type, lookup), index: d.index > from ? d.index + 1 : d.index }
  }
  const line: Line | null =
    placing && at >= 0 ? { zone: zoneOf(placing.defId, lookup), index: slots[at].index, follow: true } : drag?.drop ? lineOf(drag.drop) : null

  const selected = screen.blocks.find((b) => b.id === selectedId)
  const sensors = useEditorSensors()

  // Summary: opening it forces a save, so Hyvento always gets a reference to the latest saved version.
  const [summary, setSummary] = useState(false)
  const openWhatsapp = () => {
    repo.markWhatsapp(project.id).catch(() => {}) // a missed mark never blocks the visitor
  }

  // Panel: choosing a block on the canvas opens «Bloque». The tab survives crossing 1024 px both ways.
  const desktop = useDesktop()
  const [tab, setTab] = useState<PanelTab>('biblioteca')
  const body = tab === 'biblioteca' ? 'bloque' : tab // what the panel body shows
  const current = desktop ? body : tab
  const panelTabs = desktop ? DESKTOP_TABS : PHONE_TABS
  const tabs = useRef<HTMLDivElement>(null)
  const pick = (id: string | null) => {
    dispatch({ type: 'select', id })
    if (id) setTab('bloque')
  }
  const onTabKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const at = panelTabs.findIndex(([id]) => id === current)
    const next = panelTabs[(at + step + panelTabs.length) % panelTabs.length][0]
    setTab(next)
    tabs.current?.querySelector<HTMLElement>(`#panel-tab-${next}`)?.focus()
  }
  // Phone: once the on-screen keyboard is up, bring the focused field back into the panel's view.
  const reveal = (e: FocusEvent) => {
    const t = e.target
    if (desktop || !(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement)) return
    setTimeout(() => t.scrollIntoView({ block: 'center' }), 300)
  }

  const library = (
    <Library platform={doc.platform} screen={screen} onAdd={add} picked={placing?.defId ?? null} onCardKey={onCardKey} onCardBlur={onCardBlur} />
  )

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collide}
      accessibility={A11Y}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragOver={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <main
        ref={root}
        aria-label={`Editor de ${doc.name}`}
        className="editor-touch grid h-[calc(100dvh-3.6875rem)] grid-cols-[minmax(0,1fr)] grid-rows-[auto_46dvh_minmax(0,1fr)] overflow-hidden bg-coal text-bone lg:grid-cols-[17.5rem_minmax(0,1fr)_18.5rem] lg:grid-rows-[auto_minmax(0,1fr)]"
      >
        {/* Top bar; on phones it wraps instead of clipping when the save state grows */}
        <header className="flex min-h-13 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line px-3 py-1 lg:col-span-3 lg:flex-nowrap lg:gap-3 lg:px-4 lg:py-0">
          <NameField key={doc.name} value={doc.name} onCommit={(name) => edit({ type: 'rename', name })} />
          <span className="label shrink-0 border border-line px-2 py-1 text-mute max-sm:hidden">{PLATFORM[doc.platform]}</span>
          <span className="hidden lg:block lg:flex-1" />
          <div className="flex shrink-0">
            {([['undo', 'Deshacer', ArrowCounterClockwise, canUndo(state.h)], ['redo', 'Rehacer', ArrowClockwise, canRedo(state.h)]] as const).map(([type, label, Icon, on]) => (
              <button
                key={type}
                type="button"
                onClick={() => dispatch({ type })}
                disabled={!on}
                aria-label={label}
                title={`${label} (${type === 'undo' ? 'Ctrl+Z' : 'Ctrl+Mayús+Z'})`}
                className="flex size-9 items-center justify-center border border-line text-bone transition-colors not-first:-ml-px hover:bg-bone hover:text-coal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7bff] disabled:cursor-not-allowed disabled:text-mute/50 disabled:hover:bg-transparent"
              >
                <Icon size={15} aria-hidden="true" />
              </button>
            ))}
          </div>
          <SaveStatus status={autosave.status} sinRespaldo={autosave.sinRespaldo} onRetry={autosave.retry} />
          <button
            type="button"
            onClick={() => setSummary(true)}
            className="label flex shrink-0 items-center justify-center gap-2 border border-bone bg-bone px-3 py-2 text-coal transition-colors hover:bg-transparent hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7bff] active:bg-transparent active:text-bone"
          >
            <Receipt size={14} aria-hidden="true" />
            <span className="max-sm:sr-only">Ver resumen</span>
          </button>
          <Summary
            open={summary}
            onClose={() => setSummary(false)}
            project={{ id: project.id, doc }}
            status={autosave.status}
            onOpen={() => void autosave.flush()}
            onRetry={autosave.retry}
            onWhatsapp={openWhatsapp}
          />
        </header>

        {desktop && (
          <aside aria-label="Biblioteca" className="min-h-0 border-r border-line">
            {library}
          </aside>
        )}

        <div className="flex min-h-0 min-w-0 flex-col">
          <ScreenTabs
            screens={doc.screens}
            activeId={screen.id}
            onSelect={(id) => dispatch({ type: 'screen', id })}
            onAdd={() => edit({ type: 'addScreen' })}
            onRename={(id, name) => edit({ type: 'renameScreen', id, name })}
            onRemove={(id) => edit({ type: 'removeScreen', id })}
          />
          <section
            aria-label="Lienzo"
            className="min-h-0 flex-1 bg-[radial-gradient(rgb(244_235_217/0.07)_1px,transparent_1px)] [background-size:18px_18px] p-3 max-lg:overflow-auto max-lg:overscroll-contain max-lg:[&_[data-zone]]:overscroll-contain lg:p-6"
          >
            <Canvas doc={doc} screen={screen} selectedId={selectedId} onSelect={pick} onAction={act} line={line} />
          </section>
          <p role="status" aria-live="polite" className="label min-h-7 shrink-0 truncate border-t border-line px-4 py-1 lg:min-h-8 lg:py-2 text-mute">
            {state.note}
          </p>
        </div>

        <aside aria-label="Panel del bloque" onFocus={reveal} className="flex min-h-0 flex-col border-t border-line lg:border-t-0 lg:border-l">
          <div ref={tabs} role="tablist" aria-label="Panel" className="flex shrink-0 border-b border-line">
            {panelTabs.map(([id, label]) => (
              <button
                key={id}
                id={`panel-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={current === id}
                aria-controls={id === 'biblioteca' ? 'panel-biblioteca' : 'panel-body'}
                tabIndex={current === id ? 0 : -1}
                onClick={() => setTab(id)}
                onKeyDown={onTabKey}
                className="label min-h-10 min-w-0 flex-1 border-b-2 border-transparent px-1 tracking-[0.08em] text-mute transition-colors hover:text-bone focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2f7bff] aria-selected:border-[#2f7bff] aria-selected:text-bone lg:px-0 lg:tracking-[0.16em]"
              >
                {label}
              </button>
            ))}
          </div>
          {!desktop && (
            <div id="panel-biblioteca" role="tabpanel" aria-labelledby="panel-tab-biblioteca" hidden={tab !== 'biblioteca'} className="min-h-0 flex-1">
              {library}
            </div>
          )}
          <div
            id="panel-body"
            role="tabpanel"
            aria-labelledby={`panel-tab-${body}`}
            hidden={!desktop && tab === 'biblioteca'}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 max-lg:pb-[calc(1rem+env(safe-area-inset-bottom))]"
          >
            {body === 'bloque' && (
              <Inspector block={selected} screen={screen} onProp={(id, key, value) => edit({ type: 'setProp', screenId: screen.id, id, key, value })} onAction={act} />
            )}
            {body === 'estilo' && (
              <StylePanel
                doc={doc}
                onName={(name) => edit({ type: 'rename', name })}
                onPalette={(palette) => edit({ type: 'setPalette', palette })}
                onFont={(font) => edit({ type: 'setFont', font })}
                onRadius={(radius) => edit({ type: 'setRadius', radius })}
              />
            )}
            {body === 'capas' && <Layers screen={screen} selectedId={selectedId} onSelect={(id) => dispatch({ type: 'select', id })} onAction={act} line={line} />}
          </div>
        </aside>
        <SaveDialogs userId={userId} project={project} autosave={autosave} onReady={() => setReady(true)} onLoad={(d) => dispatch({ type: 'load', doc: d })} />
      </main>
      <DragOverlay dropAnimation={null} modifiers={[nearPointer]}>
        {drag && (
          <span className="label inline-block border border-[#2f7bff] bg-coal px-3 py-2 whitespace-nowrap text-bone shadow-[0_8px_24px_rgb(0_0_0/0.45)]">
            {nameOfDrag(drag.id)}
          </span>
        )}
      </DragOverlay>
    </DndContext>
  )
}

/** Inline project name: Enter or blur commits, Escape restores. Remounted (key) when the name changes. */
function NameField({ value, onCommit }: { value: string; onCommit: (name: string) => void }) {
  const [draft, setDraft] = useState(value)
  const commit = () => {
    if (draft.trim() && draft !== value) onCommit(draft)
    else setDraft(value)
  }
  return (
    <input
      aria-label="Nombre del proyecto"
      value={draft}
      maxLength={80}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          setDraft(value)
          requestAnimationFrame(() => (e.target as HTMLInputElement).blur())
        }
      }}
      className="min-w-24 max-w-md border-b border-transparent [field-sizing:content] bg-transparent py-1 text-lg font-medium text-bone transition-colors hover:border-line focus:border-[#2f7bff] focus:outline-none max-lg:max-w-none max-lg:flex-1 max-lg:basis-0 max-lg:truncate max-lg:[field-sizing:fixed]"
    />
  )
}
