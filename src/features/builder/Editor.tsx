// The project editor at /app/p/:id (plan.md §9.1, §9.4). Only composes: the loader fetches and normalizes the
// project, the workbench keeps the document in a reducer over reduce(), autosaves it and lays out top bar,
// library, screen tabs + canvas and the right panel. Desktop layout only; the phone layout arrives with T41.
import { ArrowClockwise, Receipt } from '@phosphor-icons/react'
import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'wouter'
import { useSession } from '../auth/ui/AuthProvider'
import { REGISTRY, lookup } from '../catalog/registry'
import { newId, type Platform, type Project, type ProjectDoc, type Screen } from '../projects/domain/project'
import { reduce, normalizeDoc, type Action } from '../projects/domain/reducer'
import { ProjectError, messageForProject } from '../projects/domain/repository'
import { layout, motivoText, zoneOf } from '../projects/domain/zones'
import { useProjects } from '../projects/ui/ProjectsProvider'
import { Canvas, blockAction, type BlockAction } from './Canvas'
import { Inspector } from './Inspector'
import { Layers } from './Layers'
import { Library } from './Library'
import { SaveDialogs } from './SaveDialogs'
import { SaveStatus } from './SaveStatus'
import { ScreenTabs } from './ScreenTabs'
import { StylePanel } from './StylePanel'
import { Summary } from './Summary'
import { useAutosave } from './useAutosave'

// 3.6875rem is AppShell's sticky header: the editor fills the rest of the viewport without page scroll.
const PLATFORM: Record<Platform, string> = { web: 'Web', escritorio: 'Escritorio', movil: 'Móvil' }
const nameOf = (type: string) => REGISTRY.get(type)?.name ?? 'Componente no disponible'
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)


type Load = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error'; message: string } | { kind: 'ready'; project: Project; doc: ProjectDoc }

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

  if (load.kind === 'ready' && userId) return <Workbench key={load.project.id} userId={userId} project={load.project} initial={load.doc} />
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

// ---- Editor state: the document plus what the UI points at -------------------------------------------

interface EditorState {
  doc: ProjectDoc
  screenId: string
  selectedId: string | null
  note: string // last status-line message (aria-live)
}

type EditorEvent =
  | { type: 'edit'; action: Action }
  | { type: 'select'; id: string | null }
  | { type: 'screen'; id: string }
  | { type: 'load'; doc: ProjectDoc }

function editorReducer(s: EditorState, e: EditorEvent): EditorState {
  if (e.type === 'select') return { ...s, selectedId: e.id }
  if (e.type === 'screen') return { ...s, screenId: e.id, selectedId: null }
  if (e.type === 'load') {
    if (e.doc === s.doc) return s
    const keep = e.doc.screens.some((x) => x.id === s.screenId)
    return { ...s, doc: e.doc, screenId: keep ? s.screenId : e.doc.screens[0].id, selectedId: null }
  }

  const a = e.action
  const r = reduce(s.doc, a, lookup)
  const screen = s.doc.screens.find((x) => x.id === s.screenId)
  const blockType = a.type === 'addBlock' ? a.blockType : screen?.blocks.find((b) => 'id' in a && b.id === a.id)?.type
  const name = blockType ? nameOf(blockType) : ''
  if (r.motivo) return { ...s, note: motivoText(r.motivo, lowerFirst(name)) }
  if (r.doc === s.doc) return s

  const next = { ...s, doc: r.doc }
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

// ---- Workbench: the desktop composition ---------------------------------------------------------------

type PanelTab = 'bloque' | 'estilo' | 'capas'
const PANEL_TABS: readonly (readonly [PanelTab, string])[] = [['bloque', 'Bloque'], ['estilo', 'Estilo'], ['capas', 'Capas']]

function Workbench({ userId, project, initial }: { userId: string; project: Project; initial: ProjectDoc }) {
  const repo = useProjects()
  // Shows the normalized doc (components need normalized props). Same object as the stored one when nothing changed.
  const [start] = useState(() => (JSON.stringify(initial) === JSON.stringify(project.doc) ? project.doc : initial))
  const [state, dispatch] = useReducer(editorReducer, { doc: start, screenId: start.screens[0].id, selectedId: null, note: '' })
  const { doc, selectedId } = state
  const screen: Screen = doc.screens.find((x) => x.id === state.screenId) ?? doc.screens[0]
  const edit = (action: Action) => dispatch({ type: 'edit', action })

  const [draftId] = useState(newId) // this editor's own draft (plan.md §16.3)
  // The autosave starts on the stored doc and follows the editor's once the open decisions are made
  // (SaveDialogs calls onReady), so a doc that normalization changed is saved as an edit.
  const [ready, setReady] = useState(false)
  const autosave = useAutosave({ userId, projectId: project.id, draftId, doc: ready ? doc : project.doc, baseUpdatedAt: project.updatedAt, repo })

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

  const selected = screen.blocks.find((b) => b.id === selectedId)

  // Summary: opening it forces a save, so Hyvento always gets a reference to the latest saved version.
  const [summary, setSummary] = useState(false)
  const openWhatsapp = () => {
    repo.markWhatsapp(project.id).catch(() => {}) // a missed mark never blocks the visitor
  }

  // Right panel: choosing a block on the canvas opens «Bloque».
  const [tab, setTab] = useState<PanelTab>('bloque')
  const tabs = useRef<HTMLDivElement>(null)
  const pick = (id: string | null) => {
    dispatch({ type: 'select', id })
    if (id) setTab('bloque')
  }
  const onTabKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const at = PANEL_TABS.findIndex(([id]) => id === tab)
    const next = PANEL_TABS[(at + step + PANEL_TABS.length) % PANEL_TABS.length][0]
    setTab(next)
    tabs.current?.querySelector<HTMLElement>(`#panel-tab-${next}`)?.focus()
  }

  return (
    <main
      aria-label={`Editor de ${doc.name}`}
      className="flex min-h-[calc(100dvh-3.6875rem)] flex-col bg-coal text-bone lg:grid lg:h-[calc(100dvh-3.6875rem)] lg:grid-cols-[17.5rem_minmax(0,1fr)_18.5rem] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden"
    >
      {/* Top bar */}
      <header className="lg:col-span-3 flex min-h-13 items-center gap-3 border-b border-line px-4">
        <NameField key={doc.name} value={doc.name} onCommit={(name) => edit({ type: 'rename', name })} />
        <span className="label shrink-0 border border-line px-2 py-1 text-mute">{PLATFORM[doc.platform]}</span>
        <span className="flex-1" />
        <SaveStatus status={autosave.status} sinRespaldo={autosave.sinRespaldo} onRetry={autosave.retry} />
        <button
          type="button"
          onClick={() => setSummary(true)}
          className="label flex shrink-0 items-center gap-2 border border-bone bg-bone px-3 py-2 text-coal transition-colors hover:bg-transparent hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7bff]"
        >
          <Receipt size={14} aria-hidden="true" />
          Ver resumen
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

      <aside aria-label="Biblioteca" className="min-h-0 border-line lg:border-r">
        <Library platform={doc.platform} screen={screen} onAdd={add} />
      </aside>

      <div className="flex min-h-0 min-w-0 flex-col">
        <ScreenTabs
          screens={doc.screens}
          activeId={screen.id}
          onSelect={(id) => dispatch({ type: 'screen', id })}
          onAdd={() => edit({ type: 'addScreen' })}
          onRename={(id, name) => edit({ type: 'renameScreen', id, name })}
          onRemove={(id) => edit({ type: 'removeScreen', id })}
        />
        <section aria-label="Lienzo" className="min-h-[28rem] flex-1 bg-[radial-gradient(rgb(244_235_217/0.07)_1px,transparent_1px)] [background-size:18px_18px] p-6 lg:min-h-0">
          <Canvas doc={doc} screen={screen} selectedId={selectedId} onSelect={pick} onAction={act} />
        </section>
        <p role="status" aria-live="polite" className="label min-h-8 shrink-0 truncate border-t border-line px-4 py-2 text-mute">
          {state.note}
        </p>
      </div>

      <aside aria-label="Panel del bloque" className="flex min-h-0 flex-col border-line lg:border-l">
        <div ref={tabs} role="tablist" aria-label="Panel" className="flex shrink-0 border-b border-line">
          {PANEL_TABS.map(([id, label]) => (
            <button
              key={id}
              id={`panel-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={tab === id}
              aria-controls="panel-body"
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              onKeyDown={onTabKey}
              className="label min-h-10 flex-1 border-b-2 border-transparent text-mute transition-colors hover:text-bone focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#2f7bff] aria-selected:border-[#2f7bff] aria-selected:text-bone"
            >
              {label}
            </button>
          ))}
        </div>
        <div id="panel-body" role="tabpanel" aria-labelledby={`panel-tab-${tab}`} className="min-h-0 flex-1 overflow-y-auto p-4">
          {tab === 'bloque' && (
            <Inspector block={selected} screen={screen} onProp={(id, key, value) => edit({ type: 'setProp', screenId: screen.id, id, key, value })} onAction={act} />
          )}
          {tab === 'estilo' && (
            <StylePanel
              doc={doc}
              onName={(name) => edit({ type: 'rename', name })}
              onPalette={(palette) => edit({ type: 'setPalette', palette })}
              onFont={(font) => edit({ type: 'setFont', font })}
              onRadius={(radius) => edit({ type: 'setRadius', radius })}
            />
          )}
          {tab === 'capas' && <Layers screen={screen} selectedId={selectedId} onSelect={(id) => dispatch({ type: 'select', id })} onAction={act} />}
        </div>
      </aside>
      <SaveDialogs userId={userId} project={project} autosave={autosave} onReady={() => setReady(true)} onLoad={(d) => dispatch({ type: 'load', doc: d })} />
    </main>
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
      className="min-w-24 max-w-md border-b border-transparent [field-sizing:content] bg-transparent py-1 text-lg font-medium text-bone transition-colors hover:border-line focus:border-[#2f7bff] focus:outline-none"
    />
  )
}
