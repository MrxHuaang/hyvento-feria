import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'wouter'
import { AppWindow, DeviceMobile, Globe, type Icon } from '@phosphor-icons/react'
import { Woodcut } from '../../../components/Art.tsx'
import { LIMITS, type Platform } from '../domain/project.ts'
import type { ProjectSummary } from '../domain/repository.ts'
import { errorText, Modal, NewProjectDialog } from './NewProjectDialog.tsx'
import { useProjects } from './ProjectsProvider.tsx'

const MAX_PROJECTS = 20
const PLATFORM: Record<Platform, { label: string; Icon: Icon }> = {
  web: { label: 'Web', Icon: Globe },
  escritorio: { label: 'Escritorio', Icon: AppWindow },
  movil: { label: 'Móvil', Icon: DeviceMobile },
}

type Load = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; items: ProjectSummary[] }
type Target = { kind: 'rename' | 'delete'; project: ProjectSummary }

// `updatedAt` is opaque: the Date is built only to format it, never to compare or send back.
function editedLabel(s: string): string {
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? '' : `Editado el ${d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })}`
}

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone'

export function ProjectsPage() {
  const repo = useProjects()
  const [load, setLoad] = useState<Load>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [creating, setCreating] = useState(false)
  const [target, setTarget] = useState<Target | null>(null)

  useEffect(() => {
    let alive = true
    repo.list().then(
      (items) => alive && setLoad({ status: 'ready', items }),
      (e: unknown) => alive && setLoad({ status: 'error', message: errorText(e) }),
    )
    return () => {
      alive = false
    }
  }, [repo, attempt])

  const reload = () => setAttempt((n) => n + 1)
  const retry = () => {
    setLoad({ status: 'loading' })
    reload()
  }
  const done = () => {
    setTarget(null)
    reload()
  }
  const items = load.status === 'ready' ? load.items : []
  const full = items.length >= MAX_PROJECTS

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-7xl px-4 py-8 text-bone sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <h1 className="display-narrow text-5xl sm:text-7xl">Mis proyectos</h1>
        <button
          type="button"
          className="btn btn-solid"
          disabled={full || load.status !== 'ready'}
          aria-describedby={full ? 'quota' : undefined}
          onClick={() => setCreating(true)}
        >
          Nuevo proyecto
        </button>
      </div>
      {full && (
        <p id="quota" className="mt-4 text-sm text-mute">
          Llegaste al máximo de {MAX_PROJECTS} proyectos. Elimina uno para crear otro.
        </p>
      )}

      {load.status === 'loading' && <p role="status" className="mt-10 text-mute">Cargando tus proyectos…</p>}
      {load.status === 'error' && (
        <div role="alert" className="mt-10 max-w-md">
          <p className="text-mute">{load.message}</p>
          <button type="button" className="btn mt-4" onClick={retry}>Reintentar</button>
        </div>
      )}
      {load.status === 'ready' && items.length === 0 && (
        <section className="mx-auto mt-12 flex max-w-md flex-col items-center text-center">
          <Woodcut name="estrella" className="size-32 text-bone" />
          <p className="mt-6 text-mute">Aún no tienes proyectos. Elige una plataforma, ponle nombre y empieza a armarlo.</p>
          <button type="button" className="btn btn-solid mt-6" onClick={() => setCreating(true)}>Crea tu primer proyecto</button>
        </section>
      )}
      {load.status === 'ready' && items.length > 0 && (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <ProjectCard key={p.id} project={p} onAction={(kind) => setTarget({ kind, project: p })} />
          ))}
        </ul>
      )}

      <NewProjectDialog open={creating} onClose={() => setCreating(false)} />
      <Modal open={target?.kind === 'rename'} onClose={() => setTarget(null)} labelledBy="rename-title">
        {target?.kind === 'rename' && <RenameForm project={target.project} onClose={() => setTarget(null)} onDone={done} />}
      </Modal>
      <Modal open={target?.kind === 'delete'} onClose={() => setTarget(null)} labelledBy="delete-title">
        {target?.kind === 'delete' && <DeleteForm project={target.project} onClose={() => setTarget(null)} onDone={done} />}
      </Modal>
    </main>
  )
}

function ProjectCard({ project: p, onAction }: { project: ProjectSummary; onAction: (kind: Target['kind']) => void }) {
  const { label, Icon } = PLATFORM[p.platform]
  return (
    <li className="relative flex min-w-0 flex-col border border-line bg-coal-2 p-4 transition-colors focus-within:border-bone hover:border-bone">
      <span className="label inline-flex items-center gap-2 text-mute">
        <Icon size={18} aria-hidden="true" />
        {label}
      </span>
      <h2 className="display-narrow mt-3 text-3xl [overflow-wrap:anywhere]">
        {/* Stretched link: the whole card opens the project, the actions sit above it. */}
        <Link href={`/app/p/${p.id}`} className={`after:absolute after:inset-0 ${focus}`}>{p.name}</Link>
      </h2>
      <p className="mt-2 text-sm text-mute">{editedLabel(p.updatedAt)}</p>
      {p.whatsappAt && <p className="label mt-2 w-fit border border-line px-2 py-1">Abierto en WhatsApp</p>}
      <div className="relative z-10 mt-4 flex gap-4 border-t border-line pt-3 text-sm">
        <button type="button" className={`underline underline-offset-4 ${focus}`} aria-label={`Renombrar ${p.name}`} onClick={() => onAction('rename')}>Renombrar</button>
        <button type="button" className={`underline underline-offset-4 ${focus}`} aria-label={`Eliminar ${p.name}`} onClick={() => onAction('delete')}>Eliminar</button>
      </div>
    </li>
  )
}

function useAction(onDone: () => void) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await fn()
      onDone()
    } catch (e) {
      setError(errorText(e))
      setBusy(false)
    }
  }
  return { busy, error, run }
}

function RenameForm({ project, onClose, onDone }: { project: ProjectSummary; onClose: () => void; onDone: () => void }) {
  const repo = useProjects()
  const [name, setName] = useState(project.name)
  const [invalid, setInvalid] = useState(false)
  const { busy, error, run } = useAction(onDone)

  function submit(e: FormEvent) {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return setInvalid(true)
    void run(async () => {
      const current = await repo.get(project.id)
      await repo.save(project.id, { ...current.doc, name: clean }, current.updatedAt)
    })
  }

  return (
    <form onSubmit={submit} noValidate>
      <h2 id="rename-title" className="deco text-2xl">Renombrar proyecto</h2>
      <label htmlFor="rename-name" className="label mt-6 block text-mute">Nombre</label>
      <input
        id="rename-name"
        className="field"
        value={name}
        maxLength={LIMITS.name.max}
        required
        autoComplete="off"
        onChange={(e) => {
          setName(e.target.value)
          setInvalid(false)
        }}
      />
      <p role="alert" className="mt-4 min-h-5 text-sm">{invalid ? 'Escribe un nombre para el proyecto.' : error}</p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn btn-solid" disabled={busy}>Guardar</button>
      </div>
    </form>
  )
}

function DeleteForm({ project, onClose, onDone }: { project: ProjectSummary; onClose: () => void; onDone: () => void }) {
  const repo = useProjects()
  const { busy, error, run } = useAction(onDone)
  return (
    <div>
      <h2 id="delete-title" className="deco text-2xl">Eliminar proyecto</h2>
      <p className="mt-4 text-mute [overflow-wrap:anywhere]">¿Seguro que quieres eliminar «{project.name}»? No se puede deshacer.</p>
      <p role="alert" className="mt-4 min-h-5 text-sm">{error}</p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn" onClick={onClose}>Cancelar</button>
        <button type="button" className="btn btn-solid" disabled={busy} onClick={() => void run(() => repo.remove(project.id))}>Eliminar</button>
      </div>
    </div>
  )
}
