import { WarningCircle } from '@phosphor-icons/react'
import { define } from '../../define'

export default define({
  id: 'escritorio.dialogo',
  platforms: ['escritorio'],
  category: 'comunicacion',
  name: 'Diálogo de confirmación',
  hint: 'Pregunta antes de una acción que no se deshace',
  icon: WarningCircle,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 60 },
    { key: 'mensaje', label: 'Mensaje', kind: 'parrafo', max: 240 },
    { key: 'confirmar', label: 'Texto de confirmar', kind: 'texto', max: 20 },
  ],
  defaults: () => ({
    titulo: '¿Eliminar el cliente?',
    mensaje: 'Se borrarán sus pedidos y su historial. Esta acción no se puede deshacer.',
    confirmar: 'Eliminar',
  }),
  price: 150000,
  days: 1,
  Render: ({ props }) => (
    <div className="grid place-items-center bg-[var(--s-soft)] px-3 py-8 text-[12px] text-[var(--s-ink)] @md:text-[13px]">
      <div className="w-full max-w-sm border border-[var(--s-soft)] bg-[var(--s-bg)] p-4 shadow-lg [border-radius:var(--s-r)]">
        <div className="flex gap-3">
          <WarningCircle aria-hidden="true" size={24} weight="fill" className="shrink-0 text-[var(--s-accent)]" />
          <div className="min-w-0">
            <p className="site-head text-[1.15em] leading-tight">{props.titulo}</p>
            <p className="mt-1.5 leading-relaxed opacity-65">{props.mensaje}</p>
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <span className="border border-[var(--s-soft)] px-3 py-1.5 [border-radius:var(--s-rb)]">Cancelar</span>
          <span className="bg-[var(--s-brand)] px-3 py-1.5 font-semibold text-[var(--s-on-brand)] [border-radius:var(--s-rb)]">{props.confirmar}</span>
        </div>
      </div>
    </div>
  ),
})
