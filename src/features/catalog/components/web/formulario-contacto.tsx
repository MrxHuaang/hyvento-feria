import { EnvelopeSimple } from '@phosphor-icons/react'
import { define } from '../../define'
import { btn, muted, pad } from '../../kit'

const box = 'border border-[var(--s-ink)]/25 px-3 py-2 text-[0.85em] opacity-70 [border-radius:var(--s-rb)]'

export default define({
  id: 'web.formulario-contacto',
  platforms: ['web'],
  category: 'formularios',
  name: 'Formulario de contacto',
  hint: 'Nombre, correo y mensaje junto a los datos de contacto',
  icon: EnvelopeSimple,
  fields: [
    { key: 'encabezado', label: 'Encabezado', kind: 'texto', max: 60 },
    { key: 'subtitulo', label: 'Subtítulo', kind: 'parrafo', max: 200 },
    { key: 'correo', label: 'Correo de contacto', kind: 'texto', max: 50 },
    { key: 'boton', label: 'Texto del botón', kind: 'texto', max: 20 },
  ],
  defaults: ({ projectName }) => ({
    encabezado: 'Hablemos',
    subtitulo: `Cuéntanos qué necesitas y el equipo de ${[...projectName].slice(0, 40).join('') || 'tu negocio'} te responde en menos de un día hábil.`,
    correo: 'hola@ejemplo.co',
    boton: 'Enviar mensaje',
  }),
  price: 300000,
  days: 3,
  Render: ({ props }) => (
    <div className={`flex flex-col gap-5 text-[var(--s-ink)] ${pad} @2xl:flex-row @2xl:gap-10 @2xl:px-10 @2xl:py-12`}>
      <div className="min-w-0 @2xl:flex-1">
        <p className="site-head text-[length:1.6em] leading-tight">{props.encabezado}</p>
        <p className={`mt-2 text-[0.9em] leading-relaxed ${muted}`}>{props.subtitulo}</p>
        <p className="mt-4 break-words text-[0.85em] font-semibold text-[var(--s-accent)]">{props.correo}</p>
        <p className={`mt-1 text-[0.8em] ${muted}`}>Lunes a viernes, 8:00 a. m. a 6:00 p. m.</p>
      </div>
      <div className="min-w-0 space-y-3 @2xl:flex-1">
        <div>
          <p className="mb-1 text-[0.75em] font-semibold">Nombre</p>
          <div className={box}>Tu nombre completo</div>
        </div>
        <div>
          <p className="mb-1 text-[0.75em] font-semibold">Correo</p>
          <div className={box}>nombre@correo.com</div>
        </div>
        <div>
          <p className="mb-1 text-[0.75em] font-semibold">Mensaje</p>
          <div className={`${box} h-24`}>¿En qué podemos ayudarte?</div>
        </div>
        <span className={`${btn} px-5 py-2.5`}>{props.boton}</span>
      </div>
    </div>
  ),
})
