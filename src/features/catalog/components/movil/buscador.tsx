import { Funnel, MagnifyingGlass } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, eyebrow, iconTap, muted } from '../../kit'

const chips = ['Todo', 'Cerca de mí', 'Abierto ahora', 'Mejor valorados']
const results = [
  ['Café La Esquina', 'Cafetería · 0,4 km'],
  ['Panadería Trigo', 'Panadería · 0,9 km'],
  ['Huerta Verde', 'Frutas y verduras · 1,2 km'],
]

export default define({
  id: 'movil.buscador',
  platforms: ['movil'],
  category: 'navegacion',
  name: 'Buscador con filtros',
  hint: 'Campo de búsqueda, filtros y resultados',
  icon: MagnifyingGlass,
  fields: [
    { key: 'placeholder', label: 'Texto del buscador', kind: 'texto', max: 40 },
    { key: 'resultados', label: 'Encabezado de resultados', kind: 'texto', max: 40 },
  ],
  defaults: () => ({ placeholder: 'Busca productos o lugares', resultados: '3 resultados cerca de ti' }),
  price: 250000,
  days: 2,
  Render: ({ props }) => (
    <div className="text-[var(--s-ink)]">
      <div className="flex gap-2 px-4 pt-4">
        <div className="flex min-h-11 min-w-0 flex-1 items-center gap-2 border border-[var(--s-brand)] bg-[var(--s-soft)] px-4 [border-radius:var(--s-rb)]">
          <MagnifyingGlass aria-hidden="true" size={20} className="shrink-0 opacity-60" />
          <span className={`truncate text-[0.9em] ${muted}`}>{props.placeholder}</span>
        </div>
        <span className={`${iconTap} relative bg-[var(--s-brand)] text-[var(--s-on-brand)]`}>
          <Funnel aria-hidden="true" size={20} />
          <span className="absolute right-2 top-2 size-2 rounded-full bg-[var(--s-accent)]" />
        </span>
      </div>
      <div className="flex gap-2 overflow-hidden px-4 py-3">
        {chips.map((c, i) => (
          <span
            key={c}
            className={`flex min-h-11 shrink-0 items-center whitespace-nowrap px-4 text-[0.8em] font-semibold [border-radius:var(--s-rb)] ${
              i === 0 ? 'bg-[var(--s-brand)] text-[var(--s-on-brand)]' : 'border border-[var(--s-soft)]'
            }`}
          >
            {c}
          </span>
        ))}
      </div>
      <p className={`px-4 pb-2 ${eyebrow}`}>{props.resultados}</p>
      <div className="@md:grid @md:grid-cols-3 @md:gap-4 @md:px-4">
        {results.map(([t, d]) => (
          <div key={t} className="flex min-h-14 items-center gap-3 border-b border-[var(--s-soft)] px-4 py-3 @md:flex-col @md:items-stretch @md:border-0 @md:px-0">
            <div className="size-11 shrink-0 overflow-hidden [border-radius:var(--s-rb)] @md:size-auto @md:w-full">
              <Hatch className="h-full @md:aspect-[3/2] @md:h-auto" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[0.9em] font-semibold">{t}</p>
              <p className={`truncate text-[0.75em] ${muted}`}>{d}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  ),
})
