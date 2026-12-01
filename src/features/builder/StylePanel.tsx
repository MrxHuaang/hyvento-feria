// «Estilo» tab (plan.md §9.6): project name, palette editor, typography and corners with live previews
// (styled like Studio).
import { useState } from 'react'
import { FONTS, RADII, type FontId, type Radius } from '../../lib/config'
import type { Palette, ProjectDoc } from '../projects/domain/project'
import { PaletteEditor } from './color/PaletteEditor'

const title = 'label text-mute'
const pick = 'border border-line text-mute transition-colors hover:text-bone focus-visible:outline-2 focus-visible:outline-[#2f7bff] aria-pressed:border-[#2f7bff] aria-pressed:text-bone'

export function StylePanel({
  doc,
  onName,
  onPalette,
  onFont,
  onRadius,
}: {
  doc: Pick<ProjectDoc, 'name' | 'palette' | 'font' | 'radius'>
  onName: (name: string) => void
  onPalette: (palette: Partial<Palette>) => void
  onFont: (font: FontId) => void
  onRadius: (radius: Radius) => void
}) {
  return (
    <div className="grid gap-7">
      <NameInput key={doc.name} value={doc.name} onCommit={onName} />

      <PaletteEditor palette={doc.palette} onChange={onPalette} />

      <div>
        <h3 className={title}>Tipografía</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(Object.keys(FONTS) as FontId[]).map((f) => (
            <button key={f} type="button" aria-pressed={doc.font === f} onClick={() => onFont(f)} className={`${pick} flex min-h-8 items-baseline justify-between gap-2 px-2.5 py-2 text-left`}>
              <span
                aria-hidden="true"
                className="text-[20px] leading-none"
                style={{ fontFamily: FONTS[f].vars['--s-head'], fontWeight: FONTS[f].vars['--s-head-w'], fontStretch: FONTS[f].vars['--s-head-stretch'], textTransform: FONTS[f].vars['--s-head-case'] as 'none' }}
              >
                Aa
              </span>
              <span className="text-[12px]">{FONTS[f].label}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className={title}>Esquinas</h3>
        <div className="mt-2 flex flex-col gap-2">
          {(Object.keys(RADII) as Radius[]).map((r) => (
            <button key={r} type="button" className="chip min-h-8 justify-between" aria-pressed={doc.radius === r} onClick={() => onRadius(r)}>
              {RADII[r].label}
              <span aria-hidden="true" className="h-4 w-8 border-2 border-current" style={{ borderRadius: RADII[r].btn }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/** Project name: Enter or blur commits, Escape restores. Remounted (key) when the name changes. */
function NameInput({ value, onCommit }: { value: string; onCommit: (name: string) => void }) {
  const [draft, setDraft] = useState(value)
  const commit = () => (draft.trim() && draft !== value ? onCommit(draft) : setDraft(value))
  return (
    <div>
      <label htmlFor="style-name" className={title}>Nombre del proyecto</label>
      <input
        id="style-name"
        value={draft}
        maxLength={80}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') setDraft(value)
        }}
        className="mt-2 min-h-8 w-full border border-line bg-transparent px-2.5 py-1.5 text-[13px] text-bone focus:border-[#2f7bff] focus:outline-none"
      />
    </div>
  )
}
