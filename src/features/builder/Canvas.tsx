// ScreenView plus selection, the action bar of the chosen block and drag and drop (plan.md §4.4, §9.1, §9.3).
// Every block is wrapped in a selectable element; its painted content stays inert and the action bar
// lives outside that subtree. Positions are always indexes inside the block's own zone (zones.ts).
// Drag: each block is sortable inside its zone (blk:), each painted zone is a target (zone:) and the
// insertion line is a data-line mark that index.css paints.
import { useDndContext, useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { ArrowDown, ArrowUp, CopySimple, DotsSixVertical, EyeSlash, Trash, type Icon } from '@phosphor-icons/react'
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from 'react'
import { REGISTRY, lookup } from '../catalog/registry'
import { themeVars } from '../catalog/theme'
import type { Block, ProjectDoc, Screen } from '../projects/domain/project'
import type { Action } from '../projects/domain/reducer'
import { canAdd, layout, reorderable, zoneOf, type Zone } from '../projects/domain/zones'
import { blkId, parseId, zoneId } from './dnd/ids'
import { FrameFor, ScreenView } from './ScreenView'
import { useBuildAnimation } from './useBuildAnimation'

export type BlockAction = 'up' | 'down' | 'duplicate' | 'hide' | 'remove'

/** Reducer action for a toolbar action; null when it does not apply (e.g. «subir» on the first of its zone). */
// eslint-disable-next-line react-refresh/only-export-components
export function blockAction(kind: BlockAction, id: string, screen: Screen): Action | null {
  const block = screen.blocks.find((b) => b.id === id)
  if (!block) return null
  const screenId = screen.id
  switch (kind) {
    case 'up':
    case 'down': {
      const zone = layout(screen, lookup)[zoneOf(block.type, lookup)]
      const index = zone.indexOf(block) + (kind === 'up' ? -1 : 1)
      return index < 0 || index >= zone.length ? null : { type: 'moveBlock', screenId, id, index }
    }
    case 'duplicate': return canAdd(screen, block.type, lookup).ok ? { type: 'duplicateBlock', screenId, id } : null
    case 'hide': return { type: 'toggleHidden', screenId, id }
    case 'remove': return { type: 'removeBlock', screenId, id }
  }
}

/** Insertion line: before position `index` of `zone`, counted over every block of the zone (hidden ones too). */
export interface Line {
  zone: Zone
  index: number
  follow?: boolean // keyboard placement: keep the line in view
}

/** The block that carries the line at `index` of one zone's `blocks`: the first shown at or after it, else the last shown. */
// eslint-disable-next-line react-refresh/only-export-components
export function lineMark(blocks: readonly Block[], index: number, shown: (b: Block) => boolean = () => true): [string, 'antes' | 'despues'] | null {
  const next = blocks.find((b, i) => i >= index && shown(b))
  if (next) return [next.id, 'antes']
  const last = [...blocks].reverse().find(shown) // not findLast: the build targets Safari 14
  return last ? [last.id, 'despues'] : null
}

const TOOLS: readonly (readonly [BlockAction, string, Icon])[] = [
  ['up', 'Subir', ArrowUp],
  ['down', 'Bajar', ArrowDown],
  ['duplicate', 'Duplicar', CopySimple],
  ['hide', 'Ocultar', EyeSlash],
  ['remove', 'Eliminar', Trash],
]
const ZONES: readonly Zone[] = ['superior', 'lateral', 'contenido', 'inferior', 'flotante']
const shown = (b: Block) => !b.hidden

const blockName = (type: string) => REGISTRY.get(type)?.name ?? 'Componente no disponible'

export function Canvas({
  doc,
  screen,
  selectedId,
  onSelect,
  onAction,
  line = null,
}: {
  doc: ProjectDoc
  screen: Screen
  selectedId: string | null
  onSelect: (id: string | null) => void
  onAction: (action: BlockAction, id: string) => void
  line?: Line | null
}) {
  // The chosen block (just added from the library, or picked in Capas) scrolls into view.
  const root = useRef<HTMLDivElement>(null)
  useBuildAnimation(root, screen)
  useEffect(() => {
    if (selectedId) root.current?.querySelector(`[data-canvas-block="${selectedId}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [selectedId])

  // While something is dragged only its valid targets stay enabled (the keyboard sensor walks every enabled
  // one): zones take library cards; a zone's blocks take library cards and the blocks of that same zone.
  const { active } = useDndContext()
  const a = active ? parseId(String(active.id)) : null
  const dragZone = a?.kind === 'blk' ? zoneOf(screen.blocks.find((b) => b.id === a.value)?.type ?? '', lookup) : null
  const zones = layout(screen, lookup)
  const empty = !screen.blocks.some(shown)

  const mark = line ? lineMark(zones[line.zone], line.index, shown) : null
  const edge = line && !mark ? line.zone : null // the target zone shows no block: light that edge of the content
  useEffect(() => {
    // ScreenView's content zone scrolls: mark its fixed parent row instead (the empty frame has no such row).
    const zone = root.current?.querySelector<HTMLElement>('[data-zone="contenido"]')
    const el = zone?.tagName === 'MAIN' ? zone.parentElement : zone
    if (!el || !edge) return
    el.dataset.dropEdge = edge
    return () => void delete el.dataset.dropEdge
  }, [edge, empty])
  useEffect(() => {
    if (line?.follow) root.current?.querySelector('[data-line], [data-drop-edge]')?.scrollIntoView({ block: 'nearest' })
  }, [line?.follow, line?.zone, line?.index])

  const renderBlock = (block: Block, content: ReactNode, zone: Zone) => (
    // One provider per block, all with the zone's id and items: together they act as the zone's SortableContext.
    <SortableContext
      id={`blk-${zone}`}
      items={zones[zone].filter(shown).map((b) => blkId(b.id))}
      strategy={verticalListSortingStrategy}
      disabled={{ draggable: false, droppable: !!active && a?.kind !== 'lib' && dragZone !== zone }}
    >
      <CanvasBlock
        block={block}
        screen={screen}
        selected={block.id === selectedId}
        movable={reorderable(zone, zones[zone].length)}
        line={mark?.[0] === block.id ? mark[1] : undefined}
        onSelect={onSelect}
        onAction={onAction}
      >
        {content}
      </CanvasBlock>
    </SortableContext>
  )

  // Clicking the frame outside any block clears the selection.
  const clear = (e: MouseEvent) => {
    if (!(e.target as Element).closest('[data-canvas-block]')) onSelect(null)
  }
  const escape = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && selectedId && !active) onSelect(null) // during a drag Escape only cancels it
  }

  return (
    // Below 1024 px every frame (browser and window too) is shown at phone width.
    <div ref={root} className="flex h-full min-h-0 w-full min-w-0 justify-center max-lg:*:max-w-[420px]" onClick={clear} onKeyDown={escape}>
      {empty ? (
        <FrameFor doc={doc}>
          <div
            data-zone="contenido"
            style={{ ...themeVars(doc), background: 'var(--s-bg)', color: 'var(--s-ink)', fontFamily: 'var(--s-body)' }}
            className="grid h-full min-h-40 place-items-center p-6 text-center text-sm"
          >
            <p className="max-w-56 opacity-60">Toca un componente de la biblioteca para empezar</p>
          </div>
        </FrameFor>
      ) : (
        <ScreenView doc={doc} screen={screen} renderBlock={renderBlock} />
      )}
      {ZONES.filter((z) => z === 'contenido' || zones[z].some(shown)).map((z) => (
        <ZoneTarget key={z} zone={z} root={root} disabled={!!active && a?.kind !== 'lib'} />
      ))}
    </div>
  )
}

/** A painted zone (the [data-zone] element of ScreenView or of the empty frame) as a drop target. */
function ZoneTarget({ zone, root, disabled }: { zone: Zone; root: RefObject<HTMLDivElement | null>; disabled: boolean }) {
  const { setNodeRef } = useDroppable({ id: zoneId(zone), disabled })
  // ScreenView owns the element and may swap it: look it up after every render.
  useLayoutEffect(() => {
    const el = root.current?.querySelector<HTMLElement>(`[data-zone="${zone}"]`) ?? null
    if (el) el.dataset.dnd = zoneId(zone)
    setNodeRef(el)
  })
  return null
}

function CanvasBlock({
  block,
  screen,
  selected,
  movable,
  line,
  onSelect,
  onAction,
  children,
}: {
  block: Block
  screen: Screen
  selected: boolean
  movable: boolean
  line?: 'antes' | 'despues'
  onSelect: (id: string) => void
  onAction: (action: BlockAction, id: string) => void
  children: ReactNode
}) {
  const name = blockName(block.type)
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } = useSortable({
    id: blkId(block.id),
    disabled: { draggable: !movable }, // droppable stays the zone's (SortableContext)
    attributes: { roleDescription: movable ? 'bloque movible' : 'bloque' },
  })
  const pick = () => onSelect(block.id)
  // Enter chooses the block; other keys go to the keyboard sensor (Space picks up, arrows move, Space drops).
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Enter') return listeners?.onKeyDown?.(e)
    e.preventDefault()
    pick()
  }
  return (
    <div ref={setNodeRef} data-canvas-block={block.id} data-dnd={blkId(block.id)} data-line={line} className={`relative ${isDragging ? 'opacity-50' : ''}`}>
      <div
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-disabled={undefined} // dnd-kit marks it when dragging is off; selecting still works
        aria-label={name}
        aria-pressed={selected}
        onClick={pick}
        onKeyDown={onKey}
        className={`block outline-offset-[-2px] select-none [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-[#2f7bff] focus-visible:shadow-[inset_0_0_0_5px_rgb(47_123_255/0.25)] ${
          selected ? 'outline-2 outline-[#2f7bff]' : 'hover:outline-1 hover:outline-dashed hover:outline-[#2f7bff]'
        }`}
      >
        {children}
      </div>
      {selected && (
        // No touch gestures or callout on the bar: its handle drags at once with a mouse, after a long press with a finger.
        <div role="group" aria-label={`Acciones de ${name}`} className="absolute top-1 right-1 z-10 flex touch-none items-stretch select-none [-webkit-touch-callout:none] bg-[#2f7bff] font-sans text-white shadow-[0_6px_18px_rgb(0_0_0/0.35)]">
          {movable && (
            <span
              {...listeners}
              title="Arrastrar"
              className="grid size-8 cursor-grab place-items-center active:cursor-grabbing"
            >
              <DotsSixVertical size={16} weight="bold" aria-hidden="true" />
            </span>
          )}
          <span className="hidden max-w-[10rem] items-center truncate px-2 text-[10px] font-semibold tracking-[0.14em] uppercase @sm:flex">{name}</span>
          {TOOLS.map(([kind, label, Glyph]) => {
            const disabled = blockAction(kind, block.id, screen) === null
            return (
              <button
                key={kind}
                type="button"
                aria-label={label}
                title={label}
                disabled={disabled}
                onClick={() => onAction(kind, block.id)}
                className="grid size-8 place-items-center transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white disabled:opacity-35 disabled:hover:bg-transparent"
              >
                <Glyph size={16} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
