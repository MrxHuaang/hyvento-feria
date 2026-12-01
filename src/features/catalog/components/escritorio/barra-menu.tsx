import { Rows } from '@phosphor-icons/react'
import { define } from '../../define'

const items = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 6)

export default define({
  id: 'escritorio.barra-menu',
  platforms: ['escritorio'],
  category: 'navegacion',
  zone: 'superior',
  name: 'Barra de menú',
  hint: 'Archivo, Editar, Ver, Ayuda',
  icon: Rows,
  fields: [{ key: 'menus', label: 'Menús (separados por comas)', kind: 'texto', max: 80 }],
  defaults: () => ({ menus: 'Archivo, Editar, Ver, Ayuda' }),
  price: 120000,
  days: 1,
  Render: ({ props }) => (
    <div className="flex items-center gap-0.5 overflow-hidden border-b border-[var(--s-soft)] bg-[var(--s-bg)] px-2 py-1 text-[12px] text-[var(--s-ink)] @md:text-[13px]">
      {items(props.menus).map((m, i) => (
        <span key={i} className={`shrink-0 truncate px-2.5 py-1 [border-radius:var(--s-rb)] ${i === 0 ? 'bg-[var(--s-soft)]' : ''}`}>
          {m}
        </span>
      ))}
    </div>
  ),
})
