import { FloppyDisk, FolderOpen, MagnifyingGlass, Plus, Printer, Wrench } from '@phosphor-icons/react'
import { define } from '../../define'

const tools = [FolderOpen, FloppyDisk, Printer]

export default define({
  id: 'escritorio.barra-herramientas',
  platforms: ['escritorio'],
  category: 'navegacion',
  zone: 'superior',
  name: 'Barra de herramientas',
  hint: 'Acciones rápidas y búsqueda',
  icon: Wrench,
  fields: [
    { key: 'accion', label: 'Acción principal', kind: 'texto', max: 24 },
    { key: 'busqueda', label: 'Texto de la búsqueda', kind: 'texto', max: 40 },
  ],
  defaults: () => ({ accion: 'Nuevo', busqueda: 'Buscar…' }),
  price: 180000,
  days: 1,
  Render: ({ props }) => (
    <div className="flex items-center gap-2 border-b border-[var(--s-soft)] bg-[var(--s-bg)] px-3 py-1.5 text-[12px] text-[var(--s-ink)] @md:text-[13px]">
      <span className="inline-flex shrink-0 items-center gap-1 bg-[var(--s-brand)] px-2.5 py-1 font-semibold text-[var(--s-on-brand)] [border-radius:var(--s-rb)]">
        <Plus aria-hidden="true" size={13} weight="bold" />
        <span className="hidden @md:inline">{props.accion}</span>
      </span>
      <span className="hidden h-4 w-px bg-[var(--s-soft)] @md:block" />
      {tools.map((T, i) => (
        <span key={i} className={`h-7 w-7 shrink-0 place-items-center bg-[var(--s-soft)] [border-radius:var(--s-rb)] ${i ? 'hidden @md:grid' : 'grid'}`}>
          <T aria-hidden="true" size={15} />
        </span>
      ))}
      <span className="ml-auto flex min-w-0 max-w-[14rem] flex-1 items-center gap-1.5 border border-[var(--s-soft)] px-2 py-1 opacity-70 [border-radius:var(--s-rb)]">
        <MagnifyingGlass aria-hidden="true" size={13} className="shrink-0" />
        <span className="truncate">{props.busqueda}</span>
      </span>
    </div>
  ),
})
