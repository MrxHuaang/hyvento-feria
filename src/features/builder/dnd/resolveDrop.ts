// Pure drop-target resolution (plan.md §9.3). No React, no dnd-kit.
// Every `index` is a position INSIDE THE ZONE of the block/component (see zones.ts), never into screen.blocks.
import type { Screen } from '../../projects/domain/project'
import { canAdd, canMove, FIXED_ZONES, layout, zoneOf, type Lookup, type Zone } from '../../projects/domain/zones'
import { blkId, libId, parseId, zoneId } from './ids'

/** Half of the target the pointer is over: before (top/left) or after (bottom/right). */
export type Half = 'antes' | 'despues'

/**
 * - add:  insert component `defId` at `index` of its own zone (fixed zones: the end; the reducer clamps).
 * - move: block `id` ends at `index` of its zone, counted after removing it (same semantics as moveBlock/canMove).
 */
export type Drop = { kind: 'add'; defId: string; index: number } | { kind: 'move'; id: string; index: number }

export function resolveDrop(
  activeId: string,
  overId: string | null,
  half: Half,
  screen: Screen,
  lookup: Lookup,
): Drop | null {
  const a = parseId(activeId)
  const o = overId === null ? null : parseId(overId)
  if (!a || !o || a.kind === 'zone' || o.kind === 'lib') return null
  const lay = layout(screen, lookup)
  // Target as (zone, position inside it); position null means "the zone itself".
  let tZone: Zone
  let tPos: number | null = null
  if (o.kind === 'zone') {
    if (!(o.value in lay)) return null
    tZone = o.value as Zone
  } else {
    const ob = screen.blocks.find((b) => b.id === o.value)
    if (!ob) return null
    tZone = zoneOf(ob.type, lookup)
    tPos = lay[tZone].findIndex((b) => b.id === ob.id)
  }

  if (a.kind === 'lib') {
    if (!canAdd(screen, a.value, lookup).ok) return null
    const zone = zoneOf(a.value, lookup)
    const sameZoneBlock = tPos !== null && tZone === zone && !FIXED_ZONES.includes(zone)
    const index = sameZoneBlock ? tPos! + (half === 'antes' ? 0 : 1) : lay[zone].length
    return { kind: 'add', defId: a.value, index }
  }

  // blk / lay: only inside its own zone.
  const b = screen.blocks.find((x) => x.id === a.value)
  if (!b || zoneOf(b.type, lookup) !== tZone) return null
  if (tPos !== null && lay[tZone][tPos].id === b.id) return null
  const from = lay[tZone].findIndex((x) => x.id === b.id)
  const raw = tPos === null ? lay[tZone].length : tPos + (half === 'antes' ? 0 : 1)
  const index = from < raw ? raw - 1 : raw
  if (index === from || !canMove(screen, b.id, index, lookup)) return null
  return { kind: 'move', id: b.id, index }
}

/**
 * Discrete targets for keyboard placement from the library: sorted, unique zone indexes that resolveDrop
 * accepts for card `defId`. Content: one per gap (just 0 on an empty canvas); fixed zone: its single end slot;
 * none when canAdd denies.
 */
export function dropSlots(defId: string, screen: Screen, lookup: Lookup): { index: number }[] {
  const from = libId(defId)
  const zone = zoneOf(defId, lookup)
  const probes: [string, Half][] = [[zoneId(zone), 'despues']]
  for (const b of layout(screen, lookup)[zone]) probes.push([blkId(b.id), 'antes'], [blkId(b.id), 'despues'])
  const set = new Set<number>()
  for (const [over, half] of probes) {
    const d = resolveDrop(from, over, half, screen, lookup)
    if (d?.kind === 'add') set.add(d.index)
  }
  return [...set].sort((x, y) => x - y).map((index) => ({ index }))
}
