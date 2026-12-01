// WhatsApp hand-off message (plan.md §9.5). Pure: no React, no I/O.
// Fields are added whole, never cut; the 1 500 code-point cap is applied per field.
import { WHATSAPP_NUMBER } from '../../lib/config'
import type { Platform, ProjectDoc } from '../projects/domain/project'
import { formatTotal, type Quote } from '../catalog/quote'

export const MAX_CODE_POINTS = 1500
const PLATFORM_LABEL: Record<Platform, string> = { web: 'Web', escritorio: 'Escritorio', movil: 'Móvil' }
const FOOTER = 'Quiero hablar con Hyvento sobre este proyecto.'

const size = (s: string) => [...s].length
const more = (n: number) => `… y ${n} más en el proyecto`

export function buildMessage(project: { id: string; doc: ProjectDoc }, quote: Quote): string {
  const { id, doc } = project
  const head = [
    `Ref. ${id}`,
    `Proyecto: ${doc.name}`,
    `Plataforma: ${PLATFORM_LABEL[doc.platform]}`,
    `Total: ${formatTotal(quote)}`,
    `Plazo: ${quote.days} días`,
  ]
  const names = new Map(quote.lines.map((l) => [l.blockId, l.name]))
  const items: string[] = doc.screens.map((s) => {
    const comps = s.blocks.flatMap((b) => names.get(b.id) ?? [])
    return comps.length ? `${s.name}: ${comps.join(', ')}` : s.name
  })
  for (const c of quote.custom) {
    items.push(`A cotizar, ${c.screen}: ${c.titulo.trim() || 'Sin título'}${c.descripcion.trim() ? ` — ${c.descripcion.trim()}` : ''}`)
  }

  // Header and footer are reserved first (+1 per joining newline); every accepted item also reserves the summary line.
  let used = size(head.join('\n')) + 1 + size(FOOTER)
  const body: string[] = []
  for (let i = 0; i < items.length; i++) {
    const rest = items.length - i - 1
    const need = size(items[i]) + 1 + (rest > 0 ? size(more(rest)) + 1 : 0)
    if (used + need > MAX_CODE_POINTS) {
      body.push(more(items.length - i))
      break
    }
    used += size(items[i]) + 1
    body.push(items[i])
  }
  return [...head, ...body, FOOTER].join('\n')
}

export const buildWhatsAppUrl = (message: string): string =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
