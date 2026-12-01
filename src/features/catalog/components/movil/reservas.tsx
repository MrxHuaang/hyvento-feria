import { CalendarCheck } from '@phosphor-icons/react'
import { define } from '../../define'
import { btn, muted } from '../../kit'

const dias = [['Lun', '14'], ['Mar', '15'], ['Mié', '16'], ['Jue', '17'], ['Vie', '18'], ['Sáb', '19'], ['Dom', '20']]
const horas = ['9:00', '10:30', '12:00', '2:30', '4:00', '5:30']

export default define({
  id: 'movil.reservas',
  platforms: ['movil'],
  category: 'comercio',
  name: 'Reserva de turno',
  hint: 'Días y horarios disponibles para agendar',
  icon: CalendarCheck,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 40 },
    { key: 'servicio', label: 'Servicio', kind: 'texto', max: 50 },
    { key: 'accion', label: 'Texto del botón', kind: 'texto', max: 24 },
  ],
  defaults: ({ projectName }) => ({ titulo: 'Reserva tu turno', servicio: `Consulta general en ${projectName}`, accion: 'Confirmar turno' }),
  price: 300000,
  days: 4,
  Render: ({ props }) => (
    <div className="@container text-[var(--s-ink)]">
      <div className="flex flex-col gap-4 px-4 py-4 @md:mx-auto @md:max-w-xl">
        <div>
          <p className="site-head text-[length:1.25em] leading-tight">{props.titulo}</p>
          <p className={`text-[0.8em] ${muted}`}>{props.servicio}</p>
        </div>
        <p className="text-[0.7em] font-semibold uppercase tracking-widest opacity-60">Septiembre</p>
        <div className="grid grid-cols-7 gap-1 @md:gap-2">
          {dias.map(([d, n], i) => (
            <div
              key={d}
              className={`flex min-h-11 flex-col items-center justify-center border text-[0.7em] [border-radius:var(--s-rb)] ${i === 2 ? 'border-[var(--s-brand)] bg-[var(--s-brand)] text-[var(--s-on-brand)]' : 'border-[var(--s-soft)]'}`}
            >
              <span className="opacity-70">{d}</span>
              <span className="text-[1.3em] font-bold">{n}</span>
            </div>
          ))}
        </div>
        <p className="text-[0.7em] font-semibold uppercase tracking-widest opacity-60">Horarios disponibles</p>
        <div className="grid grid-cols-3 gap-2 @md:grid-cols-6">
          {horas.map((h, i) => (
            <span
              key={h}
              className={`flex min-h-11 items-center justify-center border text-[0.8em] font-semibold [border-radius:var(--s-rb)] ${i === 1 ? 'border-[var(--s-brand)] text-[var(--s-brand)]' : 'border-[var(--s-soft)]'} ${i === 4 ? 'line-through opacity-40' : ''}`}
            >
              {h}
            </span>
          ))}
        </div>
        <span className={`${btn} flex min-h-11 items-center justify-center text-center`}>{props.accion}</span>
      </div>
    </div>
  ),
})
