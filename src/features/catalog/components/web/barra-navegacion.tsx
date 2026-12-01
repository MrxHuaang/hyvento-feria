import { Compass, List } from '@phosphor-icons/react'
import { define } from '../../define'
import { btn } from '../../kit'

const links = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 4)

export default define({
  id: 'web.barra-navegacion',
  platforms: ['web'],
  category: 'navegacion',
  zone: 'superior',
  name: 'Barra de navegación',
  hint: 'Marca, enlaces y botón de contacto',
  icon: Compass,
  fields: [
    { key: 'marca', label: 'Marca', kind: 'texto', max: 30 },
    { key: 'enlaces', label: 'Enlaces (separados por comas)', kind: 'texto', max: 80 },
    { key: 'boton', label: 'Texto del botón', kind: 'texto', max: 24 },
  ],
  defaults: ({ projectName }) => ({
    marca: [...projectName].slice(0, 30).join('') || 'Mi marca',
    enlaces: 'Inicio, Servicios, Nosotros, Contacto',
    boton: 'Empezar',
  }),
  price: 150000,
  days: 1,
  Render: ({ props }) => (
    <div className="flex items-center gap-4 border-b border-[var(--s-soft)] bg-[var(--s-bg)] px-5 py-3 text-[var(--s-ink)]">
      <span className="site-head min-w-0 flex-1 truncate text-[length:1.1em] @md:flex-none">{props.marca}</span>
      <div className="hidden flex-1 items-center justify-center gap-5 text-[0.85em] @md:flex">
        {links(props.enlaces).map((l, i) => (
          <span key={i} className={i === 0 ? 'font-semibold text-[var(--s-accent)]' : 'opacity-70'}>
            {l}
          </span>
        ))}
      </div>
      <span className={`${btn} hidden @md:inline-block`}>{props.boton}</span>
      <List aria-hidden="true" size={22} className="shrink-0 @md:hidden" />
    </div>
  ),
})
