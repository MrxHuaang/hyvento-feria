import { Kanban } from '@phosphor-icons/react'
import { define } from '../../define'

const split = (s: string, n: number) => s.split(',').map((x) => x.trim()).filter(Boolean).slice(0, n)
const tarjetas = [
  [['Diseñar la portada', 'Ana'], ['Definir el catálogo', 'Luis'], ['Revisar los textos', 'Marta']],
  [['Montar el carrito', 'Pablo'], ['Conectar los pagos', 'Ana']],
  [['Configurar el dominio', 'Luis'], ['Publicar la primera versión', 'Marta'], ['Medir las visitas', 'Pablo']],
]

export default define({
  id: 'escritorio.kanban',
  platforms: ['escritorio'],
  category: 'datos',
  name: 'Tablero kanban',
  hint: 'Columnas con tarjetas de trabajo',
  icon: Kanban,
  fields: [{ key: 'columnas', label: 'Columnas (separadas por comas)', kind: 'texto', max: 80 }],
  defaults: () => ({ columnas: 'Por hacer, En curso, Hecho' }),
  price: 420000,
  days: 5,
  Render: ({ props }) => {
    const cols = split(props.columnas, 3)
    return (
      <div className="grid gap-3 px-3 py-3 text-[12px] text-[var(--s-ink)] @md:grid-cols-3 @md:text-[13px]">
        {cols.map((c, ci) => (
          <div key={ci} className="bg-[var(--s-soft)] p-2 [border-radius:var(--s-r)]">
            <p className="flex items-center justify-between px-1 pb-2 font-semibold">
              <span className="truncate">{c}</span>
              <span className="opacity-60">{tarjetas[ci].length}</span>
            </p>
            <div className="space-y-2">
              {tarjetas[ci].map(([t, p]) => (
                <div key={t} className="bg-[var(--s-bg)] p-2.5 shadow-sm [border-radius:var(--s-r)]">
                  <p className="leading-snug">{t}</p>
                  <p className="mt-2 flex items-center gap-1.5 opacity-70">
                    <span className="inline-block size-4 bg-[var(--s-brand)] [border-radius:999px]" />
                    {p}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  },
})
