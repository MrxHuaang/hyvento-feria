import { Bell, Package, Tag, UserCircle } from '@phosphor-icons/react'
import { define } from '../../define'
import { iconTap, muted } from '../../kit'

const items = [
  [Package, 'Tu pedido va en camino', 'Llega hoy entre 2:00 y 4:00 p. m.', 'Hace 5 min', true],
  [Tag, 'Oferta de fin de semana', 'Hasta 30 % de descuento en tu categoría favorita.', 'Hace 2 h', true],
  [UserCircle, 'Actualizamos tu perfil', 'Revisa que tus datos de contacto estén al día.', 'Ayer', false],
  [Package, 'Pedido entregado', 'Cuéntanos qué te pareció tu compra.', 'Hace 3 días', false],
] as const

export default define({
  id: 'movil.notificaciones',
  platforms: ['movil'],
  category: 'comunicacion',
  name: 'Notificaciones',
  hint: 'Centro de avisos: los nuevos van resaltados con punto, los leídos en tono suave',
  icon: Bell,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 40 },
    { key: 'primero', label: 'Primer aviso', kind: 'texto', max: 60 },
  ],
  defaults: () => ({ titulo: 'Notificaciones', primero: items[0][1] }),
  price: 220000,
  days: 3,
  Render: ({ props }) => (
    <div className="@container text-[var(--s-ink)]">
      <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
        <p className="site-head min-w-0 text-[length:1.25em] leading-tight">{props.titulo}</p>
        <span className="flex min-h-11 shrink-0 items-center text-[0.75em] font-semibold text-[var(--s-brand)]">Marcar leídas</span>
      </div>
      {items.map(([Icon, t, d, h, nueva], i) => (
        <div
          key={t}
          className={`flex min-h-11 items-start gap-3 border-b border-[var(--s-soft)] px-4 py-3 ${nueva ? 'bg-[var(--s-soft)]' : ''}`}
        >
          <span
            className={`${iconTap} ${nueva ? 'bg-[var(--s-brand)] text-[var(--s-on-brand)]' : 'bg-[var(--s-soft)] opacity-70'}`}
          >
            <Icon aria-hidden="true" size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className={`text-[0.9em] ${nueva ? 'font-semibold' : 'font-medium'}`}>{i === 0 ? props.primero : t}</p>
            <p className={`text-[0.8em] ${muted}`}>{d}</p>
            <p className={`mt-1 text-[0.75em] ${muted}`}>{h}</p>
          </div>
          {nueva && <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-[var(--s-brand)]" />}
        </div>
      ))}
    </div>
  ),
})
