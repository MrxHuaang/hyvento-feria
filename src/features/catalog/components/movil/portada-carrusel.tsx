import { Slideshow } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch } from '../../kit'

export default define({
  id: 'movil.portada-carrusel',
  platforms: ['movil'],
  category: 'estructura',
  name: 'Portada carrusel',
  hint: 'Tarjetas destacadas que se deslizan',
  icon: Slideshow,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 40 },
    { key: 'etiqueta', label: 'Etiqueta de la primera tarjeta', kind: 'texto', max: 24 },
    { key: 'detalle', label: 'Detalle de la primera tarjeta', kind: 'texto', max: 60 },
  ],
  defaults: () => ({ titulo: 'Para ti esta semana', etiqueta: 'Destacado', detalle: 'Lo mejor de la temporada, elegido para ti' }),
  price: 240000,
  days: 3,
  Render: ({ props }) => (
    <div className="py-4 text-[var(--s-ink)]">
      <p className="site-head px-4 pb-3 text-[length:1.25em] leading-tight @md:px-8">{props.titulo}</p>
      <div className="flex gap-3 overflow-hidden pl-4 @md:pl-8">
        <div className="relative h-56 w-[85%] shrink-0 overflow-hidden text-[var(--s-bg)] [border-radius:var(--s-r)] @md:w-2/5">
          <Hatch className="absolute inset-0 h-full" />
          <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--s-ink)_80%,transparent),transparent)]" />
          <span className="absolute left-3 top-3 max-w-[70%] truncate bg-[var(--s-bg)] px-3 py-1 text-[0.7em] font-semibold uppercase tracking-[0.12em] text-[var(--s-ink)] [border-radius:var(--s-rb)]">
            {props.etiqueta}
          </span>
          <p className="absolute inset-x-0 bottom-0 p-4 text-[0.9em] font-semibold leading-snug">{props.detalle}</p>
        </div>
        <div className="h-56 w-[85%] shrink-0 overflow-hidden [border-radius:var(--s-r)] @md:w-2/5">
          <Hatch className="h-full" />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-center gap-2" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-2 rounded-full ${i === 0 ? 'w-6 bg-[var(--s-brand)]' : 'w-2 bg-[var(--s-soft)]'}`} />
        ))}
      </div>
    </div>
  ),
})
