// Symbolic quote of a project (plan.md §9.5). Pure: no React, no I/O.
import { BASE_DAYS, pts } from '../../lib/config'
import type { Platform, ProjectDoc } from '../projects/domain/project'
import type { ComponentDef } from './types'
import { REGISTRY } from './registry'

// Same scale as BUSINESSES[].base in config.ts (1.1 M to 1.6 M).
export const PLATFORM_BASE: Record<Platform, { base: number; days: number }> = {
  web: { base: 1_400_000, days: BASE_DAYS },
  escritorio: { base: 1_800_000, days: BASE_DAYS + 3 },
  movil: { base: 1_600_000, days: BASE_DAYS + 2 },
}

export interface QuoteLine { blockId: string; type: string; name: string; screen: string; price: number; days: number }
export interface QuoteCustom { blockId: string; titulo: string; descripcion: string; screen: string }
export interface Quote {
  base: number
  baseDays: number
  lines: QuoteLine[]
  custom: QuoteCustom[]
  total: number
  days: number
  hasCustom: boolean
}

type Resolve = (type: string) => Pick<ComponentDef, 'name' | 'price' | 'days'> | undefined

export function quoteProject(doc: ProjectDoc, resolve: Resolve = (type) => REGISTRY.get(type)): Quote {
  const { base, days: baseDays } = PLATFORM_BASE[doc.platform]
  const lines: QuoteLine[] = []
  const custom: QuoteCustom[] = []
  for (const screen of doc.screens) {
    for (const b of screen.blocks) {
      if (b.hidden) continue
      const def = resolve(b.type)
      if (!def) continue
      if (def.price === null) {
        const isCustom = b.type === 'comun.personalizado'
        custom.push({
          blockId: b.id,
          titulo: isCustom ? (b.props.titulo ?? '') : def.name,
          descripcion: isCustom ? (b.props.descripcion ?? '') : '',
          screen: screen.name,
        })
      } else {
        lines.push({ blockId: b.id, type: b.type, name: def.name, screen: screen.name, price: def.price, days: def.days })
      }
    }
  }
  return {
    base,
    baseDays,
    lines,
    custom,
    total: base + lines.reduce((a, l) => a + l.price, 0),
    days: baseDays + lines.reduce((a, l) => a + l.days, 0),
    hasCustom: custom.length > 0,
  }
}

export const formatTotal = (q: Quote): string => `${q.hasCustom ? 'Desde ' : ''}${pts(q.total)}`
