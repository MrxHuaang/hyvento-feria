// ScreenView plus selection and the action bar of the chosen block (plan.md §4.4, §9.1).
// Every block is wrapped in a selectable element; its painted content stays inert and the action bar
// lives outside that subtree. Positions are always indexes inside the block's own zone (zones.ts).
import { ArrowDown, ArrowUp, CopySimple, EyeSlash, Trash, type Icon } from '@phosphor-icons/react'
import { useEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { REGISTRY, lookup } from '../catalog/registry'
import { themeVars } from '../catalog/theme'
import type { Block, ProjectDoc, Screen } from '../projects/domain/project'
import type { Action } from '../projects/domain/reducer'
import { canAdd, layout, zoneOf } from '../projects/domain/zones'
import { FrameFor, ScreenView } from './ScreenView'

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

const TOOLS: readonly (readonly [BlockAction, string, Icon])[] = [
  ['up', 'Subir', ArrowUp],
  ['down', 'Bajar', ArrowDown],
  ['duplicate', 'Duplicar', CopySimple],
  ['hide', 'Ocultar', EyeSlash],
  ['remove', 'Eliminar', Trash],
]

const blockName = (type: string) => REGISTRY.get(type)?.name ?? 'Componente no disponible'

export function Canvas({
  doc,
  screen,
  selectedId,
  onSelect,
  onAction,
}: {
  doc: ProjectDoc
  screen: Screen
  selectedId: string | null
  onSelect: (id: string | null) => void
  onAction: (action: BlockAction, id: string) => void
}) {
  // The chosen block (just added from the library, or picked in Capas) scrolls into view.
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (selectedId) root.current?.querySelector(`[data-canvas-block="${selectedId}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [selectedId])

  const renderBlock = (block: Block, content: ReactNode) => {
    const name = blockName(block.type)
    const on = block.id === selectedId
    const pick = () => onSelect(block.id)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      pick()
    }
    return (
      <div data-canvas-block={block.id} className="relative">
        <div
          role="button"
          tabIndex={0}
          aria-label={name}
          aria-pressed={on}
          onClick={pick}
          onKeyDown={onKey}
          className={`block outline-offset-[-2px] focus-visible:outline-2 focus-visible:outline-[#2f7bff] focus-visible:shadow-[inset_0_0_0_5px_rgb(47_123_255/0.25)] ${
            on ? 'outline-2 outline-[#2f7bff]' : 'hover:outline-1 hover:outline-dashed hover:outline-[#2f7bff]'
          }`}
        >
          {content}
        </div>
        {on && (
          // no touch gestures or callout on the bar: the drag handle (T42) joins it
          <div role="group" aria-label={`Acciones de ${name}`} className="absolute top-1 right-1 z-10 flex touch-none items-stretch select-none [-webkit-touch-callout:none] bg-[#2f7bff] font-sans text-white shadow-[0_6px_18px_rgb(0_0_0/0.35)]">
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

  // Clicking the frame outside any block clears the selection.
  const clear = (e: MouseEvent) => {
    if (!(e.target as Element).closest('[data-canvas-block]')) onSelect(null)
  }
  const escape = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && selectedId) onSelect(null)
  }

  const empty = !screen.blocks.some((b) => !b.hidden)
  return (
    // Below 1024 px every frame (browser and window too) is shown at phone width.
    <div ref={root} className="flex h-full min-h-0 w-full min-w-0 justify-center max-lg:*:max-w-[420px]" onClick={clear} onKeyDown={escape}>
      {empty ? (
        <FrameFor doc={doc}>
          <div
            style={{ ...themeVars(doc), background: 'var(--s-bg)', color: 'var(--s-ink)', fontFamily: 'var(--s-body)' }}
            className="grid h-full min-h-40 place-items-center p-6 text-center text-sm"
          >
            <p className="max-w-56 opacity-60">Toca un componente de la biblioteca para empezar</p>
          </div>
        </FrameFor>
      ) : (
        <ScreenView doc={doc} screen={screen} renderBlock={renderBlock} />
      )}
    </div>
  )
}
