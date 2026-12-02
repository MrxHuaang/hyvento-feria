// «Capas» tab (plan.md §9.1): the screen's blocks grouped by zone (same rule as zones.ts). Choose, hide or
// show, remove and move up or down inside the block's own zone; or drag a row by its handle (lay:, plan.md §9.3),
// one sortable list per zone.
import { useDndContext } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ArrowDown, ArrowUp, DotsSixVertical, Eye, EyeSlash, Trash, type Icon } from '@phosphor-icons/react'
import { REGISTRY, lookup } from '../catalog/registry'
import type { Block, Screen } from '../projects/domain/project'
import { FIXED_ZONES, layout, zoneOf, type Zone } from '../projects/domain/zones'
import { blockAction, lineMark, type BlockAction, type Line } from './Canvas'
import { layId, parseId } from './dnd/ids'

const TITLES: Record<Zone, string> = { superior: 'Arriba (fijo)', lateral: 'Lateral (fijo)', contenido: 'Contenido', inferior: 'Abajo (fijo)', flotante: 'Flotante (fijo)' }
const ZONES: readonly Zone[] = ['superior', 'lateral', 'contenido', 'inferior', 'flotante']
const tool = 'grid size-8 shrink-0 place-items-center text-mute transition-colors hover:text-bone focus-visible:outline-2 focus-visible:outline-[#2f7bff] disabled:opacity-35 disabled:hover:text-mute'

export function Layers({
  screen,
  selectedId,
  onSelect,
  onAction,
  line = null,
}: {
  screen: Screen
  selectedId: string | null
  onSelect: (id: string) => void
  onAction: (kind: BlockAction, id: string) => void
  line?: Line | null
}) {
  // While a row is dragged only the rows of its own zone stay targets.
  const { active } = useDndContext()
  const a = active ? parseId(String(active.id)) : null
  const dragZone = a?.kind === 'lay' ? zoneOf(screen.blocks.find((b) => b.id === a.value)?.type ?? '', lookup) : null
  const groups = layout(screen, lookup)
  const mark = line ? lineMark(groups[line.zone], line.index) : null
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
            <SortableContext
              id={`lay-${zone}`}
              items={items.map((b) => layId(b.id))}
              strategy={verticalListSortingStrategy}
              disabled={{ draggable: !movable, droppable: !!active && dragZone !== zone }}
            >
              <ul className="mt-2 grid gap-1">
                {items.map((b) => (
                  <Row
                    key={b.id}
                    block={b}
                    screen={screen}
                    movable={movable}
                    selected={b.id === selectedId}
                    line={mark?.[0] === b.id ? mark[1] : undefined}
                    onSelect={onSelect}
                    onAction={onAction}
                  />
                ))}
              </ul>
            </SortableContext>
          </section>
        )
      })}
    </div>
  )
}

function Row({
  block: b,
  screen,
  movable,
  selected,
  line,
  onSelect,
  onAction,
}: {
  block: Block
  screen: Screen
  movable: boolean
  selected: boolean
  line?: 'antes' | 'despues'
  onSelect: (id: string) => void
  onAction: (kind: BlockAction, id: string) => void
}) {
  const name = REGISTRY.get(b.type)?.name ?? 'Componente no disponible'
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } = useSortable({
    id: layId(b.id),
    attributes: { roleDescription: 'capa movible' },
  })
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
    <li ref={setNodeRef} data-dnd={layId(b.id)} data-line={line} className={`relative flex items-center border ${selected ? 'border-[#2f7bff]' : 'border-line'} ${isDragging ? 'opacity-50' : ''}`}>
      {movable && (
        <button
          ref={setActivatorNodeRef}
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Mover ${name}`}
          title="Arrastrar"
          className={`${tool} cursor-grab touch-none select-none [-webkit-touch-callout:none] active:cursor-grabbing`}
        >
          <DotsSixVertical size={15} weight="bold" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        aria-pressed={selected}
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
}
