import { Cards } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, eyebrow, muted } from '../../kit'

const items = [
  ['Combo del día', 'Sándwich, jugo y postre', '$ 18.000'],
  ['Cuenco verde', 'Quinoa, aguacate y huevo', '$ 22.000'],
  ['Torta de chocolate', 'Porción individual', '$ 9.500'],
  ['Limonada de coco', 'Vaso de 400 ml', '$ 8.000'],
]

export default define({
  id: 'movil.tarjetas',
  platforms: ['movil'],
  category: 'contenido',
  name: 'Tarjetas',
  hint: 'Tarjetas con imagen, nombre, detalle y precio, en cuadrícula o en lista',
  icon: Cards,
  fields: [
    { key: 'encabezado', label: 'Encabezado', kind: 'texto', max: 40 },
    { key: 'disposicion', label: 'Disposición', kind: 'opcion', options: [['vertical', 'Vertical'], ['horizontal', 'Horizontal']] },
    { key: 'detalle', label: 'Detalle de la primera tarjeta', kind: 'texto', max: 60 },
  ],
  defaults: () => ({ encabezado: 'Lo más pedido', disposicion: 'vertical', detalle: items[0][1] }),
  price: 200000,
  days: 2,
  Render: ({ props }) => {
    const horizontal = props.disposicion === 'horizontal'
    return (
      <div className="@container px-4 py-4 text-[var(--s-ink)]">
        <p className={eyebrow}>Destacados</p>
        <p className="site-head mb-3 text-[length:1.25em] leading-tight">{props.encabezado}</p>
        <div className={horizontal ? 'flex flex-col gap-3' : 'grid grid-cols-2 gap-3 @2xl:grid-cols-4'}>
          {items.map(([t, d, p], i) => (
            <div
              key={t}
              className={`min-w-0 overflow-hidden bg-[var(--s-soft)] [border-radius:var(--s-r)] ${horizontal ? 'flex min-h-24' : ''}`}
            >
              <div className={horizontal ? 'w-24 shrink-0 @md:w-32' : ''}>
                <Hatch className={horizontal ? 'h-full' : 'aspect-[4/3]'} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-3">
                <p className="truncate text-[0.9em] font-semibold">{t}</p>
                <p className={`truncate text-[0.75em] ${muted}`}>{i === 0 ? props.detalle : d}</p>
                <p className="text-[0.9em] font-semibold text-[var(--s-brand)]">{p}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  },
})
