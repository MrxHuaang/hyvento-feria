// «Capas» tab (plan.md §9.1): the screen's blocks grouped by zone (same rule as zones.ts). Choose, hide or
// show, remove and move up or down inside the block's own zone.
import { ArrowDown, ArrowUp, Eye, EyeSlash, Trash, type Icon } from '@phosphor-icons/react'
import { REGISTRY, lookup } from '../catalog/registry'
import type { Screen } from '../projects/domain/project'
import { FIXED_ZONES, layout, type Zone } from '../projects/domain/zones'
import { blockAction, type BlockAction } from './Canvas'

const TITLES: Record<Zone, string> = { superior: 'Arriba (fijo)', lateral: 'Lateral (fijo)', contenido: 'Contenido', inferior: 'Abajo (fijo)' }
const ZONES: readonly Zone[] = ['superior', 'lateral', 'contenido', 'inferior']
const tool = 'grid size-8 shrink-0 place-items-center text-mute transition-colors hover:text-bone focus-visible:outline-2 focus-visible:outline-[#2f7bff] disabled:opacity-35 disabled:hover:text-mute'

export function Layers({
  screen,
  selectedId,
  onSelect,
  onAction,
}: {
  screen: Screen
  selectedId: string | null
  onSelect: (id: string) => void
  onAction: (kind: BlockAction, id: string) => void
}) {
  const groups = layout(screen, lookup)
  const shown = ZONES.filter((z) => groups[z].length > 0)
  if (!shown.length) return <p className="text-[13px] leading-relaxed text-mute">Esta pantalla aún no tiene bloques.</p>
  return (
    <div className="grid gap-6">
      {shown.map((zone) => {
        const items = groups[zone]
        // a fixed zone with a single occupant has nothing to reorder
        const movable = !(FIXED_ZONES.includes(zone) && items.length === 1)
        return (
          <section key={zone} aria-label={TITLES[zone]}>
            <h3 className="label text-mute">{TITLES[zone]}</h3>
            <ul className="mt-2 grid gap-1">
              {items.map((b) => {
                const name = REGISTRY.get(b.type)?.name ?? 'Componente no disponible'
                const btn = (kind: BlockAction, label: string, Glyph: Icon) => (
                  <button
                    type="button"
                    aria-label={`${label} ${name}`}
                    title={label}
                    disabled={blockAction(kind, b.id, screen) === null}
                    onClick={() => onAction(kind, b.id)}
                    className={tool}
                  >
                    <Glyph size={15} aria-hidden="true" />
                  </button>
                )
                return (
                  <li key={b.id} className={`flex items-center border ${b.id === selectedId ? 'border-[#2f7bff]' : 'border-line'}`}>
                    <button
                      type="button"
                      aria-pressed={b.id === selectedId}
                      onClick={() => onSelect(b.id)}
                      className={`min-h-8 min-w-0 flex-1 truncate px-2.5 text-left text-[13px] focus-visible:outline-2 focus-visible:outline-[#2f7bff] ${b.hidden ? 'text-mute line-through' : 'text-bone'}`}
                    >
                      {name}
                    </button>
                    {movable && btn('up', 'Subir', ArrowUp)}
                    {movable && btn('down', 'Bajar', ArrowDown)}
                    {btn('hide', b.hidden ? 'Mostrar' : 'Ocultar', b.hidden ? Eye : EyeSlash)}
                    {btn('remove', 'Eliminar', Trash)}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
