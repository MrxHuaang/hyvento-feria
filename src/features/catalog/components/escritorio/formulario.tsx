import { Textbox } from '@phosphor-icons/react'
import { define } from '../../define'

const fields = [
  ['Nombre', 'Distribuidora Andina S.A.S.'],
  ['Correo', 'compras@andina.example'],
  ['Ciudad', 'Bogotá'],
  ['Teléfono', '601 555 0142'],
]

export default define({
  id: 'escritorio.formulario',
  platforms: ['escritorio'],
  category: 'formularios',
  name: 'Formulario',
  hint: 'Campos a dos columnas con guardar y cancelar',
  icon: Textbox,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 50 },
    { key: 'guardar', label: 'Texto de guardar', kind: 'texto', max: 20 },
    { key: 'nota', label: 'Nota al pie', kind: 'texto', max: 80 },
  ],
  defaults: () => ({ titulo: 'Datos del cliente', guardar: 'Guardar', nota: 'Los campos se guardan al continuar.' }),
  price: 300000,
  days: 3,
  Render: ({ props }) => (
    <div className="px-4 py-4 text-[12px] text-[var(--s-ink)] @md:text-[13px]">
      <p className="site-head mb-3 text-[1.25em] leading-tight">{props.titulo}</p>
      <div className="grid gap-3 @md:grid-cols-2">
        {fields.map(([l, v]) => (
          <div key={l} className="min-w-0">
            <p className="mb-1 font-semibold opacity-75">{l}</p>
            <div className="truncate border border-[var(--s-soft)] px-2.5 py-1.5 [border-radius:var(--s-rb)]">{v}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <span className="min-w-0 flex-1 basis-40 truncate opacity-55">{props.nota}</span>
        <span className="shrink-0 border border-[var(--s-soft)] px-3 py-1.5 [border-radius:var(--s-rb)]">Cancelar</span>
        <span className="shrink-0 bg-[var(--s-brand)] px-3 py-1.5 font-semibold text-[var(--s-on-brand)] [border-radius:var(--s-rb)]">{props.guardar}</span>
      </div>
    </div>
  ),
})
