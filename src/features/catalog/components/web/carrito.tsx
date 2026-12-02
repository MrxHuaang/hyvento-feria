import { ShoppingCart } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, btn, muted, pad } from '../../kit'

const lines = [
  ['Cafetera de acero', 'Cantidad: 1', '$ 189.000'],
  ['Molino manual', 'Cantidad: 2', '$ 248.000'],
  ['Filtros x 100', 'Cantidad: 1', '$ 18.500'],
]
const row = 'flex items-center justify-between gap-3'

export default define({
  id: 'web.carrito',
  platforms: ['web'],
  category: 'comercio',
  name: 'Carrito y pago',
  hint: 'Productos elegidos, resumen del total y botón de pago',
  icon: ShoppingCart,
  fields: [
    { key: 'encabezado', label: 'Encabezado', kind: 'texto', max: 40 },
    { key: 'total', label: 'Total', kind: 'texto', max: 20 },
    { key: 'boton', label: 'Texto del botón de pago', kind: 'texto', max: 24 },
  ],
  defaults: () => ({ encabezado: 'Tu carrito', total: '$ 455.500', boton: 'Pagar ahora' }),
  price: 450000,
  days: 4,
  Render: ({ props }) => (
    <div className={`flex flex-col gap-5 text-[var(--s-ink)] ${pad} @2xl:flex-row @2xl:gap-8 @2xl:px-10 @2xl:py-10`}>
      <div className="min-w-0 @2xl:flex-[3]">
        <p className="site-head text-[length:1.4em] leading-tight">{props.encabezado}</p>
        {lines.map(([n, q, p]) => (
          <div key={n} className={`${row} border-b border-[var(--s-soft)] py-3`}>
            <div className="h-14 w-14 shrink-0 overflow-hidden [border-radius:var(--s-rb)]">
              <Hatch className="h-full" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.9em] font-semibold">{n}</p>
              <p className={`text-[0.75em] ${muted}`}>{q}</p>
            </div>
            <span className="shrink-0 text-[0.9em] font-semibold">{p}</span>
          </div>
        ))}
      </div>
      <div className="min-w-0 self-start bg-[var(--s-soft)] p-4 [border-radius:var(--s-r)] @2xl:flex-[2]">
        <div className={`${row} text-[0.85em]`}>
          <span className={muted}>Subtotal</span>
          <span>$ 455.500</span>
        </div>
        <div className={`${row} mt-1 text-[0.85em]`}>
          <span className={muted}>Envío</span>
          <span>Gratis</span>
        </div>
        <div className={`${row} mt-3 border-t border-[var(--s-ink)]/20 pt-3`}>
          <span className="font-semibold">Total</span>
          <span className="site-head min-w-0 truncate text-[length:1.2em]">{props.total}</span>
        </div>
        <div className="mt-3 h-9 border border-[var(--s-ink)]/25 px-3 text-[0.8em] leading-9 opacity-70 [border-radius:var(--s-rb)]">Código de descuento</div>
        <span className={`${btn} mt-3 block w-full truncate py-2.5 text-center`}>{props.boton}</span>
        <p className={`mt-2 text-center text-[0.7em] ${muted}`}>Pago seguro con tarjeta o PSE</p>
      </div>
    </div>
  ),
})
