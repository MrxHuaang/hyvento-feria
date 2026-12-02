import { SquaresFour } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, btn, muted, pad } from '../../kit'

const items = [
  ['Cafetera de acero', '$ 189.000'],
  ['Taza de cerámica', '$ 36.000'],
  ['Molino manual', '$ 124.000'],
  ['Filtros x 100', '$ 18.500'],
  ['Jarra térmica', '$ 92.000'],
  ['Báscula digital', '$ 78.000'],
]
const cols = { '2': '@2xl:grid-cols-2', '3': '@2xl:grid-cols-3' } as const

export default define({
  id: 'web.rejilla-productos',
  platforms: ['web'],
  category: 'comercio',
  name: 'Rejilla de productos',
  hint: 'Tarjetas de producto con imagen, precio y botón',
  icon: SquaresFour,
  fields: [
    { key: 'encabezado', label: 'Encabezado', kind: 'texto', max: 60 },
    { key: 'primero', label: 'Nombre del primer producto', kind: 'texto', max: 40 },
    { key: 'precio', label: 'Precio del primer producto', kind: 'texto', max: 20 },
    { key: 'boton', label: 'Texto del botón', kind: 'texto', max: 20 },
    { key: 'columnas', label: 'Columnas en pantalla ancha', kind: 'opcion', options: [['2', '2'], ['3', '3']] },
  ],
  defaults: () => ({ encabezado: 'Lo más pedido', primero: items[0][0], precio: items[0][1], boton: 'Agregar', columnas: '3' }),
  price: 300000,
  days: 3,
  Render: ({ props }) => (
    <div className={`text-[var(--s-ink)] ${pad} @2xl:px-10 @2xl:py-10`}>
      <p className="site-head text-[length:1.4em] leading-tight">{props.encabezado}</p>
      <div className={`mt-4 grid grid-cols-1 gap-4 @sm:grid-cols-2 ${cols[props.columnas as '2' | '3'] ?? cols['3']}`}>
        {items.map(([n, p], i) => (
          <div key={n} className="min-w-0 overflow-hidden border border-[var(--s-soft)] [border-radius:var(--s-r)]">
            <Hatch className="aspect-[4/3]" />
            <div className="p-3">
              <p className="truncate text-[0.9em] font-semibold">{i === 0 ? props.primero : n}</p>
              <p className={`mt-0.5 text-[0.8em] ${muted}`}>Envío en 2 días</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="truncate text-[0.95em] font-bold">{i === 0 ? props.precio : p}</span>
                <span className={`${btn} shrink-0`}>{props.boton}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  ),
})
