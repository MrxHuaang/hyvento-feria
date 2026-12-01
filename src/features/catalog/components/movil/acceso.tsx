import { SignIn } from '@phosphor-icons/react'
import { define } from '../../define'
import { btn, muted } from '../../kit'

const name = (s: string) => [...s].slice(0, 30).join('') || 'tu cuenta'

/** Maqueta de un campo: caja dibujada con span, sin input. */
function Campo({ label, value, dots }: { label: string; value: string; dots?: boolean }) {
  return (
    <div>
      <p className="mb-1 text-[0.75em] font-semibold">{label}</p>
      <div className="flex min-h-11 items-center border border-[var(--s-soft)] px-3 text-[0.9em] [border-radius:var(--s-rb)]">
        <span className={`min-w-0 truncate ${muted}`}>{dots ? '••••••••' : value}</span>
      </div>
    </div>
  )
}

export default define({
  id: 'movil.acceso',
  platforms: ['movil'],
  category: 'formularios',
  name: 'Inicio de sesión',
  hint: 'Correo, contraseña y botón de ingreso',
  icon: SignIn,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 50 },
    { key: 'subtitulo', label: 'Subtítulo', kind: 'texto', max: 90 },
    { key: 'boton', label: 'Texto del botón', kind: 'texto', max: 24 },
  ],
  defaults: ({ projectName }) => ({
    titulo: `Ingresa a ${name(projectName)}`,
    subtitulo: 'Usa tu correo y tu contraseña para continuar.',
    boton: 'Iniciar sesión',
  }),
  price: 200000,
  days: 2,
  Render: ({ props }) => (
    <div className="mx-auto flex max-w-md flex-col gap-4 px-4 py-6 text-[var(--s-ink)] @md:py-10">
      <div>
        <p className="site-head text-[length:1.5em] leading-tight">{props.titulo}</p>
        <p className={`mt-1 text-[0.85em] ${muted}`}>{props.subtitulo}</p>
      </div>
      <Campo label="Correo electrónico" value="nombre@correo.com" />
      <Campo label="Contraseña" value="" dots />
      <span className="self-end text-[0.75em] font-semibold text-[var(--s-accent)]">¿Olvidaste tu contraseña?</span>
      <span className={`${btn} flex min-h-11 items-center justify-center text-center text-[0.9em]`}>{props.boton}</span>
      <div className="flex items-center gap-3 text-[0.7em] opacity-60">
        <span className="h-px flex-1 bg-[var(--s-soft)]" />
        <span>o continúa con</span>
        <span className="h-px flex-1 bg-[var(--s-soft)]" />
      </div>
      <div className="flex min-h-11 items-center justify-center border border-[var(--s-soft)] text-[0.85em] font-semibold [border-radius:var(--s-rb)]">
        Continuar con Google
      </div>
      <p className={`text-center text-[0.75em] ${muted}`}>
        ¿No tienes cuenta? <span className="font-semibold text-[var(--s-accent)]">Regístrate</span>
      </p>
    </div>
  ),
})
