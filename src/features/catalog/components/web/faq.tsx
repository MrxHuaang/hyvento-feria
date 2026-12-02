import { Minus, Plus, Question } from '@phosphor-icons/react'
import { define } from '../../define'

export default define({
  id: 'web.faq',
  platforms: ['web'],
  category: 'contenido',
  name: 'Preguntas frecuentes',
  hint: 'Acordeón con la primera respuesta abierta',
  icon: Question,
  fields: [
    { key: 'q1', label: 'Pregunta 1', kind: 'texto', max: 100 },
    { key: 'a1', label: 'Respuesta 1', kind: 'parrafo', max: 300 },
    { key: 'q2', label: 'Pregunta 2', kind: 'texto', max: 100 },
    { key: 'a2', label: 'Respuesta 2', kind: 'parrafo', max: 300 },
    { key: 'q3', label: 'Pregunta 3', kind: 'texto', max: 100 },
    { key: 'a3', label: 'Respuesta 3', kind: 'parrafo', max: 300 },
  ],
  defaults: () => ({
    q1: '¿Necesito reservar?',
    a1: 'No es obligatorio, pero te lo recomendamos los fines de semana.',
    q2: '¿Qué medios de pago reciben?',
    a2: 'Efectivo, Nequi, PSE y tarjeta.',
    q3: '¿Tienen parqueadero?',
    a3: 'Sí, a media cuadra hay uno con convenio.',
  }),
  price: 180000,
  days: 1,
  Render: ({ props }) => (
    <div className="grid gap-5 px-5 py-10 text-[var(--s-ink)] @md:grid-cols-[0.7fr_1.3fr] @md:gap-10 @2xl:px-10 @2xl:py-14">
      <p className="site-head break-words text-[length:1.6em] leading-[1.05] @md:text-[length:2em]">Preguntas frecuentes</p>
      <div className="min-w-0 border-t border-[var(--s-soft)]">
        {[
          [props.q1, props.a1],
          [props.q2, props.a2],
          [props.q3, props.a3],
        ].map(([q, a], i) => (
          <div key={i} className="border-b border-[var(--s-soft)] py-3">
            <div className="flex items-center justify-between gap-4">
              <span className="min-w-0 break-words font-semibold">{q}</span>
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[var(--s-soft)]">
                {i === 0 ? <Minus size={12} aria-hidden="true" /> : <Plus size={12} aria-hidden="true" />}
              </span>
            </div>
            {i === 0 && <p className="mt-2 max-w-[60ch] break-words pb-1 text-[0.85em] leading-relaxed opacity-75">{a}</p>}
          </div>
        ))}
      </div>
    </div>
  ),
})
