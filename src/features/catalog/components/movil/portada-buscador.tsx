import { Coffee, ForkKnife, IceCream, MagnifyingGlass, Pizza } from '@phosphor-icons/react'
import { define } from '../../define'
import { muted } from '../../kit'

const cats = [[ForkKnife, 'Comida'], [Coffee, 'Café'], [Pizza, 'Pizza'], [IceCream, 'Postres']] as const

export default define({
  id: 'movil.portada-buscador',
  platforms: ['movil'],
  category: 'estructura',
  name: 'Portada con buscador',
  hint: 'Saludo, búsqueda y categorías',
  icon: MagnifyingGlass,
  fields: [
    { key: 'saludo', label: 'Saludo', kind: 'texto', max: 40 },
    { key: 'titulo', label: 'Título', kind: 'texto', max: 60 },
    { key: 'placeholder', label: 'Texto del buscador', kind: 'texto', max: 40 },
  ],
  defaults: () => ({ saludo: 'Hola, Ana', titulo: '¿Qué quieres pedir hoy?', placeholder: 'Busca platos o tiendas' }),
  price: 200000,
  days: 2,
  Render: ({ props }) => (
    <div className="flex flex-col gap-4 bg-[var(--s-brand)] px-4 pb-6 pt-6 text-[var(--s-on-brand)] [border-radius:0_0_var(--s-r)_var(--s-r)] @md:px-10 @md:pb-8">
      <div className="min-w-0">
        <p className="truncate text-[0.9em] opacity-80">{props.saludo}</p>
        <p className="site-head mt-1 text-[length:1.5em] leading-tight">{props.titulo}</p>
      </div>
      <div className="flex h-12 items-center gap-2 bg-[var(--s-bg)] px-4 [border-radius:var(--s-rb)]">
        <MagnifyingGlass aria-hidden="true" size={20} className="shrink-0 text-[var(--s-ink)] opacity-60" />
        <span className={`min-w-0 truncate text-[0.9em] ${muted}`}>{props.placeholder}</span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {cats.map(([Icon, label]) => (
          <div key={label} className="flex min-w-0 flex-col items-center gap-1">
            <span className="flex size-12 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--s-on-brand)_16%,transparent)]">
              <Icon aria-hidden="true" size={22} />
            </span>
            <span className="max-w-full truncate text-[0.75em] font-semibold">{label}</span>
          </div>
        ))}
      </div>
    </div>
  ),
})
