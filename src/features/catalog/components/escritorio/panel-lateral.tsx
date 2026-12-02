import { ChartBar, Gear, House, Package, SidebarSimple, Users } from '@phosphor-icons/react'
import { define } from '../../define'

const items = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 6)
const icons = [House, Users, Package, ChartBar, Gear, Users]

export default define({
  id: 'escritorio.panel-lateral',
  platforms: ['escritorio'],
  category: 'navegacion',
  zone: 'lateral',
  name: 'Panel lateral',
  hint: 'Navegación por secciones en una columna',
  icon: SidebarSimple,
  fields: [
    { key: 'secciones', label: 'Secciones (separadas por comas)', kind: 'texto', max: 100 },
    { key: 'activa', label: 'Sección activa', kind: 'opcion', options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']] },
  ],
  defaults: () => ({ secciones: 'Inicio, Clientes, Inventario, Reportes, Ajustes', activa: '1' }),
  price: 220000,
  days: 2,
  // Column at desktop width; at phone width the frame turns it into a top strip, so the items flow in a row.
  Render: ({ props, projectName }) => (
    <div className="flex h-full flex-col border-r border-[var(--s-soft)] bg-[var(--s-bg)] p-2 text-[12px] text-[var(--s-ink)] @md:text-[13px] @max-2xl:flex-row @max-2xl:items-center @max-2xl:gap-1 @max-2xl:overflow-hidden @max-2xl:border-b @max-2xl:border-r-0 @max-2xl:py-1.5">
      <p className="site-head mb-2 truncate px-2.5 pt-1 text-[1.1em] @max-2xl:hidden">{projectName}</p>
      <nav className="flex flex-col gap-0.5 @max-2xl:flex-row @max-2xl:gap-1">
        {items(props.secciones).map((s, i) => {
          const I = icons[i] ?? House
          return (
            <span
              key={i}
              className={`flex items-center gap-2 px-2.5 py-1.5 [border-radius:var(--s-rb)] @max-2xl:shrink-0 ${String(i + 1) === props.activa ? 'bg-[var(--s-brand)] font-semibold text-[var(--s-on-brand)]' : 'opacity-75'}`}
            >
              <I aria-hidden="true" size={15} className="shrink-0" />
              <span className="truncate">{s}</span>
            </span>
          )
        })}
      </nav>
      <div className="mt-auto flex items-center gap-2 border-t border-[var(--s-soft)] px-2.5 pt-3 @max-2xl:hidden">
        <span className="grid h-6 w-6 shrink-0 place-items-center bg-[var(--s-soft)] text-[0.85em] font-semibold [border-radius:var(--s-rb)]">MR</span>
        <span className="truncate opacity-60">María Ruiz</span>
      </div>
    </div>
  ),
})
