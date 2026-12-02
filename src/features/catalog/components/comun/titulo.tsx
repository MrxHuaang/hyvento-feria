import { CaretRight, TextH } from '@phosphor-icons/react'
import { define } from '../../define'
import { eyebrow, muted } from '../../kit'

export default define({
  id: 'comun.titulo',
  platforms: ['movil', 'web', 'escritorio'],
  category: 'contenido',
  name: 'Título de sección',
  hint: 'Grande, con etiqueta o con acción a la derecha',
  icon: TextH,
  fields: [
    { key: 'estilo', label: 'Estilo', kind: 'opcion', options: [['grande', 'Grande'], ['etiqueta', 'Con etiqueta y subtítulo'], ['accion', 'Con acción a la derecha']] },
    { key: 'titulo', label: 'Título', kind: 'texto', max: 60 },
    { key: 'etiqueta', label: 'Etiqueta (estilo con etiqueta)', kind: 'texto', max: 24 },
    { key: 'subtitulo', label: 'Subtítulo', kind: 'texto', max: 120 },
    { key: 'accion', label: 'Acción (estilo con acción)', kind: 'texto', max: 20 },
  ],
  defaults: () => ({
    estilo: 'grande',
    titulo: 'Para ti',
    etiqueta: 'Novedades',
    subtitulo: 'Elegidos según lo que más te gusta',
    accion: 'Ver todo',
  }),
  price: 60000,
  days: 1,
  Render: ({ props }) => {
    if (props.estilo === 'accion') {
      return (
        <div className="flex min-h-14 items-end gap-3 px-4 pt-6 pb-2 text-[var(--s-ink)]">
          <div className="min-w-0 flex-1">
            <p className="site-head truncate text-[length:1.25em] leading-tight">{props.titulo}</p>
            {props.subtitulo && <p className={`mt-1 truncate text-[0.8em] ${muted}`}>{props.subtitulo}</p>}
          </div>
          <span className="flex min-h-11 shrink-0 items-center gap-1 text-[0.85em] font-semibold text-[var(--s-accent)]">
            {props.accion}
            <CaretRight aria-hidden="true" size={14} weight="bold" />
          </span>
        </div>
      )
    }
    if (props.estilo === 'etiqueta') {
      return (
        <div className="px-4 pt-6 pb-2 text-[var(--s-ink)]">
          <p className={eyebrow}>{props.etiqueta}</p>
          <p className="site-head mt-2 text-[length:1.5em] leading-tight">{props.titulo}</p>
          {props.subtitulo && <p className={`mt-2 max-w-prose text-[0.9em] leading-relaxed ${muted}`}>{props.subtitulo}</p>}
        </div>
      )
    }
    // grande: iOS large title
    return (
      <div className="px-4 pt-4 pb-2 text-[var(--s-ink)]">
        <p className="site-head text-[length:2em] leading-[1.1] tracking-tight">{props.titulo}</p>
        {props.subtitulo && <p className={`mt-1 text-[0.85em] ${muted}`}>{props.subtitulo}</p>}
      </div>
    )
  },
})
