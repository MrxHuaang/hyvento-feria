import { Check, Tag } from '@phosphor-icons/react'
import { define } from '../../define'
import { btn, muted, pad } from '../../kit'

const plans = [
  ['Básico', '$ 29.000', ['1 usuario', 'Soporte por correo', '5 GB de espacio']],
  ['Pro', '$ 79.000', ['5 usuarios', 'Soporte prioritario', '50 GB de espacio']],
  ['Empresa', '$ 189.000', ['Usuarios ilimitados', 'Gerente de cuenta', '1 TB de espacio']],
] as const

export default define({
  id: 'web.precios',
  platforms: ['web'],
  category: 'comercio',
  name: 'Planes y precios',
  hint: 'Tres planes con precio, ventajas y un plan destacado',
  icon: Tag,
  fields: [
    { key: 'encabezado', label: 'Encabezado', kind: 'texto', max: 60 },
    { key: 'subtitulo', label: 'Subtítulo', kind: 'parrafo', max: 160 },
    { key: 'boton', label: 'Texto del botón', kind: 'texto', max: 20 },
    { key: 'destacado', label: 'Plan destacado', kind: 'opcion', options: [['0', 'Básico'], ['1', 'Pro'], ['2', 'Empresa']] },
  ],
  defaults: ({ projectName }) => ({
    encabezado: `Elige el plan de ${[...projectName].slice(0, 30).join('') || 'tu negocio'}`,
    subtitulo: 'Sin contratos de permanencia. Cambia de plan cuando quieras.',
    boton: 'Elegir plan',
    destacado: '1',
  }),
  price: 300000,
  days: 3,
  Render: ({ props }) => (
    <div className={`text-[var(--s-ink)] ${pad} @2xl:px-10 @2xl:py-12`}>
      <div className="mx-auto max-w-xl text-center">
        <p className="site-head text-[length:1.5em] leading-tight">{props.encabezado}</p>
        <p className={`mt-2 text-[0.9em] ${muted}`}>{props.subtitulo}</p>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 @2xl:grid-cols-3">
        {plans.map(([n, p, f], i) => {
          const on = String(i) === props.destacado
          return (
            <div
              key={n}
              className={`min-w-0 p-5 [border-radius:var(--s-r)] ${
                on ? 'bg-[var(--s-brand)] text-[var(--s-on-brand)]' : 'border border-[var(--s-soft)]'
              }`}
            >
              <p className="text-[0.85em] font-semibold uppercase tracking-widest">{n}</p>
              <p className="site-head mt-2 text-[length:1.8em] leading-none">
                {p}
                <span className="text-[0.4em] font-normal opacity-70"> /mes</span>
              </p>
              <div className="mt-4 space-y-2 text-[0.85em]">
                {f.map((x) => (
                  <div key={x} className="flex items-center gap-2">
                    <Check aria-hidden="true" size={14} weight="bold" className="shrink-0" />
                    <span className="min-w-0">{x}</span>
                  </div>
                ))}
              </div>
              <span
                className={`mt-5 block truncate px-4 py-2 text-center text-[0.8em] font-semibold [border-radius:var(--s-rb)] ${
                  on ? 'bg-[var(--s-bg)] text-[var(--s-ink)]' : btn
                }`}
              >
                {props.boton}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  ),
})
