import { Rows } from '@phosphor-icons/react'
import { define } from '../../define'
import { muted, pad } from '../../kit'

const rows = [
  ['Distribuidora Andina', 'Bogotá', '$ 4.250.000', 'Activo'],
  ['Café del Valle', 'Cali', '$ 1.980.000', 'Pendiente'],
  ['Ferretería Central', 'Medellín', '$ 3.120.000', 'Activo'],
  ['Textiles Aurora', 'Barranquilla', '$ 860.000', 'Inactivo'],
  ['Mercado Verde', 'Bucaramanga', '$ 2.540.000', 'Activo'],
]
const cell = 'min-w-0 truncate px-3 py-2'
const grid = 'grid grid-cols-[3fr_2fr] @2xl:grid-cols-[3fr_2fr_2fr_2fr]'

export default define({
  id: 'web.tabla-datos',
  platforms: ['web'],
  category: 'datos',
  name: 'Tabla de datos',
  hint: 'Tabla con buscador, estados y paginación',
  icon: Rows,
  fields: [
    { key: 'encabezado', label: 'Encabezado', kind: 'texto', max: 40 },
    { key: 'busqueda', label: 'Texto del buscador', kind: 'texto', max: 30 },
    { key: 'cliente', label: 'Nombre de la primera fila', kind: 'texto', max: 40 },
  ],
  defaults: () => ({ encabezado: 'Clientes', busqueda: 'Buscar cliente', cliente: rows[0][0] }),
  price: 400000,
  days: 4,
  Render: ({ props }) => (
    <div className={`text-[0.85em] text-[var(--s-ink)] ${pad} @2xl:px-10 @2xl:py-8`}>
      <div className="flex items-center justify-between gap-3">
        <p className="site-head min-w-0 truncate text-[length:1.4em] leading-tight">{props.encabezado}</p>
        <div className="h-8 w-36 shrink-0 truncate border border-[var(--s-ink)]/25 px-3 text-[0.85em] leading-8 opacity-70 [border-radius:var(--s-rb)] @2xl:w-56">
          {props.busqueda}
        </div>
      </div>
      <div className="mt-3 overflow-hidden border border-[var(--s-soft)] [border-radius:var(--s-r)]">
        <div className={`${grid} bg-[var(--s-soft)] font-semibold`}>
          <span className={cell}>Cliente</span>
          <span className={`${cell} hidden @2xl:block`}>Ciudad</span>
          <span className={cell}>Total</span>
          <span className={`${cell} hidden @2xl:block`}>Estado</span>
        </div>
        {rows.map((r, i) => (
          <div key={r[0]} className={`${grid} border-t border-[var(--s-soft)]`}>
            <span className={`${cell} font-semibold`}>{i === 0 ? props.cliente : r[0]}</span>
            <span className={`${cell} hidden @2xl:block`}>{r[1]}</span>
            <span className={cell}>{r[2]}</span>
            <span className={`${cell} hidden @2xl:block`}>
              <span className="inline-block bg-[var(--s-soft)] px-2 py-0.5 text-[0.85em] [border-radius:var(--s-rb)]">{r[3]}</span>
            </span>
          </div>
        ))}
      </div>
      <div className={`mt-2 flex items-center justify-between gap-2 text-[0.85em] ${muted}`}>
        <span>1 a 5 de 128</span>
        <span>Anterior · 1 · 2 · 3 · Siguiente</span>
      </div>
    </div>
  ),
})
