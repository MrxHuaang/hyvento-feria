import { ChatCircleDots, PaperPlaneRight, Sparkle, X } from '@phosphor-icons/react'
import { define } from '../../define'
import { muted } from '../../kit'

// Floating assistant button: a mock-up, it answers nothing. Lives in the `flotante` zone (bottom right,
// over the content and above the bottom bar), a size container: the bubble and the chat take at most the
// height left above the button (100cqh minus the button and the gap) and give up their middle first; in a
// row too low for them (compact version) only the button shows.
const fab = 'relative flex size-14 shrink-0 items-center justify-center rounded-full bg-[var(--s-brand)] text-[var(--s-on-brand)] shadow-[0_8px_24px_color-mix(in_srgb,var(--s-ink)_28%,transparent)]'
const above = 'max-h-[calc(100cqh-4.25rem)] overflow-hidden' // 3.5rem button + 0.75rem gap
const card = 'border border-[var(--s-soft)] bg-[var(--s-bg)] text-[var(--s-ink)] shadow-[0_12px_32px_color-mix(in_srgb,var(--s-ink)_18%,transparent)] [border-radius:var(--s-r)]'

function Avatar() {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--s-brand)_16%,transparent)] text-[var(--s-accent)]">
      <Sparkle aria-hidden="true" size={16} weight="fill" />
    </span>
  )
}

export default define({
  id: 'comun.agente',
  platforms: ['movil', 'web', 'escritorio'],
  category: 'comunicacion',
  zone: 'flotante',
  name: 'Botón de asistente',
  hint: 'Burbuja flotante de ayuda: botón, saludo o chat abierto',
  icon: ChatCircleDots,
  fields: [
    { key: 'variante', label: 'Estado', kind: 'opcion', options: [['boton', 'Solo el botón'], ['saludo', 'Con globo de saludo'], ['panel', 'Chat abierto']] },
    { key: 'nombre', label: 'Nombre del asistente', kind: 'texto', max: 28 },
    { key: 'saludo', label: 'Saludo', kind: 'texto', max: 90 },
  ],
  defaults: ({ projectName }) => ({
    variante: 'saludo',
    nombre: `Ayuda ${[...projectName].slice(0, 22).join('')}`.trim(),
    saludo: '¡Hola! ¿Te ayudo a encontrar algo?',
  }),
  price: 180000,
  days: 2,
  Render: ({ props }) => {
    const open = props.variante === 'panel'
    return (
      <div className="flex flex-col items-end gap-3">
        {props.variante === 'saludo' && (
          <div className={`${card} ${above} flex max-w-[min(16rem,100cqw)] items-start gap-2 p-3 [@container_(max-height:9rem)]:hidden`}>
            <Avatar />
            <div className="min-w-0">
              <p className="truncate text-[0.75em] font-semibold">{props.nombre}</p>
              <p className="mt-0.5 text-[0.85em] leading-snug">{props.saludo}</p>
            </div>
          </div>
        )}
        {open && (
          <div className={`${card} ${above} flex w-[min(18rem,100cqw)] flex-col [@container_(max-height:12rem)]:hidden`}>
            <div className="flex min-h-14 shrink-0 items-center gap-2 bg-[var(--s-brand)] px-3 text-[var(--s-on-brand)]">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--s-on-brand)_18%,transparent)]">
                <Sparkle aria-hidden="true" size={16} weight="fill" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.85em] font-semibold">{props.nombre}</p>
                <p className="text-[0.7em] opacity-80">Responde en minutos</p>
              </div>
            </div>
            <div className="flex min-h-0 flex-col gap-2 overflow-hidden p-3">
              <div className="flex items-end gap-2">
                <Avatar />
                <p className="max-w-[80%] bg-[var(--s-soft)] px-3 py-2 text-[0.85em] leading-snug [border-radius:var(--s-r)]">{props.saludo}</p>
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                {['Estado de mi pedido', 'Horarios'].map((q) => (
                  <span key={q} className="flex min-h-8 items-center border border-[var(--s-brand)] px-3 text-[0.75em] font-semibold text-[var(--s-accent)] [border-radius:var(--s-rb)]">{q}</span>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 border-t border-[var(--s-soft)] p-2">
              <span className={`flex min-h-11 flex-1 items-center px-3 text-[0.8em] ${muted}`}>Escribe tu pregunta</span>
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--s-brand)] text-[var(--s-on-brand)]">
                <PaperPlaneRight aria-hidden="true" size={18} weight="fill" />
              </span>
            </div>
          </div>
        )}
        <span className={fab}>
          {open ? <X aria-hidden="true" size={24} weight="bold" /> : <ChatCircleDots aria-hidden="true" size={28} weight="fill" />}
          {!open && <span className="absolute top-0.5 right-0.5 size-3 rounded-full border-2 border-[var(--s-brand)] bg-[var(--s-second)]" />}
        </span>
      </div>
    )
  },
})
