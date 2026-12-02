// Palette editor (plan.md 9.6): ready palettes, the four colour roles (one picker open at a time) and the
// text-on-background contrast warning with a one-click fix.
import { useState } from 'react'
import { contrast, onColor } from '../../../shared/lib/color'
import type { Palette } from '../../projects/domain/project'
import { ColorPicker } from './ColorPicker'

const PRESETS: readonly { name: string; palette: Palette }[] = [
  { name: 'Azul y arena', palette: { primario: '#2f7bff', acento: '#c8a15a', fondo: '#f4ebd9', texto: '#16110b' } },
  { name: 'Noche dorada', palette: { primario: '#c8a15a', acento: '#2f7bff', fondo: '#16110b', texto: '#f4ebd9' } },
  { name: 'Bosque', palette: { primario: '#1f4e3d', acento: '#c8a15a', fondo: '#f3f1e8', texto: '#14201a' } },
  { name: 'Cartel', palette: { primario: '#b3261e', acento: '#1c1c1c', fondo: '#ffffff', texto: '#1c1c1c' } },
  { name: 'Neón', palette: { primario: '#c9f23a', acento: '#d4577a', fondo: '#111111', texto: '#f5f5f0' } },
  { name: 'Dulce', palette: { primario: '#d4577a', acento: '#27408b', fondo: '#fff4f6', texto: '#2a1520' } },
  { name: 'Marino', palette: { primario: '#27408b', acento: '#8fa3ad', fondo: '#f2f5f9', texto: '#101a33' } },
  { name: 'Tinta', palette: { primario: '#1c1c1c', acento: '#b3261e', fondo: '#f7f5f0', texto: '#1c1c1c' } },
]

const ROLES: readonly { key: keyof Palette; label: string }[] = [
  { key: 'primario', label: 'Primario' },
  { key: 'acento', label: 'Acento' },
  { key: 'fondo', label: 'Fondo' },
  { key: 'texto', label: 'Texto' },
]

const MIN_CONTRAST = 4.5
const same = (a: Palette, b: Palette) => ROLES.every(({ key }) => a[key] === b[key])
const title = 'label text-mute'
const pick = 'border border-line text-mute transition-colors hover:text-bone focus-visible:outline-2 focus-visible:outline-[#2f7bff] aria-pressed:border-[#2f7bff] aria-pressed:text-bone'

/** A text colour that reads on `bg`: the cream/dark pair, or pure black/white when neither reaches 4.5. */
const readableOn = (bg: string) => {
  const c = onColor(bg)
  return contrast(c, bg) >= MIN_CONTRAST ? c : contrast('#000000', bg) >= contrast('#ffffff', bg) ? '#000000' : '#ffffff'
}

export function PaletteEditor({ palette, onChange }: { palette: Palette; onChange: (partial: Partial<Palette>) => void }) {
  const [open, setOpen] = useState<keyof Palette | null>(null)
  const ratio = contrast(palette.texto, palette.fondo)

  return (
    <div className="grid gap-5">
      <div>
        <h3 className={title}>Paletas</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PRESETS.map(({ name, palette: p }) => (
            <button key={name} type="button" aria-pressed={same(palette, p)} onClick={() => onChange(p)} className={`${pick} px-2.5 py-2 text-left`}>
              <span className="flex h-5 border border-line" aria-hidden="true">
                {[p.primario, p.acento, p.fondo, p.texto].map((c, i) => (
                  <i key={i} className="block flex-1" style={{ background: c }} />
                ))}
              </span>
              <span className="mt-1.5 block text-[12px]">{name}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className={title}>Colores propios</h3>
        <div className="mt-2 grid gap-2">
          {ROLES.map(({ key, label }) => (
            <div key={key}>
              <button
                type="button"
                aria-expanded={open === key}
                aria-controls={`palette-${key}`}
                onClick={() => setOpen(open === key ? null : key)}
                className={`${pick} flex min-h-8 w-full items-center gap-2.5 px-2.5 py-1.5 text-left text-[13px]`}
              >
                <i aria-hidden="true" className="block size-5 border border-line" style={{ background: palette[key] }} />
                <span className="flex-1">{label}</span>
                <span className="font-mono text-[12px]">{palette[key]}</span>
              </button>
              {open === key && (
                <div id={`palette-${key}`} className="border border-t-0 border-line p-3">
                  <ColorPicker label={`Selector de ${label.toLowerCase()}`} value={palette[key]} onChange={(hex) => onChange({ [key]: hex })} />
                </div>
              )}
            </div>
          ))}
        </div>

        {ratio < MIN_CONTRAST && (
          <div role="status" className="mt-3 border border-[#c8a15a] p-2.5 text-[12px] text-bone">
            <p>El texto se lee mal sobre el fondo ({ratio.toFixed(1).replace('.', ',')}:1)</p>
            <button type="button" onClick={() => onChange({ texto: readableOn(palette.fondo) })} className="chip mt-2 min-h-8">
              Corregir
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
