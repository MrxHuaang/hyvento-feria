// «Estilo» tab (plan.md §9.6): project name, ready palettes, typography and corners with live previews
// (styled like Studio). The custom colour picker arrives with T36 and plugs in at the marked slot.
import { useState } from 'react'
import { FONTS, RADII, type FontId, type Radius } from '../../lib/config'
import type { Palette, ProjectDoc } from '../projects/domain/project'

const PALETTE_PRESETS: readonly { name: string; palette: Palette }[] = [
  { name: 'Azul y arena', palette: { primario: '#2f7bff', acento: '#c8a15a', fondo: '#f4ebd9', texto: '#16110b' } },
  { name: 'Noche dorada', palette: { primario: '#c8a15a', acento: '#2f7bff', fondo: '#16110b', texto: '#f4ebd9' } },
  { name: 'Bosque', palette: { primario: '#1f4e3d', acento: '#c8a15a', fondo: '#f3f1e8', texto: '#14201a' } },
  { name: 'Cartel', palette: { primario: '#b3261e', acento: '#1c1c1c', fondo: '#ffffff', texto: '#1c1c1c' } },
  { name: 'Neón', palette: { primario: '#c9f23a', acento: '#d4577a', fondo: '#111111', texto: '#f5f5f0' } },
  { name: 'Dulce', palette: { primario: '#d4577a', acento: '#27408b', fondo: '#fff4f6', texto: '#2a1520' } },
  { name: 'Marino', palette: { primario: '#27408b', acento: '#8fa3ad', fondo: '#f2f5f9', texto: '#101a33' } },
  { name: 'Tinta', palette: { primario: '#1c1c1c', acento: '#b3261e', fondo: '#f7f5f0', texto: '#1c1c1c' } },
]

const same = (a: Palette, b: Palette) => a.primario === b.primario && a.acento === b.acento && a.fondo === b.fondo && a.texto === b.texto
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
  onPalette: (palette: Palette) => void
  onFont: (font: FontId) => void
  onRadius: (radius: Radius) => void
}) {
  return (
    <div className="grid gap-7">
      <NameInput key={doc.name} value={doc.name} onCommit={onName} />

      <div>
        <h3 className={title}>Paletas</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PALETTE_PRESETS.map(({ name, palette: p }) => (
            <button key={name} type="button" aria-pressed={same(doc.palette, p)} onClick={() => onPalette(p)} className={`${pick} px-2.5 py-2 text-left`}>
              <span className="flex h-5 border border-line" aria-hidden="true">
                {[p.primario, p.acento, p.fondo, p.texto].map((c) => (
                  <i key={c} className="block flex-1" style={{ background: c }} />
                ))}
              </span>
              <span className="mt-1.5 block text-[12px]">{name}</span>
            </button>
          ))}
        </div>
        {/* T36: the custom colour picker goes here (setPalette already takes partial palettes). */}
        <div data-slot="custom-colors" />
      </div>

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
