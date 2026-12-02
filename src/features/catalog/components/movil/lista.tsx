import { CaretRight, ListBullets } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, eyebrow, muted } from '../../kit'

const rows = [
  ['Pedido N.º 1042', 'Entregado hoy, 10:30 a. m.'],
  ['Pedido N.º 1041', 'En camino, llega en 15 min'],
  ['Pedido N.º 1038', 'Entregado ayer'],
  ['Pedido N.º 1033', 'Cancelado por el cliente'],
]

export default define({
  id: 'movil.lista',
  platforms: ['movil'],
  category: 'contenido',
  name: 'Lista',
  hint: 'Filas con imagen, título y detalle',
  icon: ListBullets,
  fields: [
    { key: 'encabezado', label: 'Encabezado de la lista', kind: 'texto', max: 40 },
    { key: 'detalle', label: 'Detalle de la primera fila', kind: 'texto', max: 60 },
  ],
  defaults: () => ({ encabezado: 'Pedidos recientes', detalle: rows[0][1] }),
  price: 200000,
  days: 2,
  Render: ({ props }) => (
    <div className="text-[var(--s-ink)]">
      <p className={`px-4 pb-2 pt-4 ${eyebrow}`}>{props.encabezado}</p>
      {rows.map(([t, d], i) => (
        <div key={t} className="flex min-h-14 items-center gap-3 border-b border-[var(--s-soft)] px-4 py-3">
          <div className="size-11 shrink-0 overflow-hidden [border-radius:var(--s-rb)]">
            <Hatch className="h-full" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.9em] font-semibold">{t}</p>
            <p className={`truncate text-[0.75em] ${muted}`}>{i === 0 ? props.detalle : d}</p>
          </div>
          {i === 1 && <span className="size-2 shrink-0 rounded-full bg-[var(--s-brand)]" />}
          <CaretRight aria-hidden="true" size={16} className="shrink-0 opacity-40" />
        </div>
      ))}
    </div>
  ),
})
