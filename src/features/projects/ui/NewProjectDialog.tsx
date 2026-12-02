import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useLocation } from 'wouter'
import { Woodcut, type ObjectName } from '../../../components/Art.tsx'
import { LIMITS, newProject, PLATFORMS, type Platform } from '../domain/project.ts'
import { messageForProject, ProjectError } from '../domain/repository.ts'
import { useProjects } from './ProjectsProvider.tsx'

/**
 * Native modal <dialog>. Escape asks to close (the parent's state decides); on close focus goes
 * back to whatever opened it. Children mount only while open, so forms start clean each time.
 * The element marked `data-autofocus` gets the focus once the dialog is open (autoFocus on a dialog that
 * is still closed is not reliable: the browser may give the focus to the first button instead).
 */
export function Modal({ open, onClose, labelledBy, children }: { open: boolean; onClose: () => void; labelledBy: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d || !open) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    d.showModal()
    d.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => {
      d.close()
      opener?.focus()
    }
  }, [open])
  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      className="m-auto w-[min(92vw,36rem)] border border-line bg-coal-2 p-5 text-bone backdrop:bg-black/70 sm:p-7"
    >
      {open && children}
    </dialog>
  )
}

const OPTIONS: Record<Platform, { title: string; text: string; art: ObjectName }> = {
  web: { title: 'Web', text: 'Una página o tienda que se abre en el navegador', art: 'sol' },
  escritorio: { title: 'Escritorio', text: 'Un programa con ventanas para el computador', art: 'llave' },
  movil: { title: 'Móvil', text: 'Una app para el teléfono', art: 'campana' },
}

export function errorText(e: unknown): string {
  return messageForProject(e instanceof ProjectError ? e.code : 'desconocido')
}

export function NewProjectDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="new-project-title">
      <NewProjectForm onClose={onClose} />
    </Modal>
  )
}

function NewProjectForm({ onClose }: { onClose: () => void }) {
  const repo = useProjects()
  const [, navigate] = useLocation()
  const [name, setName] = useState('')
  const [platform, setPlatform] = useState<Platform>('web')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const group = useId()

  async function submit(e: FormEvent) {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return setError('Escribe un nombre para el proyecto.')
    setBusy(true)
    setError(null)
    try {
      const p = await repo.create(newProject(platform, clean))
      navigate(`/app/p/${p.id}`)
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <h2 id="new-project-title" className="deco text-2xl sm:text-3xl">Nuevo proyecto</h2>
      <label htmlFor="new-project-name" className="label mt-6 block text-mute">Nombre</label>
      <input
        id="new-project-name"
        className="field"
        value={name}
        maxLength={LIMITS.name.max}
        required
        autoComplete="off"
        onChange={(e) => setName(e.target.value)}
      />
      <fieldset className="mt-6 min-w-0">
        <legend className="label text-mute">Plataforma</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {PLATFORMS.map((p) => (
            <label
              key={p}
              className="relative flex min-w-0 cursor-pointer gap-3 border border-line p-3 transition-colors hover:border-bone has-[:checked]:border-bone has-[:checked]:bg-bone has-[:checked]:text-coal has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bone sm:flex-col"
            >
              <input type="radio" name={group} value={p} checked={platform === p} onChange={() => setPlatform(p)} className="sr-only" />
              <Woodcut name={OPTIONS[p].art} className="size-12 shrink-0 sm:size-14" />
              <span className="min-w-0">
                <span className="display-narrow block text-xl">{OPTIONS[p].title}</span>
                <span className="mt-1 block text-sm leading-snug opacity-80">{OPTIONS[p].text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <p role="alert" className="mt-4 min-h-5 text-sm text-bone">{error}</p>
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn" onClick={onClose}>Cancelar</button>
        <button type="submit" className="btn btn-solid" disabled={busy}>{busy ? 'Creando…' : 'Crear proyecto'}</button>
      </div>
    </form>
  )
}
