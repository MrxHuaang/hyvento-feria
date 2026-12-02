// «Bloque» tab of the right panel (plan.md §9.1): name, hint, actions and one control per field of the
// chosen block. Every change is a setProp; the reducer clips and cleans the value.
import { ArrowDown, ArrowUp, CopySimple, EyeSlash, Trash, type Icon } from '@phosphor-icons/react'
import { useId } from 'react'
import { REGISTRY } from '../catalog/registry'
import type { Field } from '../catalog/types'
import type { Block, Screen } from '../projects/domain/project'
import { blockAction, type BlockAction } from './Canvas'

const ACTIONS: readonly (readonly [BlockAction, string, Icon])[] = [
  ['up', 'Subir', ArrowUp],
  ['down', 'Bajar', ArrowDown],
  ['duplicate', 'Duplicar', CopySimple],
  ['hide', 'Ocultar', EyeSlash],
  ['remove', 'Eliminar', Trash],
]

const MAX = { texto: 120, parrafo: 600 }
const input = 'w-full min-h-8 border border-line bg-transparent px-2.5 py-1.5 text-[13px] text-bone placeholder:text-mute/60 focus:border-[#2f7bff] focus:outline-none'

export function Inspector({
  block,
  screen,
  onProp,
  onAction,
}: {
  block: Block | undefined
  screen: Screen
  onProp: (id: string, key: string, value: string) => void
  onAction: (kind: BlockAction, id: string) => void
}) {
  if (!block) return <p className="text-[13px] leading-relaxed text-mute">Elige un bloque en el lienzo para ver sus opciones.</p>
  const def = REGISTRY.get(block.type)
  return (
    <div>
      <p className="display-narrow text-3xl">{def?.name ?? 'Componente no disponible'}</p>
      {def && <p className="mt-2 text-[13px] text-mute">{def.hint}</p>}
      <div role="group" aria-label="Acciones del bloque" className="mt-4 flex border border-line">
        {ACTIONS.map(([kind, label, Glyph]) => (
          <button
            key={kind}
            type="button"
            aria-label={label}
            title={label}
            disabled={blockAction(kind, block.id, screen) === null}
            onClick={() => onAction(kind, block.id)}
            className="grid h-8 flex-1 place-items-center text-mute transition-colors hover:text-bone focus-visible:outline-2 focus-visible:outline-[#2f7bff] disabled:opacity-35 disabled:hover:text-mute"
          >
            <Glyph size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
      {def?.id === 'comun.personalizado' && (
        <p role="note" className="mt-4 border border-[#2f7bff]/60 px-3 py-2 text-[12px] leading-relaxed text-bone">
          Se cotiza aparte: Hyvento te dará el precio al revisar tu descripción.
        </p>
      )}
      <div className="mt-6 grid gap-5">
        {def?.fields.map((f) => (
          <FieldControl key={`${block.id}:${f.key}`} field={f} value={block.props[f.key] ?? (f.implicit ? def.defaults({ projectName: '' })[f.key] : '') ?? ''} onChange={(v) => onProp(block.id, f.key, v)} />
        ))}
      </div>
    </div>
  )
}

function FieldControl({ field, value, onChange }: { field: Field; value: string; onChange: (v: string) => void }) {
  const id = useId()
  if (field.kind === 'opcion') {
    return (
      <div role="radiogroup" aria-labelledby={id}>
        <span id={id} className="label text-mute">{field.label}</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {field.options?.map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)} className="chip min-h-8 !py-1.5">
              {label}
            </button>
          ))}
        </div>
      </div>
    )
  }
  const max = Math.min(field.max ?? MAX[field.kind], 600)
  return (
    <div>
      <label htmlFor={id} className="label text-mute">{field.label}</label>
      {field.kind === 'parrafo' ? (
        <>
          <textarea id={id} rows={4} value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} className={`${input} mt-2 resize-y`} />
          <p className="mt-1 text-right text-[11px] text-mute">{[...value].length}/{max}</p>
        </>
      ) : (
        <input id={id} type="text" value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} className={`${input} mt-2`} />
      )}
    </div>
  )
}
