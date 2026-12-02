import { SidebarSimple } from '@phosphor-icons/react'
import { define } from '../../define'

const items = [
  { n: 'Pedido 1042', s: 'Distribuidora Andina', e: 'Enviado', t: '$ 4.250.000', d: '12 cajas de producto terminado con entrega en bodega central.' },
  { n: 'Pedido 1041', s: 'Café del Valle', e: 'Pendiente', t: '$ 1.980.000', d: 'Espera confirmación de pago para liberar el despacho.' },
  { n: 'Pedido 1040', s: 'Ferretería Central', e: 'Entregado', t: '$ 3.120.000', d: 'Entregado y firmado por el responsable de recepción.' },
  { n: 'Pedido 1039', s: 'Textiles Aurora', e: 'Cancelado', t: '$ 860.000', d: 'Cancelado por el cliente antes del alistamiento.' },
]

export default define({
  id: 'escritorio.lista-detalle',
  platforms: ['escritorio'],
  category: 'datos',
  name: 'Lista y detalle',
  hint: 'Lista a la izquierda y detalle del elemento elegido',
  icon: SidebarSimple,
  fields: [
    { key: 'titulo', label: 'Título de la lista', kind: 'texto', max: 40 },
    { key: 'elegido', label: 'Elemento elegido', kind: 'opcion', options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']] },
    { key: 'nota', label: 'Nota del detalle', kind: 'parrafo', max: 200 },
  ],
  defaults: () => ({ titulo: 'Pedidos recientes', elegido: '1', nota: 'Cualquier cambio queda registrado en el historial del pedido.' }),
  price: 380000,
  days: 4,
  Render: ({ props }) => {
    const sel = items[Number(props.elegido) - 1] ?? items[0]
    return (
      <div className="grid text-[12px] text-[var(--s-ink)] @md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @md:text-[13px]">
        <div className="border-b border-[var(--s-soft)] @md:border-b-0 @md:border-r">
          <p className="site-head border-b border-[var(--s-soft)] px-4 py-2.5 text-[1.1em]">{props.titulo}</p>
          {items.map((it) => (
            <div
              key={it.n}
              className={`border-b border-[var(--s-soft)] px-4 py-2 ${it === sel ? 'bg-[var(--s-brand)] text-[var(--s-on-brand)]' : ''}`}
            >
              <p className="truncate font-semibold">{it.n}</p>
              <p className="truncate opacity-70">{it.s}</p>
            </div>
          ))}
        </div>
        <div className="px-4 py-4">
          <p className="site-head text-[1.4em] leading-tight">{sel.n}</p>
          <p className="mt-0.5 opacity-60">{sel.s}</p>
          <div className="mt-3 flex items-center gap-3">
            <span className="bg-[var(--s-soft)] px-2 py-0.5 font-semibold [border-radius:var(--s-rb)]">{sel.e}</span>
            <span className="font-semibold">{sel.t}</span>
          </div>
          <p className="mt-3 leading-relaxed">{sel.d}</p>
          <p className="mt-3 border-t border-[var(--s-soft)] pt-3 opacity-70">{props.nota}</p>
        </div>
      </div>
    )
  },
})
