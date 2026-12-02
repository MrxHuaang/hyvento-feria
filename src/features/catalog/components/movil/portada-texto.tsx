import { TextAa } from '@phosphor-icons/react'
import { define } from '../../define'
import { btnBlock, muted } from '../../kit'

const name = (s: string) => [...s].slice(0, 20).join('') || 'tu negocio'
const stats = [['4,9', 'Calificación'], ['12 k', 'Clientes'], ['24/7', 'Soporte']]

export default define({
  id: 'movil.portada-texto',
  platforms: ['movil'],
  category: 'estructura',
  name: 'Portada de texto',
  hint: 'Centrada y sobria, o con cifras',
  icon: TextAa,
  fields: [
    { key: 'variante', label: 'Estilo', kind: 'opcion', options: [['centrada', 'Centrada'], ['cifras', 'Con cifras']] },
    { key: 'etiqueta', label: 'Etiqueta', kind: 'texto', max: 24 },
    { key: 'titulo', label: 'Título', kind: 'texto', max: 60 },
    { key: 'texto', label: 'Texto', kind: 'parrafo', max: 140 },
    { key: 'boton', label: 'Texto del botón', kind: 'texto', max: 24 },
  ],
  defaults: ({ projectName }) => ({
    variante: 'centrada',
    etiqueta: 'Nuevo',
    titulo: `Bienvenido a ${name(projectName)}`,
    texto: 'Una forma simple de pedir, reservar y seguir todo desde tu teléfono.',
    boton: 'Comenzar',
  }),
  price: 160000,
  days: 1,
  Render: ({ props }) => {
    if (props.variante === 'cifras') {
      return (
        <div className="flex flex-col gap-6 px-4 py-6 text-[var(--s-ink)] @md:px-10 @md:py-10">
          <div className="min-w-0 max-w-md">
            <p className="text-[0.7em] font-semibold uppercase tracking-[0.12em] text-[var(--s-accent)]">{props.etiqueta}</p>
            <p className="site-head mt-1 text-[length:1.75em] leading-tight">{props.titulo}</p>
            <p className={`mt-2 text-[0.9em] leading-relaxed ${muted}`}>{props.texto}</p>
            <span className={`${btnBlock} mt-4`}>{props.boton}</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {stats.map(([n, l]) => (
              <div key={l} className="min-w-0 bg-[var(--s-soft)] p-3 text-center [border-radius:var(--s-r)]">
                <p className="site-head text-[length:1.25em] leading-tight text-[var(--s-accent)]">{n}</p>
                <p className={`truncate text-[0.7em] ${muted}`}>{l}</p>
              </div>
            ))}
          </div>
        </div>
      )
    }
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-8 text-center text-[var(--s-ink)] @md:px-10 @md:py-12">
        <span className="bg-[color-mix(in_srgb,var(--s-brand)_12%,transparent)] px-3 py-1 text-[0.7em] font-semibold uppercase tracking-[0.12em] text-[var(--s-brand)] [border-radius:var(--s-rb)]">
          {props.etiqueta}
        </span>
        <p className="site-head min-w-0 max-w-md text-[length:1.75em] leading-tight">{props.titulo}</p>
        <p className={`min-w-0 max-w-sm text-[0.9em] leading-relaxed ${muted}`}>{props.texto}</p>
        <span className={`${btnBlock} mt-3 w-full max-w-sm`}>{props.boton}</span>
      </div>
    )
  },
})
