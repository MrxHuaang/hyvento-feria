import { Table } from '@phosphor-icons/react'
import { define } from '../../define'

const split = (s: string, n: number) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, n)
const rows = [
  ['Distribuidora Andina', 'Bogotá', '$ 4.250.000', 'Activo'],
  ['Café del Valle', 'Cali', '$ 1.980.000', 'Pendiente'],
  ['Ferretería Central', 'Medellín', '$ 3.120.000', 'Activo'],
  ['Textiles Aurora', 'Barranquilla', '$ 860.000', 'Inactivo'],
  ['Mercado Verde', 'Bucaramanga', '$ 2.540.000', 'Activo'],
]

export default define({
  id: 'escritorio.tabla',
  platforms: ['escritorio'],
  category: 'datos',
  name: 'Tabla',
  hint: 'Filas y columnas con una fila elegida',
  icon: Table,
  fields: [
    { key: 'encabezados', label: 'Encabezados (separados por comas)', kind: 'texto', max: 80 },
    { key: 'elegida', label: 'Fila elegida', kind: 'opcion', options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] },
  ],
  defaults: () => ({ encabezados: 'Cliente, Ciudad, Total, Estado', elegida: '2' }),
  price: 350000,
  days: 3,
  Render: ({ props }) => {
    const heads = split(props.encabezados, 4)
    const cols = Math.max(heads.length, 1)
    const grid = { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }
    return (
      <div className="px-3 py-3 text-[12px] text-[var(--s-ink)] @md:text-[13px]">
        <div className="overflow-hidden border border-[var(--s-soft)] [border-radius:var(--s-r)]">
          <div className="grid bg-[var(--s-soft)] font-semibold" style={grid}>
            {heads.map((h, i) => (
              <span key={i} className="truncate px-3 py-2">
                {h}
              </span>
            ))}
          </div>
          {rows.map((r, ri) => (
            <div
              key={ri}
              className={`grid border-t border-[var(--s-soft)] ${String(ri + 1) === props.elegida ? 'bg-[var(--s-brand)] text-[var(--s-on-brand)]' : ''}`}
              style={grid}
            >
              {Array.from({ length: cols }, (_, ci) => (
                <span key={ci} className="truncate px-3 py-1.5">
                  {r[ci] ?? ''}
                </span>
              ))}
            </div>
          ))}
        </div>
        <p className="mt-2 opacity-60">5 de 128 registros</p>
      </div>
    )
  },
})
