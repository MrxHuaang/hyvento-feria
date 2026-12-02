import { Tabs } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, muted } from '../../kit'

const items = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 5)

export default define({
  id: 'escritorio.pestanas',
  platforms: ['escritorio'],
  category: 'estructura',
  name: 'Pestañas',
  hint: 'Secciones de una misma vista con su contenido',
  icon: Tabs,
  fields: [
    { key: 'pestanas', label: 'Pestañas (separadas por comas)', kind: 'texto', max: 80 },
    { key: 'activa', label: 'Pestaña activa', kind: 'opcion', options: [['1', '1'], ['2', '2'], ['3', '3']] },
    { key: 'resumen', label: 'Texto del contenido', kind: 'parrafo', max: 200 },
  ],
  defaults: () => ({
    pestanas: 'General, Facturación, Equipo, Historial',
    activa: '1',
    resumen: 'Datos generales de la cuenta: razón social, correo de contacto y plan contratado.',
  }),
  price: 200000,
  days: 2,
  Render: ({ props }) => (
    <div className="px-3 py-3 text-[12px] text-[var(--s-ink)] @md:text-[13px]">
      <div className="flex gap-0.5 overflow-hidden border-b border-[var(--s-soft)]">
        {items(props.pestanas).map((t, i) => (
          <span
            key={i}
            className={`shrink-0 truncate px-3 py-2 ${String(i + 1) === props.activa ? 'border-b-2 border-[var(--s-brand)] font-semibold' : 'opacity-60'}`}
          >
            {t}
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-3 py-4 @md:flex-row">
        <Hatch className="h-24 shrink-0 @md:w-40" />
        <div className="min-w-0">
          <p className={`${muted} leading-relaxed`}>{props.resumen}</p>
          <div className="mt-3 flex gap-2">
            <span className="h-2 w-20 bg-[var(--s-soft)] [border-radius:var(--s-rb)]" />
            <span className="h-2 w-12 bg-[var(--s-soft)] [border-radius:var(--s-rb)]" />
          </div>
        </div>
      </div>
    </div>
  ),
})
