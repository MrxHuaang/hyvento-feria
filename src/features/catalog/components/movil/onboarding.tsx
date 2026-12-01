import { HandWaving } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, btn, muted } from '../../kit'

const name = (s: string) => [...s].slice(0, 30).join('') || 'tu negocio'

export default define({
  id: 'movil.onboarding',
  platforms: ['movil'],
  category: 'estructura',
  name: 'Bienvenida',
  hint: 'Ilustración, mensaje y botón de inicio',
  icon: HandWaving,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 60 },
    { key: 'texto', label: 'Mensaje', kind: 'parrafo', max: 160 },
    { key: 'boton', label: 'Texto del botón', kind: 'texto', max: 24 },
    { key: 'pasos', label: 'Pasos del indicador', kind: 'opcion', options: [['2', '2'], ['3', '3'], ['4', '4']] },
  ],
  defaults: ({ projectName }) => ({
    titulo: `Te damos la bienvenida a ${name(projectName)}`,
    texto: 'Pide, reserva y sigue todo desde tu teléfono, en pocos toques y sin complicaciones.',
    boton: 'Empezar',
    pasos: '3',
  }),
  price: 150000,
  days: 1,
  Render: ({ props }) => {
    const n = Math.min(4, Math.max(2, Number(props.pasos) || 3))
    return (
      <div className="flex flex-col items-center gap-5 px-4 py-8 text-center text-[var(--s-ink)] @md:px-10 @md:py-12">
        <div className="w-full max-w-72 overflow-hidden [border-radius:var(--s-r)]">
          <Hatch className="aspect-[4/3]" />
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: n }, (_, i) => (
            <span key={i} className={`h-1.5 rounded-full ${i === 0 ? 'w-6 bg-[var(--s-brand)]' : 'w-1.5 bg-[var(--s-soft)]'}`} />
          ))}
        </div>
        <div className="min-w-0 max-w-sm">
          <p className="site-head text-[length:1.5em] leading-tight">{props.titulo}</p>
          <p className={`mt-2 text-[0.9em] leading-relaxed ${muted}`}>{props.texto}</p>
        </div>
        <div className="flex w-full max-w-sm flex-col gap-1">
          <span className={`${btn} flex min-h-11 items-center justify-center text-center text-[0.9em]`}>{props.boton}</span>
          <span className="flex min-h-11 items-center justify-center text-[0.8em] font-semibold text-[var(--s-accent)]">Ya tengo una cuenta</span>
        </div>
      </div>
    )
  },
})
