import { ImageSquare } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, btnBlock, eyebrow, muted } from '../../kit'

/** Secondary action on the soft surface, 44 px tall. Moves to the kit when a second piece needs it. */
const btnSoft =
  'flex min-h-11 items-center justify-center bg-[var(--s-soft)] px-5 text-center text-[0.9em] font-semibold text-[var(--s-ink)] [border-radius:var(--s-rb)]'

const name = (s: string) => [...s].slice(0, 20).join('') || 'tu negocio'

export default define({
  id: 'movil.portada-imagen',
  platforms: ['movil'],
  category: 'estructura',
  name: 'Portada con imagen',
  hint: 'Imagen de fondo o dividida con texto',
  icon: ImageSquare,
  fields: [
    { key: 'variante', label: 'Estilo', kind: 'opcion', options: [['fondo', 'Imagen de fondo'], ['dividida', 'Texto e imagen']] },
    { key: 'etiqueta', label: 'Etiqueta', kind: 'texto', max: 24 },
    { key: 'titulo', label: 'Título', kind: 'texto', max: 60 },
    { key: 'texto', label: 'Texto', kind: 'parrafo', max: 140 },
    { key: 'boton', label: 'Texto del botón', kind: 'texto', max: 24 },
  ],
  defaults: ({ projectName }) => ({
    variante: 'fondo',
    etiqueta: 'Novedad',
    titulo: `Todo lo de ${name(projectName)} en un solo lugar`,
    texto: 'Descubre lo nuevo de la temporada y pide con unos pocos toques.',
    boton: 'Ver novedades',
  }),
  price: 220000,
  days: 2,
  Render: ({ props }) => {
    if (props.variante === 'dividida') {
      return (
        <div className="flex flex-col gap-4 p-4 text-[var(--s-ink)] @md:flex-row @md:items-center @md:gap-8 @md:p-8">
          <div className="overflow-hidden [border-radius:var(--s-r)] @md:w-1/2 @md:shrink-0">
            <Hatch className="aspect-[4/3]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className={eyebrow}>{props.etiqueta}</p>
            <p className="site-head mt-1 text-[length:1.5em] leading-tight">{props.titulo}</p>
            <p className={`mt-2 text-[0.9em] leading-relaxed ${muted}`}>{props.texto}</p>
            <div className="mt-4 flex flex-col gap-2">
              <span className={btnBlock}>{props.boton}</span>
              <span className={btnSoft}>Ver más</span>
            </div>
          </div>
        </div>
      )
    }
    return (
      <div className="relative h-[360px] overflow-hidden text-[var(--s-bg)]">
        <Hatch className="absolute inset-0 h-full" />
        <div className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--s-ink)_80%,transparent),transparent)]" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 p-4 @md:p-8">
          <span className="bg-[var(--s-bg)] px-3 py-1 text-[0.7em] font-semibold uppercase tracking-[0.12em] text-[var(--s-ink)] [border-radius:var(--s-rb)]">
            {props.etiqueta}
          </span>
          <p className="site-head min-w-0 text-[length:1.5em] leading-tight">{props.titulo}</p>
          <p className="min-w-0 text-[0.9em] leading-relaxed opacity-90">{props.texto}</p>
          <span className={`${btnBlock} mt-2 w-full @md:w-auto`}>{props.boton}</span>
        </div>
      </div>
    )
  },
})
