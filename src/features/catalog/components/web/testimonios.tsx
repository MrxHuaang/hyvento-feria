import { Quotes } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, title } from '../../kit'

export default define({
  id: 'web.testimonios',
  platforms: ['web'],
  category: 'contenido',
  name: 'Testimonios',
  hint: 'Opiniones de clientes con su nombre',
  icon: Quotes,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 80 },
    { key: 'cita1', label: 'Opinión 1', kind: 'parrafo', max: 200 },
    { key: 'autor1', label: 'Autor 1', kind: 'texto', max: 40 },
    { key: 'cita2', label: 'Opinión 2', kind: 'parrafo', max: 200 },
    { key: 'autor2', label: 'Autor 2', kind: 'texto', max: 40 },
  ],
  defaults: () => ({
    titulo: 'Lo que dicen quienes ya nos conocen',
    cita1: 'Resolvieron todo en un par de días y el resultado superó lo que esperábamos. Los recomiendo sin dudarlo.',
    autor1: 'Marcela Ortiz, Bogotá',
    cita2: 'Trato amable, claridad en los precios y cumplieron con la fecha. Volveremos a trabajar juntos.',
    autor2: 'Andrés Cifuentes, Medellín',
  }),
  price: 220000,
  days: 2,
  Render: ({ props }) => (
    <div className="px-5 py-10 text-[var(--s-ink)] @2xl:px-10 @2xl:py-14">
      <p className={`${title} break-words text-[length:1.4em] @2xl:text-[length:1.9em]`}>{props.titulo}</p>
      <div className="mt-6 grid gap-4 @md:grid-cols-2">
        {[
          [props.cita1, props.autor1],
          [props.cita2, props.autor2],
        ].map(([q, a], i) => (
          <figure key={i} className="min-w-0 border border-[var(--s-soft)] p-5 [border-radius:var(--s-r)]">
            <Quotes size={22} weight="fill" aria-hidden="true" className="text-[var(--s-brand)]" />
            <blockquote className="mt-2 break-words text-[0.9em] leading-relaxed">{q}</blockquote>
            <figcaption className="mt-4 flex items-center gap-3">
              <span className="h-9 w-9 shrink-0 overflow-hidden rounded-full">
                <Hatch className="h-full" />
              </span>
              <span className="min-w-0 break-words text-[0.8em] font-semibold">{a}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  ),
})
