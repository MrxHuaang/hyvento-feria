import { Bell, CaretRight, Lock, Question, SignOut, UserCircle } from '@phosphor-icons/react'
import { define } from '../../define'
import { muted } from '../../kit'

const rows = [
  { Icon: Bell, label: 'Notificaciones', on: true },
  { Icon: Lock, label: 'Privacidad y seguridad', on: false },
  { Icon: Question, label: 'Ayuda y soporte', on: false },
  { Icon: SignOut, label: 'Cerrar sesión', on: false },
]

export default define({
  id: 'movil.perfil',
  platforms: ['movil'],
  category: 'contenido',
  name: 'Perfil y ajustes',
  hint: 'Datos de la persona y lista de ajustes',
  icon: UserCircle,
  fields: [
    { key: 'nombre', label: 'Nombre', kind: 'texto', max: 40 },
    { key: 'correo', label: 'Correo', kind: 'texto', max: 60 },
    { key: 'plan', label: 'Plan o nivel', kind: 'texto', max: 24 },
  ],
  defaults: () => ({ nombre: 'Camila Rojas', correo: 'camila.rojas@correo.com', plan: 'Cliente frecuente' }),
  price: 180000,
  days: 2,
  Render: ({ props }) => (
    <div className="text-[var(--s-ink)]">
      <div className="flex items-center gap-3 px-4 py-5">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--s-brand)] text-[var(--s-on-brand)]">
          <UserCircle aria-hidden="true" size={32} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{props.nombre}</p>
          <p className={`truncate text-[0.75em] ${muted}`}>{props.correo}</p>
          <span className="mt-1 inline-block max-w-full truncate bg-[var(--s-soft)] px-2 py-0.5 text-[0.65em] font-semibold [border-radius:var(--s-rb)]">
            {props.plan}
          </span>
        </div>
      </div>
      <div className="@md:mx-auto @md:max-w-lg">
        {rows.map(({ Icon, label, on }) => (
          <div key={label} className="flex min-h-11 items-center gap-3 border-t border-[var(--s-soft)] px-4 py-2">
            <Icon aria-hidden="true" size={20} className="shrink-0 opacity-70" />
            <span className="min-w-0 flex-1 truncate text-[0.9em]">{label}</span>
            {on ? (
              <span aria-hidden="true" className="flex h-6 w-10 shrink-0 items-center justify-end rounded-full bg-[var(--s-brand)] px-0.5">
                <span className="h-5 w-5 rounded-full bg-[var(--s-on-brand)]" />
              </span>
            ) : (
              <CaretRight aria-hidden="true" size={16} className="shrink-0 opacity-40" />
            )}
          </div>
        ))}
      </div>
    </div>
  ),
})
