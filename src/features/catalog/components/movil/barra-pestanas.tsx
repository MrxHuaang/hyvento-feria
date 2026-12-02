import { Bell, House, MagnifyingGlass, Plus, SquaresFour, User } from '@phosphor-icons/react'
import { define } from '../../define'

const tabs = [
  { Icon: House, label: 'Inicio' },
  { Icon: MagnifyingGlass, label: 'Buscar' },
  { Icon: Bell, label: 'Avisos', badge: '2' },
  { Icon: SquaresFour, label: 'Pedidos' },
  { Icon: User, label: 'Perfil' },
]
const nums = [['3', '3'], ['4', '4'], ['5', '5']] as const
type Tab = (typeof tabs)[number] & { badge?: string }

/** iOS home indicator: the bottom safe area of the phone. */
const Home = () => <span aria-hidden="true" className="mx-auto mt-2 block h-1 w-28 rounded-full bg-[var(--s-ink)] opacity-80" />

function Item({ tab, on }: { tab: Tab; on: boolean }) {
  const { Icon } = tab
  return (
    <span className={`flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 ${on ? 'text-[var(--s-accent)]' : 'opacity-60'}`}>
      <span className={`relative flex h-7 w-14 max-w-full items-center justify-center rounded-full ${on ? 'bg-[color-mix(in_srgb,var(--s-brand)_14%,transparent)]' : ''}`}>
        <Icon aria-hidden="true" size={22} weight={on ? 'fill' : 'regular'} />
        {tab.badge && (
          <span className="absolute -top-1 right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--s-brand)] px-1 text-[0.55em] font-bold text-[var(--s-on-brand)]">{tab.badge}</span>
        )}
      </span>
      <span className={`max-w-full truncate text-[0.65em] ${on ? 'font-semibold' : ''}`}>{tab.label}</span>
    </span>
  )
}

export default define({
  id: 'movil.barra-pestanas',
  platforms: ['movil'],
  category: 'navegacion',
  zone: 'inferior',
  name: 'Barra de pestañas',
  hint: 'De 3 a 5 pestañas: clásica, flotante o con botón central',
  icon: SquaresFour,
  fields: [
    { key: 'cantidad', label: 'Cantidad de pestañas', kind: 'opcion', options: nums },
    { key: 'activa', label: 'Pestaña activa', kind: 'opcion', options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] },
    {
      key: 'estilo',
      label: 'Estilo',
      kind: 'opcion',
      implicit: true,
      options: [['clasica', 'Clásica con etiquetas'], ['flotante', 'Flotante tipo píldora'], ['central', 'Con botón central']],
    },
  ],
  // `estilo` came later and is implicit: a block without it shows 'clasica', the look it had.
  defaults: () => ({ cantidad: '4', activa: '1', estilo: 'clasica' }),
  price: 150000,
  days: 1,
  Render: ({ props }) => {
    const n = Math.min(5, Math.max(3, Number(props.cantidad) || 4))
    const active = Math.min(n, Math.max(1, Number(props.activa) || 1))
    const shown = tabs.slice(0, n)

    if (props.estilo === 'flotante') {
      return (
        <div className="bg-[var(--s-bg)] px-4 pt-2 pb-2 text-[var(--s-bg)]">
          <div className="flex min-h-14 min-w-0 items-center justify-around gap-1 rounded-full bg-[var(--s-ink)] px-2 shadow-[0_8px_24px_color-mix(in_srgb,var(--s-ink)_30%,transparent)]">
            {shown.map(({ Icon, label }, i) => {
              const on = i + 1 === active
              return (
                <span key={label} className={`flex h-11 min-w-0 items-center justify-center gap-2 rounded-full ${on ? 'shrink bg-[var(--s-brand)] px-3 text-[var(--s-on-brand)]' : 'w-11 shrink opacity-70'}`}>
                  <Icon aria-hidden="true" size={22} weight={on ? 'fill' : 'regular'} className="shrink-0" />
                  {on && <span className="truncate text-[0.75em] font-semibold">{label}</span>}
                </span>
              )
            })}
          </div>
          <Home />
        </div>
      )
    }

    if (props.estilo === 'central') {
      const half = Math.ceil(n / 2)
      return (
        <div className="relative border-t border-[var(--s-soft)] bg-[var(--s-bg)] px-1 pt-1 pb-2 text-[var(--s-ink)]">
          <div className="flex items-end">
            {shown.slice(0, half).map((t, i) => <Item key={t.label} tab={t} on={i + 1 === active} />)}
            <span className="flex min-w-0 flex-1 justify-center">
              <span className="-mt-7 flex aspect-square w-full max-w-14 items-center justify-center rounded-full border-4 border-[var(--s-bg)] bg-[var(--s-brand)] text-[var(--s-on-brand)] shadow-[0_6px_16px_color-mix(in_srgb,var(--s-brand)_45%,transparent)]">
                <Plus aria-hidden="true" size={24} weight="bold" />
              </span>
            </span>
            {shown.slice(half).map((t, i) => <Item key={t.label} tab={t} on={half + i + 1 === active} />)}
          </div>
          <Home />
        </div>
      )
    }

    // Clásica (and blocks without `estilo`): exactly the look it had before the styles, no indicator or badge.
    return (
      <div className="flex border-t border-[var(--s-soft)] bg-[var(--s-bg)] px-1 pb-2 pt-1 text-[var(--s-ink)]">
        {shown.map(({ Icon, label }, i) => {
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
