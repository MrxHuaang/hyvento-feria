import { PencilRuler } from '@phosphor-icons/react'
import { define } from '../../define'
import { muted, pad, title } from '../../kit'

export default define({
  id: 'comun.personalizado',
  platforms: ['web', 'escritorio', 'movil'],
  category: 'personalizado',
  name: 'Personalizado',
  hint: 'Describe lo que no encuentras',
  icon: PencilRuler,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 80 },
    { key: 'descripcion', label: 'Descripción', kind: 'parrafo', max: 600 },
  ],
  defaults: () => ({ titulo: 'Bloque a la medida', descripcion: '' }),
  price: null,
  days: 5,
  Render: ({ props }) => (
    <div className={`${pad} text-[var(--s-ink)]`}>
      <div className="relative border-2 border-dashed border-[var(--s-brand)] p-4 [border-radius:var(--s-r)]">
        <span className="absolute -top-2.5 right-3 rotate-2 bg-[var(--s-bg)] px-2 text-[0.65em] font-semibold uppercase tracking-widest text-[var(--s-accent)]">
          A la medida
        </span>
        <p className={title}>{props.titulo}</p>
        <p className={`mt-2 whitespace-pre-line text-[0.85em] ${props.descripcion ? '' : muted}`}>
          {props.descripcion || 'Describe lo que necesitas en el panel'}
        </p>
        <p className="mt-3 border-t border-dashed border-[var(--s-soft)] pt-2 text-[0.7em] text-[var(--s-accent)]">
          Se construirá en cuanto se pase al proceso de compra
        </p>
      </div>
    </div>
  ),
})
