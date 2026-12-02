import { Newspaper } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, muted, title } from '../../kit'

export default define({
  id: 'web.entradas-blog',
  platforms: ['web'],
  category: 'contenido',
  name: 'Entradas de blog',
  hint: 'Tres artículos con imagen y resumen',
  icon: Newspaper,
  fields: [
    { key: 'titulo', label: 'Título de la sección', kind: 'texto', max: 80 },
    { key: 'e1', label: 'Entrada 1', kind: 'texto', max: 80 },
    { key: 'e2', label: 'Entrada 2', kind: 'texto', max: 80 },
    { key: 'e3', label: 'Entrada 3', kind: 'texto', max: 80 },
    { key: 'resumen', label: 'Resumen de las entradas', kind: 'parrafo', max: 160 },
  ],
  defaults: () => ({
    titulo: 'Del blog',
    e1: 'Cinco ideas para empezar bien el año',
    e2: 'Cómo elegir lo que de verdad necesitas',
    e3: 'Lo que aprendimos atendiendo a mil clientes',
    resumen: 'Consejos prácticos y novedades, en lecturas de cinco minutos.',
  }),
  price: 260000,
  days: 2,
  Render: ({ props }) => (
    <div className="px-5 py-10 text-[var(--s-ink)] @2xl:px-10 @2xl:py-14">
      <p className={`${title} break-words text-[length:1.4em] @2xl:text-[length:1.9em]`}>{props.titulo}</p>
      <div className="mt-6 grid gap-5 @md:grid-cols-3">
        {[props.e1, props.e2, props.e3].map((e, i) => (
          <article key={i} className="min-w-0">
            <div className="overflow-hidden [border-radius:var(--s-r)]">
              <Hatch className="aspect-[3/2]" />
            </div>
            <p className="mt-2 text-[0.7em] font-semibold uppercase tracking-wider text-[var(--s-accent)]">{`Entrada ${i + 1}`}</p>
            <p className="site-head mt-1 break-words text-[length:1.05em] leading-snug">{e}</p>
            <p className={`mt-1 break-words text-[0.8em] leading-relaxed ${muted}`}>{props.resumen}</p>
          </article>
        ))}
      </div>
    </div>
  ),
})
