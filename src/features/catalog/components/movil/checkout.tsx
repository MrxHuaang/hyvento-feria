import { CreditCard, Lock } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, btnBlock, eyebrow, muted } from '../../kit'

const lineas = [
  ['Chaqueta de lana merino', '1', '$ 289.000'],
  ['Bufanda tejida', '2', '$ 76.000'],
]

export default define({
  id: 'movil.checkout',
  platforms: ['movil'],
  category: 'comercio',
  name: 'Pago',
  hint: 'Resumen del pedido, método de pago y total',
  icon: CreditCard,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 40 },
    { key: 'metodo', label: 'Método de pago', kind: 'texto', max: 40 },
    { key: 'total', label: 'Total', kind: 'texto', max: 20 },
    { key: 'accion', label: 'Texto del botón', kind: 'texto', max: 24 },
  ],
  defaults: () => ({ titulo: 'Confirma tu pedido', metodo: 'Tarjeta terminada en 4821', total: '$ 365.000', accion: 'Pagar ahora' }),
  price: 320000,
  days: 4,
  Render: ({ props }) => (
    <div className="@container text-[var(--s-ink)]">
      <div className="flex flex-col gap-4 px-4 py-4 @md:mx-auto @md:max-w-xl">
        <p className="site-head text-[length:1.25em] leading-tight">{props.titulo}</p>
        <p className={`-mb-2 ${eyebrow}`}>Resumen</p>
        <div className="flex flex-col border border-[var(--s-soft)] [border-radius:var(--s-r)]">
          {lineas.map(([n, c, p]) => (
            <div key={n} className="flex min-h-11 items-center gap-3 border-b border-[var(--s-soft)] px-4 py-3 last:border-b-0">
              <div className="size-11 shrink-0 overflow-hidden [border-radius:var(--s-rb)]">
                <Hatch className="h-full" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.9em] font-semibold">{n}</p>
                <p className={`text-[0.75em] ${muted}`}>Cantidad: {c}</p>
              </div>
              <p className="text-[0.9em] font-semibold">{p}</p>
            </div>
          ))}
        </div>
        <div className="flex min-h-14 items-center gap-3 border border-[var(--s-brand)] bg-[color-mix(in_srgb,var(--s-brand)_12%,transparent)] px-4 py-3 [border-radius:var(--s-r)]">
          <CreditCard aria-hidden="true" size={22} className="shrink-0 text-[var(--s-brand)]" />
          <p className="min-w-0 flex-1 truncate text-[0.9em] font-semibold">{props.metodo}</p>
          <span className="text-[0.75em] font-semibold text-[var(--s-accent)]">Cambiar</span>
        </div>
        <div className="flex flex-col gap-2 text-[0.85em]">
          <div className={`flex justify-between ${muted}`}><span>Subtotal</span><span>$ 365.000</span></div>
          <div className={`flex justify-between ${muted}`}><span>Envío</span><span>Gratis</span></div>
          <div className="flex justify-between border-t border-[var(--s-soft)] pt-2 text-[1.15em] font-bold">
            <span>Total</span><span>{props.total}</span>
          </div>
        </div>
        <span className={btnBlock}>{props.accion}</span>
        <p className={`flex items-center justify-center gap-1 text-[0.75em] ${muted}`}>
          <Lock aria-hidden="true" size={12} /> Pago cifrado y seguro
        </p>
      </div>
    </div>
  ),
})
