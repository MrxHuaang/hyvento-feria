// Component library of the editor (plan.md §9.1): the platform's components by category, a search box
// and one card per component. Cards are buttons: click or Enter adds; a refused card stays focusable
// (aria-disabled) and shows why. «Personalizado» is always last and never filtered out. Below 1024 px it
// lives in the editor's bottom panel: two columns of cards, tapping adds.
// Drag (plan.md §9.3): a card drags with the mouse or a long press (lib:). With the keyboard, Enter adds at once
// and Space starts the placement mode that Editor drives through `onCardKey` (not dnd-kit's keyboard sensor).
import { useDraggable } from '@dnd-kit/core'
import { MagnifyingGlass } from '@phosphor-icons/react'
import { useId, useState, type KeyboardEvent } from 'react'
import { pts } from '../../lib/config'
import { forPlatform, lookup } from '../catalog/registry'
import type { Category, ComponentDef } from '../catalog/types'
import type { Platform, Screen } from '../projects/domain/project'
import { canAdd, motivoText } from '../projects/domain/zones'
import { libId } from './dnd/ids'

const TITLES: Record<Category, string> = {
  estructura: 'Estructura',
  navegacion: 'Navegación',
  contenido: 'Contenido',
  datos: 'Datos',
  formularios: 'Formularios',
  comercio: 'Comercio',
  comunicacion: 'Comunicación',
  personalizado: 'A tu medida',
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

interface CardProps {
  screen: Screen
  onAdd: (type: string) => void
  /** Card being placed with the keyboard. */
  picked?: string | null
  onCardKey?: (type: string, e: KeyboardEvent) => void
  onCardBlur?: (type: string) => void
}

export function Library({ platform, ...card }: { platform: Platform } & CardProps) {
  const hint = useId()
  const [query, setQuery] = useState('')
  const q = fold(query.trim())
  const groups = forPlatform(platform)
    .map((g) => ({ ...g, items: g.category === 'personalizado' || !q ? g.items : g.items.filter((d) => fold(`${d.name} ${d.hint}`).includes(q)) }))
    .filter((g) => g.items.length)
  const matches = groups.some((g) => g.category !== 'personalizado')

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-line px-4 pt-1 pb-1 lg:pt-4 lg:pb-3">
        <h2 className="label text-mute max-lg:sr-only">Biblioteca</h2>
        <label className="flex lg:mt-3 items-center gap-2 border-b border-bone/30 focus-within:border-[#2f7bff]">
          <MagnifyingGlass size={16} aria-hidden="true" className="shrink-0 text-mute" />
          <span className="sr-only">Buscar componentes</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar…"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm text-bone placeholder:text-mute/70 focus:outline-none"
          />
        </label>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 max-lg:pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {!matches && <p className="mt-4 text-[13px] text-mute">Nada coincide con «{query.trim()}». Descríbelo en un componente a tu medida.</p>}
        {groups.map((g) => (
          <section key={g.category} aria-label={TITLES[g.category]} className="mt-4">
            <h3 className="label mb-2 text-mute/80">{TITLES[g.category]}</h3>
            <ul className="grid gap-1.5 max-lg:grid-cols-2">
              {g.items.map((def) => (
                <li key={def.id}>
                  <Card def={def} hint={hint} {...card} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p id={hint} hidden>
          Intro la añade. Espacio la toma para elegir dónde colocarla con las flechas.
        </p>
      </div>
    </div>
  )
}

function Card({ def, hint, screen, onAdd, picked, onCardKey, onCardBlur }: { def: ComponentDef; hint: string } & CardProps) {
  const why = useId()
  const can = canAdd(screen, def.id, lookup)
  const { setNodeRef, listeners } = useDraggable({ id: libId(def.id), disabled: !can.ok })
  const Glyph = def.icon
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      data-dnd={libId(def.id)}
      aria-disabled={can.ok ? undefined : true}
      aria-describedby={can.ok ? hint : why}
      onClick={() => can.ok && picked !== def.id && onAdd(def.id)}
      onKeyDown={(e) => can.ok && onCardKey?.(def.id, e)}
      // Space would click on release: it belongs to the placement mode
      onKeyUp={(e) => e.key === ' ' && e.preventDefault()}
      onBlur={() => onCardBlur?.(def.id)}
      className={`group flex h-full w-full items-start gap-3 border p-2.5 text-left select-none [-webkit-touch-callout:none] max-lg:flex-col max-lg:gap-2 transition-[border-color,background-color,transform] ${
        can.ok ? 'border-line hover:border-bone/60 hover:bg-coal-2 active:scale-[0.98]' : 'cursor-not-allowed border-dashed border-line/70'
      } ${picked === def.id ? 'border-[#2f7bff] outline-2 outline-[#2f7bff]' : ''}`}
    >
      <span className={`grid size-9 shrink-0 place-items-center border border-line ${can.ok ? 'text-bone group-hover:border-[#2f7bff] group-hover:text-[#2f7bff]' : 'text-mute/60'}`}>
        <Glyph size={18} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 max-lg:w-full">
        <span className="flex items-baseline justify-between gap-2 max-lg:flex-col max-lg:gap-0.5">
          <span className={`truncate text-[13px] max-lg:whitespace-normal font-medium ${can.ok ? 'text-bone' : 'text-mute'}`}>{def.name}</span>
          <span className="shrink-0 text-[11px] text-mute tabular-nums">{def.price === null ? 'A cotizar' : pts(def.price)}</span>
        </span>
        <span className="mt-0.5 block text-[12px] leading-snug text-mute max-lg:line-clamp-2">{def.hint}</span>
        {!can.ok && (
          <span id={why} className="mt-1.5 block text-[12px] leading-snug text-bone/85">
            {motivoText(can.motivo, lowerFirst(def.name))}
          </span>
        )}
      </span>
    </button>
  )
}
