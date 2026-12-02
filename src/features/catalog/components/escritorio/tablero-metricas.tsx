import { ChartBar } from '@phosphor-icons/react'
import { define } from '../../define'

const datos: Record<string, { k: [string, string, string][]; barras: number[] }> = {
  hoy: { k: [['Ventas', '$ 1.240.000', '+4 %'], ['Pedidos', '38', '+2 %'], ['Clientes nuevos', '6', '-1 %'], ['Ticket medio', '$ 32.600', '+3 %']], barras: [30, 55, 40, 70, 62, 85, 50] },
  semana: { k: [['Ventas', '$ 8.920.000', '+9 %'], ['Pedidos', '264', '+6 %'], ['Clientes nuevos', '41', '+12 %'], ['Ticket medio', '$ 33.800', '+2 %']], barras: [45, 60, 52, 75, 68, 90, 58] },
  mes: { k: [['Ventas', '$ 36.410.000', '+14 %'], ['Pedidos', '1.087', '+10 %'], ['Clientes nuevos', '173', '+18 %'], ['Ticket medio', '$ 33.500', '+4 %']], barras: [50, 64, 58, 80, 72, 95, 66] },
}
const dias = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export default define({
  id: 'escritorio.tablero-metricas',
  platforms: ['escritorio'],
  category: 'datos',
  name: 'Tablero de métricas',
  hint: 'Indicadores y una gráfica de barras',
  icon: ChartBar,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 40 },
    { key: 'periodo', label: 'Periodo', kind: 'opcion', options: [['hoy', 'Hoy'], ['semana', 'Semana'], ['mes', 'Mes']] },
  ],
  defaults: () => ({ titulo: 'Resumen del negocio', periodo: 'semana' }),
  price: 450000,
  days: 5,
  Render: ({ props }) => {
    const d = datos[props.periodo] ?? datos.semana
    return (
      <div className="px-4 py-4 text-[12px] text-[var(--s-ink)] @md:text-[13px]">
        <p className="site-head text-[1.4em] leading-tight">{props.titulo}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 @md:grid-cols-4">
          {d.k.map(([n, v, c]) => (
            <div key={n} className="border border-[var(--s-soft)] p-3 [border-radius:var(--s-r)]">
              <p className="truncate opacity-60">{n}</p>
              <p className="site-head mt-1 truncate text-[1.5em] leading-none">{v}</p>
              <p className="mt-1.5 font-semibold text-[var(--s-brand)]">{c}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 border border-[var(--s-soft)] p-3 [border-radius:var(--s-r)]">
          <p className="font-semibold">Ventas por día</p>
          <div className="mt-3 flex h-28 items-end gap-2 @md:h-40">
            {d.barras.map((h, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="block w-full bg-[var(--s-brand)] [border-radius:var(--s-r)_var(--s-r)_0_0]" style={{ height: `${h}%` }} />
                <span className="opacity-60">{dias[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  },
})
