// Quote summary dialog (plan.md §6, §9.5). Controlled: it knows nothing about the repository or autosave.
import { useEffect, useMemo, useRef } from 'react'
import { WhatsappLogo, X } from '@phosphor-icons/react'
import { HexMark } from '../../components/Art'
import { pts } from '../../lib/config'
import { Money } from '../../shared/ui/Money'
import { quoteProject } from '../catalog/quote'
import type { Platform, ProjectDoc } from '../projects/domain/project'
import { buildMessage, buildWhatsAppUrl } from './whatsapp'

export type SaveStatus = 'guardado' | 'guardando' | 'pendiente' | 'error' | 'conflicto'

export interface SummaryProps {
  open: boolean
  onClose(): void
  project: { id: string; doc: ProjectDoc }
  status: SaveStatus
  /** Called once each time the dialog opens (the editor flushes the autosave here). */
  onOpen?(): void
  onRetry(): void
  /** Called when the WhatsApp link is clicked; navigation is never blocked. */
  onWhatsapp(): void
}

const PLATFORM_LABEL: Record<Platform, string> = { web: 'Web', escritorio: 'Escritorio', movil: 'Móvil' }
const ACTION = 'flex w-full items-center justify-center gap-2 px-4 py-3.5 text-[12px] font-semibold tracking-[0.14em] uppercase'
const MASK = 'conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 14px 100%'

export function Summary({ open, onClose, project, status, onOpen, onRetry, onWhatsapp }: SummaryProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const opener = useRef<Element | null>(null)
  const onOpenRef = useRef(onOpen)
  useEffect(() => {
    onOpenRef.current = onOpen
  })

  useEffect(() => {
    const dlg = ref.current
    if (!dlg) return
    if (open && !dlg.open) {
      opener.current = document.activeElement
      dlg.showModal()
      onOpenRef.current?.()
    } else if (!open && dlg.open) {
      dlg.close()
      if (opener.current instanceof HTMLElement) opener.current.focus()
      opener.current = null
    }
  }, [open])

  const { doc, id } = project
  const quote = useMemo(() => quoteProject(doc), [doc])
  const href = useMemo(() => (open && status === 'guardado' ? buildWhatsAppUrl(buildMessage({ id, doc }, quote)) : ''), [open, status, id, doc, quote])
  const busy = status === 'guardando' || status === 'pendiente'

  return (
    <dialog
      ref={ref}
      aria-label="Cotización"
      data-lenis-prevent
      // Escape: let the parent close it so `open` stays the single source of truth.
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-[400px] overflow-x-hidden overflow-y-auto bg-transparent p-0 text-coal backdrop:bg-coal/85 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div className="relative">
          <div className="relative z-[1] h-3 rounded-full bg-coal-3 shadow-[inset_0_2px_4px_rgb(0_0_0/0.7)]" />
          <div className="ticket mx-3 -mt-1.5 bg-bone px-5 pt-8 pb-10 text-coal sm:px-6" style={{ mask: MASK, WebkitMask: MASK }}>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-semibold">
                <HexMark className="h-5 w-5" /> Hyvento
              </span>
              <button type="button" aria-label="Cerrar" onClick={onClose} className="grid h-8 w-8 place-items-center border border-coal/30 hover:bg-coal hover:text-bone">
                <X size={14} weight="bold" />
              </button>
            </div>
            <p className="deco mt-5 text-[1.9rem] break-words">{doc.name}</p>
            <p className="text-[13px] opacity-60">Plataforma: {PLATFORM_LABEL[doc.platform]}</p>

            <ul className="mt-5 flex flex-col gap-2 border-t border-dashed border-coal/35 pt-4 text-[14px]">
              <li className="flex justify-between gap-4">
                <span>Base {PLATFORM_LABEL[doc.platform]}</span>
                <span className="tabular-nums">{pts(quote.base)}</span>
              </li>
            </ul>
            {doc.screens.map((s) => {
              const lines = quote.lines.filter((l) => s.blocks.some((b) => b.id === l.blockId))
              if (!lines.length) return null
              return (
                <section key={s.id} className="mt-4">
                  <h3 className="label break-words opacity-60">{s.name}</h3>
                  <ul className="mt-1 flex flex-col gap-1.5 text-[14px]">
                    {lines.map((l) => (
                      <li key={l.blockId} className="flex justify-between gap-4">
                        <span className="min-w-0 break-words">{l.name}</span>
                        <span className="tabular-nums">{pts(l.price)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}

            {quote.hasCustom && (
              <section className="mt-4 border-t border-dashed border-coal/35 pt-4">
                <h3 className="font-semibold">A cotizar</h3>
                <ul className="mt-1 flex flex-col gap-2 text-[14px]">
                  {quote.custom.map((c) => (
                    <li key={c.blockId}>
                      <p className="break-words">
                        {c.titulo.trim() || 'Sin título'} <span className="text-[12px] opacity-60">({c.screen})</span>
                      </p>
                      {c.descripcion.trim() && <p className="text-[13px] break-words opacity-65">{c.descripcion}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-dashed border-coal/35 pt-4">
              <span className="font-semibold">{quote.hasCustom ? 'Desde' : 'Total'}</span>
              <Money value={quote.total} className="deco text-[2.2rem] leading-none" />
            </div>
            <p className="mt-1 text-[13px] opacity-60">Plazo estimado: {quote.days} días hábiles</p>
            <p className="mt-3 text-[12px] leading-relaxed opacity-65">Valores simbólicos en eurodólares: la cotización real la hace Hyvento.</p>

            {status === 'error' && (
              <div role="alert" className="mt-4 border border-coal/40 p-3 text-[13px]">
                <p>No pudimos guardar tu proyecto.</p>
                <button type="button" onClick={onRetry} className="mt-2 font-semibold underline">
                  Reintentar
                </button>
              </div>
            )}
            {status === 'conflicto' && (
              <p role="alert" className="mt-4 border border-coal/40 p-3 text-[13px]">
                Tu proyecto cambió en otro lugar. Resuelve el conflicto en el editor antes de continuar.
              </p>
            )}

            {status === 'guardado' ? (
              <a href={href} target="_blank" rel="noopener noreferrer" onClick={onWhatsapp} className={`${ACTION} mt-5 bg-coal text-bone transition-transform active:scale-[0.98]`}>
                <WhatsappLogo size={18} weight="fill" />
                Abrir en WhatsApp
              </a>
            ) : (
              busy && (
                <span aria-disabled="true" role="status" className={`${ACTION} mt-5 bg-coal/40 text-bone`}>
                  Guardando…
                </span>
              )
            )}
            <button type="button" onClick={onClose} className={`${ACTION} mt-2 border border-coal/35 transition-colors hover:bg-coal hover:text-bone`}>
              Seguir editando
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
