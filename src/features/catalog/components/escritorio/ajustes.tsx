import { GearSix } from '@phosphor-icons/react'
import { define } from '../../define'

const secciones: Record<string, { t: string; filas: [string, string, boolean][] }> = {
  general: { t: 'General', filas: [['Iniciar con el sistema', 'Abre la aplicación al encender el equipo.', true], ['Buscar actualizaciones', 'Instala las mejoras de forma automática.', true], ['Modo compacto', 'Reduce el espacio entre elementos.', false]] },
  notificaciones: { t: 'Notificaciones', filas: [['Avisos por correo', 'Un resumen diario de la actividad.', true], ['Avisos en pantalla', 'Mensajes emergentes en tiempo real.', false], ['Sonidos', 'Reproduce un sonido con cada aviso.', false]] },
  privacidad: { t: 'Privacidad', filas: [['Compartir datos de uso', 'Ayuda a mejorar el producto.', false], ['Pedir clave al abrir', 'Protege el acceso a tus datos.', true], ['Cerrar sesión por inactividad', 'Tras 15 minutos sin uso.', true]] },
}
const opciones = Object.entries(secciones).map(([k, v]) => [k, v.t] as const)

export default define({
  id: 'escritorio.ajustes',
  platforms: ['escritorio'],
  category: 'formularios',
  name: 'Ajustes',
  hint: 'Secciones de preferencias con interruptores',
  icon: GearSix,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 40 },
    { key: 'activa', label: 'Sección activa', kind: 'opcion', options: opciones },
  ],
  defaults: () => ({ titulo: 'Preferencias', activa: 'general' }),
  price: 400000,
  days: 4,
  Render: ({ props }) => {
    const act = secciones[props.activa] ?? secciones.general
    return (
      <div className="px-4 py-4 text-[12px] text-[var(--s-ink)] @md:text-[13px]">
        <p className="site-head text-[1.4em] leading-tight">{props.titulo}</p>
        <div className="mt-3 grid gap-3 @md:grid-cols-[9rem_minmax(0,1fr)]">
          <div className="flex gap-1 @md:flex-col">
            {Object.values(secciones).map((s) => (
              <span
                key={s.t}
                className={`truncate px-3 py-1.5 [border-radius:var(--s-r)] ${s === act ? 'bg-[var(--s-brand)] text-[var(--s-on-brand)]' : 'bg-[var(--s-soft)]'}`}
              >
                {s.t}
              </span>
            ))}
          </div>
          <div className="border border-[var(--s-soft)] [border-radius:var(--s-r)]">
            {act.filas.map(([n, d, on], i) => (
              <div key={n} className={`flex items-center gap-3 px-4 py-3 ${i ? 'border-t border-[var(--s-soft)]' : ''}`}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{n}</p>
                  <p className="opacity-60">{d}</p>
                </div>
                <span className={`flex h-5 w-9 shrink-0 items-center p-0.5 [border-radius:999px] ${on ? 'justify-end bg-[var(--s-brand)]' : 'bg-[var(--s-soft)]'}`}>
                  <span className="block size-4 bg-[var(--s-bg)] [border-radius:999px]" />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  },
})
