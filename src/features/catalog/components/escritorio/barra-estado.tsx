import { CheckCircle, CloudCheck } from '@phosphor-icons/react'
import { define } from '../../define'

export default define({
  id: 'escritorio.barra-estado',
  platforms: ['escritorio'],
  category: 'estructura',
  zone: 'inferior',
  name: 'Barra de estado',
  hint: 'Estado de la sesión al pie de la ventana',
  icon: CloudCheck,
  fields: [
    { key: 'estado', label: 'Estado', kind: 'texto', max: 40 },
    { key: 'usuario', label: 'Usuario', kind: 'texto', max: 30 },
  ],
  defaults: () => ({ estado: 'Todos los cambios guardados', usuario: 'María Ruiz' }),
  price: 120000,
  days: 1,
  Render: ({ props }) => (
    <div className="flex items-center gap-3 border-t border-[var(--s-soft)] bg-[var(--s-soft)] px-3 py-1 text-[12px] text-[var(--s-ink)] @md:text-[13px]">
      <span className="flex min-w-0 items-center gap-1.5">
        <CheckCircle aria-hidden="true" size={13} weight="fill" className="shrink-0 text-[var(--s-brand)]" />
        <span className="truncate">{props.estado}</span>
      </span>
      <span className="ml-auto hidden shrink-0 opacity-60 @md:inline">128 registros</span>
      <span className="hidden h-3 w-px shrink-0 bg-[var(--s-ink)] opacity-20 @md:block" />
      <span className="ml-auto shrink-0 truncate opacity-60 @md:ml-0 @max-md:max-w-[40%]">{props.usuario}</span>
    </div>
  ),
})
