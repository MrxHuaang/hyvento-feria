import { CaretLeft, Checks, ChatCircle, PaperPlaneRight } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, iconTap, muted } from '../../kit'

const bubble = 'max-w-[80%] px-4 py-2 text-[0.9em] [border-radius:var(--s-r)] @md:max-w-[60%]'

export default define({
  id: 'movil.chat',
  platforms: ['movil'],
  category: 'comunicacion',
  name: 'Chat',
  hint: 'Conversación con burbujas y campo de mensaje',
  icon: ChatCircle,
  fields: [
    { key: 'contacto', label: 'Nombre del contacto', kind: 'texto', max: 40 },
    { key: 'mensaje', label: 'Primer mensaje', kind: 'parrafo', max: 160 },
    { key: 'respuesta', label: 'Respuesta', kind: 'parrafo', max: 160 },
  ],
  defaults: ({ projectName }) => ({
    contacto: `Soporte ${projectName}`,
    mensaje: 'Hola, ¿en qué te puedo ayudar hoy?',
    respuesta: 'Quisiera saber el estado de mi pedido.',
  }),
  price: 340000,
  days: 4,
  Render: ({ props }) => (
    <div className="@container flex min-h-96 flex-col bg-[var(--s-bg)] text-[var(--s-ink)]">
      <div className="flex min-h-14 items-center gap-2 border-b border-[var(--s-soft)] pr-4">
        <span className={iconTap}><CaretLeft aria-hidden="true" size={20} /></span>
        <div className="relative size-10 shrink-0">
          <div className="size-10 overflow-hidden rounded-full"><Hatch className="h-full" /></div>
          <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-[var(--s-bg)] bg-[var(--s-brand)]" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[0.9em] font-semibold">{props.contacto}</p>
          <p className="text-[0.75em] text-[var(--s-brand)]">En línea</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 px-4 py-4 @md:px-8">
        <p className={`text-center text-[0.75em] ${muted}`}>Hoy</p>
        <div className={`${bubble} self-start bg-[var(--s-soft)]`}>
          {props.mensaje}
          <span className={`mt-1 block text-[0.75em] ${muted}`}>10:02</span>
        </div>
        <div className={`${bubble} self-end bg-[var(--s-brand)] text-[var(--s-on-brand)]`}>
          {props.respuesta}
          <span className="mt-1 flex items-center justify-end gap-1 text-[0.75em] opacity-70">
            10:03 <Checks aria-hidden="true" size={14} />
          </span>
        </div>
        <div className={`${bubble} self-start bg-[var(--s-soft)]`}>
          Claro, ya lo reviso.
          <span className={`mt-1 block text-[0.75em] ${muted}`}>10:04</span>
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-[var(--s-soft)] px-4 py-3">
        <div className={`flex min-h-11 flex-1 items-center border border-[var(--s-soft)] px-4 text-[0.9em] [border-radius:var(--s-rb)] ${muted}`}>Escribe un mensaje</div>
        <span className={`${iconTap} bg-[var(--s-brand)] text-[var(--s-on-brand)]`}>
          <PaperPlaneRight aria-hidden="true" size={20} weight="fill" />
        </span>
      </div>
    </div>
  ),
})
