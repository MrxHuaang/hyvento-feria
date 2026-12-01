import { Lightning, ShieldCheck, Sparkle } from '@phosphor-icons/react'
import { define } from '../../define'
import { muted, title } from '../../kit'

const ICONS = [Sparkle, Lightning, ShieldCheck]

export default define({
  id: 'web.caracteristicas',
  platforms: ['web'],
  category: 'contenido',
  name: 'Características',
  hint: 'Tres ventajas con icono',
  icon: Sparkle,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 80 },
    { key: 'subtitulo', label: 'Subtítulo', kind: 'parrafo', max: 200 },
    { key: 'c1', label: 'Característica 1', kind: 'texto', max: 60 },
    { key: 'c2', label: 'Característica 2', kind: 'texto', max: 60 },
    { key: 'c3', label: 'Característica 3', kind: 'texto', max: 60 },
  ],
  defaults: ({ projectName }) => ({
    titulo: `Lo que hace distinto a ${[...projectName].slice(0, 40).join('') || 'tu negocio'}`,
    subtitulo: 'Tres razones por las que tus clientes vuelven y te recomiendan.',
    c1: 'Atención cercana',
    c2: 'Respuesta rápida',
    c3: 'Calidad garantizada',
  }),
  price: 200000,
  days: 2,
  Render: ({ props }) => (
    <div className="px-5 py-10 text-[var(--s-ink)] @2xl:px-10 @2xl:py-14">
      <div className="max-w-xl">
        <p className={`${title} break-words text-[length:1.4em] @2xl:text-[length:1.9em]`}>{props.titulo}</p>
        <p className={`mt-2 break-words text-[0.9em] leading-relaxed ${muted}`}>{props.subtitulo}</p>
      </div>
      <div className="mt-6 grid gap-4 @md:grid-cols-3">
        {[props.c1, props.c2, props.c3].map((c, i) => {
          const Ico = ICONS[i]
          return (
            <div key={i} className="min-w-0 border border-[var(--s-soft)] p-4 [border-radius:var(--s-r)]">
              <span className="grid h-9 w-9 place-items-center bg-[var(--s-soft)] text-[var(--s-brand)] [border-radius:var(--s-r)]">
                <Ico size={18} aria-hidden="true" />
              </span>
              <p className="mt-3 break-words text-[0.95em] font-semibold">{c}</p>
              <div className="mt-2 space-y-1.5" aria-hidden="true">
                <div className="h-1.5 w-full bg-[var(--s-soft)]" />
                <div className="h-1.5 w-4/5 bg-[var(--s-soft)]" />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  ),
})
