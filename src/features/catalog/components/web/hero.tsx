import { Rocket } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, btn, muted } from '../../kit'

export default define({
  id: 'web.hero',
  platforms: ['web'],
  category: 'estructura',
  name: 'Portada',
  hint: 'Título grande, subtítulo y botón',
  icon: Rocket,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 80 },
    { key: 'subtitulo', label: 'Subtítulo', kind: 'parrafo', max: 200 },
    { key: 'boton', label: 'Texto del botón', kind: 'texto', max: 24 },
    { key: 'disposicion', label: 'Disposición', kind: 'opcion', options: [['dividida', 'Dividida'], ['centrada', 'Centrada']] },
  ],
  defaults: ({ projectName }) => ({
    titulo: `${[...projectName].slice(0, 40).join('') || 'Tu negocio'}, simple y a tu medida`,
    subtitulo: 'Todo lo que tu equipo necesita en un solo lugar, listo para usar desde el primer día.',
    boton: 'Probar ahora',
    disposicion: 'dividida',
  }),
  price: 250000,
  days: 2,
  Render: ({ props }) => {
    const split = props.disposicion !== 'centrada'
    return (
      <div
        className={`flex flex-col gap-6 px-5 py-10 text-[var(--s-ink)] @2xl:py-16 ${
          split ? '@2xl:flex-row @2xl:items-center @2xl:gap-10 @2xl:px-10' : 'items-center text-center'
        }`}
      >
        <div className={`min-w-0 ${split ? '@2xl:flex-1' : 'max-w-xl'}`}>
          <p className="site-head text-[length:1.9em] leading-[1.05] @2xl:text-[length:2.6em]">{props.titulo}</p>
          <p className={`mt-3 text-[0.95em] leading-relaxed ${muted}`}>{props.subtitulo}</p>
          <div className={`mt-5 flex items-center gap-3 ${split ? '' : 'justify-center'}`}>
            <span className={`${btn} px-5 py-2.5`}>{props.boton}</span>
            <span className="text-[0.8em] font-semibold text-[var(--s-accent)]">Ver cómo funciona</span>
          </div>
        </div>
        {split && (
          <div className="w-full overflow-hidden [border-radius:var(--s-r)] @2xl:flex-1">
            <Hatch className="aspect-[3/2]" />
          </div>
        )}
      </div>
    )
  },
})
