import { Eye, SignIn } from '@phosphor-icons/react'
import { define } from '../../define'
import { btnBlock, muted } from '../../kit'

const name = (s: string) => [...s].slice(0, 30).join('') || 'tu cuenta'

/** Maqueta de un campo: caja dibujada con span, sin input. */
function Campo({ label, value, dots, focus }: { label: string; value: string; dots?: boolean; focus?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-[0.75em] font-semibold">{label}</p>
      <div
        className={`flex min-h-11 items-center gap-2 border px-4 text-[0.9em] [border-radius:var(--s-rb)] ${
          focus
            ? 'border-[var(--s-brand)] [box-shadow:0_0_0_3px_color-mix(in_srgb,var(--s-brand)_12%,transparent)]'
            : 'border-[var(--s-soft)]'
        }`}
      >
        <span className={`min-w-0 flex-1 truncate ${focus ? '' : muted}`}>{dots ? '••••••••' : value}</span>
        {focus && <span className="h-5 w-px shrink-0 bg-[var(--s-brand)]" />}
        {dots && <Eye aria-hidden="true" size={20} className="shrink-0 opacity-60" />}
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
    <div className="mx-auto flex max-w-md flex-col gap-4 px-4 py-6 text-[var(--s-ink)] @md:py-12">
      <div className="flex flex-col gap-2">
        <p className="site-head text-[length:1.5em] leading-tight">{props.titulo}</p>
        <p className={`text-[0.9em] ${muted}`}>{props.subtitulo}</p>
      </div>
      <Campo label="Correo electrónico" value="nombre@correo.com" focus />
      <Campo label="Contraseña" value="" dots />
      <span className="flex min-h-11 items-center self-end text-[0.8em] font-semibold text-[var(--s-accent)]">¿Olvidaste tu contraseña?</span>
      <span className={btnBlock}>{props.boton}</span>
      <div className="flex items-center gap-3 text-[0.75em] opacity-60">
        <span className="h-px flex-1 bg-[var(--s-soft)]" />
        <span>o continúa con</span>
        <span className="h-px flex-1 bg-[var(--s-soft)]" />
      </div>
      <div className="flex min-h-11 items-center justify-center border border-[var(--s-soft)] text-[0.9em] font-semibold [border-radius:var(--s-rb)]">
        Continuar con Google
      </div>
      <p className={`flex min-h-11 items-center justify-center text-center text-[0.8em] ${muted}`}>
        ¿No tienes cuenta?&nbsp;<span className="font-semibold text-[var(--s-accent)]">Regístrate</span>
      </p>
    </div>
  ),
})
