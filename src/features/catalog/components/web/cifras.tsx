import { ChartBar } from '@phosphor-icons/react'
import { define } from '../../define'

export default define({
  id: 'web.cifras',
  platforms: ['web'],
  category: 'contenido',
  name: 'Cifras',
  hint: 'Tres números que dan confianza',
  icon: ChartBar,
  fields: [
    { key: 'n1', label: 'Cifra 1', kind: 'texto', max: 12 },
    { key: 'l1', label: 'Qué mide la cifra 1', kind: 'texto', max: 40 },
    { key: 'n2', label: 'Cifra 2', kind: 'texto', max: 12 },
    { key: 'l2', label: 'Qué mide la cifra 2', kind: 'texto', max: 40 },
    { key: 'n3', label: 'Cifra 3', kind: 'texto', max: 12 },
    { key: 'l3', label: 'Qué mide la cifra 3', kind: 'texto', max: 40 },
  ],
  defaults: () => ({
    n1: '12',
    l1: 'años de experiencia',
    n2: '4,8',
    l2: 'de 5 en reseñas',
    n3: '3 mil',
    l3: 'clientes atendidos',
  }),
  price: 150000,
  days: 1,
  Render: ({ props }) => (
    <div className="grid gap-6 px-5 py-10 text-[var(--s-ink)] @md:grid-cols-3 @md:gap-0 @2xl:px-10 @2xl:py-14">
      {[
        [props.n1, props.l1],
        [props.n2, props.l2],
        [props.n3, props.l3],
      ].map(([n, l], i) => (
        <div key={i} className={`min-w-0 @md:px-6 ${i ? '@md:border-l @md:border-[var(--s-soft)]' : '@md:pl-0'}`}>
          <b className="site-head block break-words text-[length:3em] leading-[0.95] text-[var(--s-accent)] @md:text-[length:2.6em]">{n}</b>
          <span className="mt-2 block break-words text-[0.85em] opacity-75">{l}</span>
        </div>
      ))}
    </div>
  ),
})
