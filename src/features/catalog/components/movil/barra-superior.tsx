import { CaretLeft, DotsThree, Layout } from '@phosphor-icons/react'
import { define } from '../../define'

export default define({
  id: 'movil.barra-superior',
  platforms: ['movil'],
  category: 'navegacion',
  zone: 'superior',
  name: 'Barra superior',
  hint: 'Título de pantalla con atrás y acción',
  icon: Layout,
  fields: [{ key: 'titulo', label: 'Título de la pantalla', kind: 'texto', max: 28 }],
  defaults: ({ projectName }) => ({ titulo: [...projectName].slice(0, 28).join('') || 'Mis pedidos' }),
  price: 120000,
  days: 1,
  Render: ({ props }) => (
    <div className="flex h-14 items-center border-b border-[var(--s-soft)] bg-[var(--s-bg)] px-2 text-[var(--s-ink)]">
      <CaretLeft aria-hidden="true" size={22} className="m-2.5 shrink-0 text-[var(--s-accent)]" />
      <span className="site-head min-w-0 flex-1 truncate text-center text-[length:1.05em]">{props.titulo}</span>
      <DotsThree aria-hidden="true" size={22} weight="bold" className="m-2.5 shrink-0" />
    </div>
  ),
})
