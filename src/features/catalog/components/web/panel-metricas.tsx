import { ChartLineUp } from '@phosphor-icons/react'
import { define } from '../../define'
import { muted, pad } from '../../kit'

const cards = [
  ['Ventas del mes', '$ 12,4 M', '+8,2 %'],
  ['Pedidos', '1.284', '+3,5 %'],
  ['Clientes nuevos', '312', '+12 %'],
  ['Ticket promedio', '$ 96.500', '-1,4 %'],
]
const serie = [30, 42, 38, 55, 48, 66, 60, 78, 72, 90]
const barras = [60, 82, 45, 70, 55, 90, 38]
const pts = serie.map((v, i) => `${(i * 200) / (serie.length - 1)},${100 - v}`).join(' ')

export default define({
  id: 'web.panel-metricas',
  platforms: ['web'],
  category: 'datos',
  name: 'Panel de métricas',
  hint: 'Indicadores clave con una gráfica de línea y otra de barras',
  icon: ChartLineUp,
  fields: [
    { key: 'encabezado', label: 'Encabezado', kind: 'texto', max: 40 },
    { key: 'periodo', label: 'Periodo', kind: 'texto', max: 30 },
    { key: 'indicador', label: 'Nombre del primer indicador', kind: 'texto', max: 30 },
  ],
  defaults: () => ({ encabezado: 'Resumen del negocio', periodo: 'Últimos 30 días', indicador: cards[0][0] }),
  price: 550000,
  days: 5,
  Render: ({ props }) => (
    <div className={`text-[var(--s-ink)] ${pad} @2xl:px-10 @2xl:py-8`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="site-head min-w-0 truncate text-[length:1.3em] leading-tight">{props.encabezado}</p>
        <span className={`shrink-0 text-[0.75em] ${muted}`}>{props.periodo}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 @2xl:grid-cols-4">
        {cards.map(([n, v, d], i) => (
          <div key={n} className="min-w-0 bg-[var(--s-soft)] p-3 [border-radius:var(--s-r)]">
            <p className={`truncate text-[0.7em] ${muted}`}>{i === 0 ? props.indicador : n}</p>
            <p className="site-head mt-1 truncate text-[length:1.25em] leading-tight">{v}</p>
            <p className="mt-0.5 text-[0.7em] font-semibold text-[var(--s-accent)]">{d}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 @2xl:grid-cols-[3fr_2fr]">
        <div className="border border-[var(--s-soft)] p-3 [border-radius:var(--s-r)]">
          <p className={`text-[0.7em] ${muted}`}>Ventas por día</p>
          <svg aria-hidden="true" viewBox="0 0 200 100" preserveAspectRatio="none" className="mt-2 h-24 w-full text-[var(--s-brand)]">
            <line x1="0" y1="99" x2="200" y2="99" stroke="var(--s-soft)" strokeWidth="1" />
            <polygon points={`0,100 ${pts} 200,100`} fill="currentColor" opacity="0.12" />
            <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <div className="border border-[var(--s-soft)] p-3 [border-radius:var(--s-r)]">
          <p className={`text-[0.7em] ${muted}`}>Pedidos por canal</p>
          <svg aria-hidden="true" viewBox="0 0 140 100" preserveAspectRatio="none" className="mt-2 h-24 w-full text-[var(--s-accent)]">
            <line x1="0" y1="99" x2="140" y2="99" stroke="var(--s-soft)" strokeWidth="1" />
            {barras.map((h, i) => (
              <rect key={i} x={i * 20 + 3} y={100 - h} width="14" height={h} fill="currentColor" />
            ))}
          </svg>
        </div>
      </div>
    </div>
  ),
})
