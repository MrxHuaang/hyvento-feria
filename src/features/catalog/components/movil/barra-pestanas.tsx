import { Bell, House, MagnifyingGlass, SquaresFour, User } from '@phosphor-icons/react'
import { define } from '../../define'

const tabs = [
  { Icon: House, label: 'Inicio' },
  { Icon: MagnifyingGlass, label: 'Buscar' },
  { Icon: Bell, label: 'Avisos' },
  { Icon: SquaresFour, label: 'Pedidos' },
  { Icon: User, label: 'Perfil' },
]
const nums = [['3', '3'], ['4', '4'], ['5', '5']] as const

export default define({
  id: 'movil.barra-pestanas',
  platforms: ['movil'],
  category: 'navegacion',
  zone: 'inferior',
  name: 'Barra de pestañas',
  hint: 'De 3 a 5 pestañas, una activa',
  icon: SquaresFour,
  fields: [
    { key: 'cantidad', label: 'Cantidad de pestañas', kind: 'opcion', options: nums },
    { key: 'activa', label: 'Pestaña activa', kind: 'opcion', options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] },
  ],
  defaults: () => ({ cantidad: '4', activa: '1' }),
  price: 150000,
  days: 1,
  Render: ({ props }) => {
    const n = Math.min(5, Math.max(3, Number(props.cantidad) || 4))
    const active = Math.min(n, Math.max(1, Number(props.activa) || 1))
    return (
      <div className="flex border-t border-[var(--s-soft)] bg-[var(--s-bg)] px-1 pb-2 pt-1 text-[var(--s-ink)]">
        {tabs.slice(0, n).map(({ Icon, label }, i) => {
          const on = i + 1 === active
          return (
            <span key={label} className={`flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 ${on ? 'text-[var(--s-accent)]' : 'opacity-60'}`}>
              <Icon aria-hidden="true" size={22} weight={on ? 'fill' : 'regular'} />
              <span className={`text-[0.65em] ${on ? 'font-semibold' : ''}`}>{label}</span>
            </span>
          )
        })}
      </div>
    )
  },
})
