import { Clock, MapPin, NavigationArrow } from '@phosphor-icons/react'
import { define } from '../../define'
import { btnBlock, eyebrow, muted } from '../../kit'

export default define({
  id: 'movil.mapa',
  platforms: ['movil'],
  category: 'contenido',
  name: 'Mapa',
  hint: 'Mapa con el punto de la sede, botón de ubicación y tarjeta con dirección y horario',
  icon: MapPin,
  fields: [
    { key: 'lugar', label: 'Nombre del lugar', kind: 'texto', max: 50 },
    { key: 'direccion', label: 'Dirección', kind: 'texto', max: 80 },
    { key: 'horario', label: 'Horario', kind: 'texto', max: 50 },
  ],
  defaults: ({ projectName }) => ({ lugar: `Sede ${projectName}`, direccion: 'Calle 85 n.º 12-30, Bogotá', horario: 'Abierto hoy hasta las 7:00 p. m.' }),
  price: 260000,
  days: 3,
  Render: ({ props }) => (
    <div className="@container relative aspect-[3/4] w-full overflow-hidden bg-[var(--s-soft)] text-[var(--s-ink)] @md:aspect-[16/9]">
      {/* Mapa dibujado en SVG, sin teselas remotas. */}
      <svg aria-hidden="true" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" viewBox="0 0 120 160">
        <rect width="120" height="160" fill="var(--s-soft)" />
        <path d="M-5 120 C30 100 50 130 125 90 L125 105 C55 145 30 115 -5 135 Z" fill="var(--s-second)" opacity="0.35" />
        <rect x="68" y="14" width="40" height="28" rx="3" fill="var(--s-brand)" opacity="0.18" />
        <path d="M0 40 H120 M0 80 H120 M30 0 V160 M80 0 V160 M0 150 L120 20" fill="none" stroke="var(--s-bg)" strokeWidth="5" />
        <path d="M0 40 H120 M0 80 H120 M30 0 V160 M80 0 V160 M0 150 L120 20" fill="none" stroke="var(--s-ink)" strokeWidth="0.5" opacity="0.3" />
      </svg>
      <span className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-full text-[var(--s-brand)] drop-shadow-[0_2px_3px_color-mix(in_srgb,var(--s-ink)_30%,transparent)]">
        <MapPin aria-hidden="true" size={44} weight="fill" />
      </span>
      <span className="absolute right-4 top-4 flex size-11 items-center justify-center rounded-full bg-[var(--s-bg)] text-[var(--s-brand)] shadow-[0_2px_8px_color-mix(in_srgb,var(--s-ink)_18%,transparent)]">
        <NavigationArrow aria-hidden="true" size={20} weight="fill" />
      </span>
      <div className="absolute inset-x-4 bottom-4 flex flex-col gap-3 bg-[var(--s-bg)] p-4 shadow-[0_4px_16px_color-mix(in_srgb,var(--s-ink)_18%,transparent)] [border-radius:var(--s-r)] @md:right-auto @md:w-80">
        <div className="min-w-0">
          <p className={eyebrow}>Nuestra sede</p>
          <p className="site-head text-[length:1.25em] leading-tight">{props.lugar}</p>
          <p className={`text-[0.8em] ${muted}`}>{props.direccion}</p>
          <p className="mt-2 flex items-center gap-2 text-[0.75em] font-semibold text-[var(--s-brand)]">
            <Clock aria-hidden="true" size={16} className="shrink-0" />
            <span className="min-w-0">{props.horario}</span>
          </p>
        </div>
        <span className={btnBlock}>Cómo llegar</span>
      </div>
    </div>
  ),
})
