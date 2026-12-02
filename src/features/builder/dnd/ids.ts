// Drag identifiers (plan.md §9.3). One DndContext; distinct prefixes so two views of the same blocks never clash.
import type { Zone } from '../../projects/domain/zones'

export type IdKind = 'lib' | 'blk' | 'lay' | 'zone'

export const libId = (defId: string): string => `lib:${defId}`
export const blkId = (blockId: string): string => `blk:${blockId}`
export const layId = (blockId: string): string => `lay:${blockId}`
export const zoneId = (zone: Zone): string => `zone:${zone}`

/** Splits on the first colon; unknown prefixes or empty values give null. */
export function parseId(id: string): { kind: IdKind; value: string } | null {
  const i = id.indexOf(':')
  if (i < 0) return null
  const kind = id.slice(0, i)
  const value = id.slice(i + 1)
  if (!value || (kind !== 'lib' && kind !== 'blk' && kind !== 'lay' && kind !== 'zone')) return null
  return { kind, value }
}
