// Save state in the editor's top bar (plan.md §9.4). Not a role="status": the editor already has one for edits.
import type { SaveStatus as Status } from './useAutosave'

const TEXT: Record<Status, string> = {
  guardado: 'Guardado',
  pendiente: 'Guardando…',
  guardando: 'Guardando…',
  error: 'Sin guardar ·',
  conflicto: 'Sin guardar',
}

export function SaveStatus({ status, sinRespaldo, onRetry }: { status: Status; sinRespaldo: boolean; onRetry: () => void }) {
  const failed = status === 'error' || status === 'conflicto'
  return (
    <div aria-live="polite" className={`flex min-w-0 items-center gap-2 text-[12px] ${failed ? 'text-bone' : 'text-mute'}`}>
      <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${failed ? 'bg-[#ff6b5b]' : status === 'guardado' ? 'bg-bone/60' : 'bg-[#2f7bff]'}`} />
      <span className="truncate">{TEXT[status]}</span>
      {status === 'error' && (
        <button type="button" onClick={onRetry} className="label shrink-0 underline underline-offset-4 hover:text-bone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7bff]">
          Reintentar
        </button>
      )}
      {sinRespaldo && <span className="label shrink-0 border border-line px-2 py-1 text-mute">Sin respaldo local</span>}
    </div>
  )
}
