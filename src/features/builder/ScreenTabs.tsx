// Screen tabs above the canvas (plan.md §9.1): switch, add (up to 8), rename (double click or the pencil)
// and remove with confirmation; the last screen cannot be removed.
import { PencilSimple, Plus, Trash } from '@phosphor-icons/react'
import { useRef, useState, type KeyboardEvent } from 'react'
import { LIMITS, type Screen } from '../projects/domain/project'

const tool = 'grid size-8 shrink-0 place-items-center text-mute transition-colors hover:text-bone disabled:opacity-35 disabled:hover:text-mute'

export function ScreenTabs({
  screens,
  activeId,
  onSelect,
  onAdd,
  onRename,
  onRemove,
}: {
  screens: readonly Screen[]
  activeId: string
  onSelect: (id: string) => void
  onAdd: () => void
  onRename: (id: string, name: string) => void
  onRemove: (id: string) => void
}) {
  const [editing, setEditing] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const list = useRef<HTMLDivElement>(null)
  const active = screens.find((s) => s.id === activeId) ?? screens[0]
  const full = screens.length >= LIMITS.screens.max
  const last = screens.length <= LIMITS.screens.min

  // Roving focus of the tablist: arrows, Home and End.
  const onKey = (e: KeyboardEvent, i: number) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: screens.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    const s = screens[(to + screens.length) % screens.length]
    onSelect(s.id)
    list.current?.querySelector<HTMLElement>(`[data-screen="${s.id}"]`)?.focus()
  }

  if (confirming)
    return (
      <div className="flex min-h-11 items-center gap-3 border-b border-line px-4 text-sm" role="alertdialog" aria-label="Eliminar pantalla">
        <p className="min-w-0 flex-1 truncate">
          ¿Eliminar «{active.name}»{active.blocks.length ? ` y sus ${active.blocks.length} bloques` : ''}?
        </p>
        <button
          type="button"
          autoFocus
          onClick={() => {
            setConfirming(false)
            onRemove(active.id)
          }}
          className="label border border-bone bg-bone px-3 py-1.5 text-coal"
        >
          Eliminar
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="label border border-line px-3 py-1.5 text-mute hover:text-bone">
          Cancelar
        </button>
      </div>
    )

  return (
    <div className="flex min-h-11 items-stretch gap-1 border-b border-line pr-2 pl-2">
      <div ref={list} role="tablist" aria-label="Pantallas" className="no-scrollbar flex min-w-0 items-stretch overflow-x-auto">
        {screens.map((s, i) =>
          editing === s.id ? (
            <NameInput
              key={s.id}
              value={s.name}
              onDone={(name) => {
                setEditing(null)
                if (name !== null) onRename(s.id, name)
              }}
            />
          ) : (
            <button
              key={s.id}
              type="button"
              role="tab"
              data-screen={s.id}
              aria-selected={s.id === active.id}
              tabIndex={s.id === active.id ? 0 : -1}
              onClick={() => onSelect(s.id)}
              onDoubleClick={() => setEditing(s.id)}
              onKeyDown={(e) => onKey(e, i)}
              className="relative max-w-44 shrink-0 truncate px-3 text-[13px] text-mute transition-colors hover:text-bone focus-visible:outline-offset-[-3px] aria-selected:text-bone aria-selected:after:absolute aria-selected:after:inset-x-3 aria-selected:after:bottom-0 aria-selected:after:h-0.5 aria-selected:after:bg-[#2f7bff]"
            >
              {s.name}
            </button>
          ),
        )}
      </div>
      <button type="button" onClick={onAdd} disabled={full} aria-label="Añadir pantalla" title={full ? `Máximo ${LIMITS.screens.max} pantallas` : 'Añadir pantalla'} className={`${tool} self-center`}>
        <Plus size={16} aria-hidden="true" />
      </button>
      <span className="flex-1" />
      <button type="button" onClick={() => setEditing(active.id)} aria-label={`Renombrar ${active.name}`} title="Renombrar pantalla" className={`${tool} self-center`}>
        <PencilSimple size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={last}
        aria-label={`Eliminar ${active.name}`}
        title={last ? 'Un proyecto tiene al menos una pantalla' : 'Eliminar pantalla'}
        className={`${tool} self-center`}
      >
        <Trash size={16} aria-hidden="true" />
      </button>
    </div>
  )
}

/** Inline name editor: Enter or blur commits, Escape cancels (null). */
function NameInput({ value, onDone }: { value: string; onDone: (name: string | null) => void }) {
  const [draft, setDraft] = useState(value)
  const done = useRef(false)
  const finish = (name: string | null) => {
    if (done.current) return
    done.current = true
    onDone(name)
  }
  return (
    <input
      autoFocus
      aria-label="Nombre de la pantalla"
      value={draft}
      maxLength={LIMITS.screenName.max}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={() => finish(draft)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') finish(draft)
        if (e.key === 'Escape') finish(null)
      }}
      className="w-36 shrink-0 self-center border-b border-[#2f7bff] bg-transparent px-2 py-1 text-[13px] text-bone focus:outline-none"
    />
  )
}
