// Zone rules shared by the reducer, ScreenView, Layers, the library and drag and drop (plan.md §4.5).
// Pure TypeScript: no React, no catalog import. The catalog's Field / ComponentDef satisfy these shapes.
//
// Position semantics: every position-taking operation (canMove, moveWithinZone, insertInZone and, later,
// resolveDrop / dropSlots) uses an index INSIDE THE BLOCK'S OWN ZONE (the list of blocks of that zone,
// in screen-list order), never an index into the whole screen list.
import { LIMITS, type Block, type Screen } from './project'

export type Zone = 'superior' | 'lateral' | 'contenido' | 'inferior' | 'flotante'

export interface FieldSpec {
  key: string
  kind: 'texto' | 'parrafo' | 'opcion'
  options?: readonly (readonly [string, string])[]
  max?: number
  implicit?: boolean // added after projects were saved: absent stays absent and reads as the default
}

export interface DefSpec {
  zone?: Zone
  fields: readonly FieldSpec[]
  defaults: (ctx: { projectName: string }) => Record<string, string>
}

export type Lookup = (type: string) => DefSpec | undefined

export type Motivo = 'ya-esta' | 'limite' | 'desconocido'

export const FIXED_ZONES: readonly Zone[] = ['superior', 'lateral', 'inferior', 'flotante']

/** Whether a block of `zone` offers a handle and drag: a fixed zone with a single occupant has nowhere to move it. */
export const reorderable = (zone: Zone, size: number): boolean => !(FIXED_ZONES.includes(zone) && size === 1)

/** Unknown or zone-less types are `contenido`. */
export function zoneOf(type: string, lookup: Lookup): Zone {
  return lookup(type)?.zone ?? 'contenido'
}

export function layout(screen: Screen, lookup: Lookup): Record<Zone, Block[]> {
  const out: Record<Zone, Block[]> = { superior: [], lateral: [], contenido: [], inferior: [], flotante: [] }
  for (const b of screen.blocks) out[zoneOf(b.type, lookup)].push(b)
  return out
}

export function canAdd(screen: Screen, type: string, lookup: Lookup): { ok: true } | { ok: false; motivo: Motivo } {
  if (!lookup(type)) return { ok: false, motivo: 'desconocido' }
  if (screen.blocks.length >= LIMITS.blocks.max) return { ok: false, motivo: 'limite' }
  if (FIXED_ZONES.includes(zoneOf(type, lookup)) && screen.blocks.some((b) => b.type === type)) {
    return { ok: false, motivo: 'ya-esta' }
  }
  return { ok: true }
}

/** `indexInZone` is a position inside the block's own zone. */
export function canMove(screen: Screen, id: string, indexInZone: number, lookup: Lookup): boolean {
  const b = screen.blocks.find((x) => x.id === id)
  if (!b) return false
  const size = layout(screen, lookup)[zoneOf(b.type, lookup)].length
  return Number.isInteger(indexInZone) && indexInZone >= 0 && indexInZone < size
}

/** Reorders `id` inside its zone, keeping the slots other zones occupy. Returns null when not allowed. */
export function moveWithinZone(screen: Screen, id: string, indexInZone: number, lookup: Lookup): Block[] | null {
  if (!canMove(screen, id, indexInZone, lookup)) return null
  const moved = screen.blocks.find((x) => x.id === id)!
  const zone = zoneOf(moved.type, lookup)
  const inZone = screen.blocks.filter((b) => zoneOf(b.type, lookup) === zone && b.id !== id)
  inZone.splice(indexInZone, 0, moved)
  let k = 0
  return screen.blocks.map((b) => (zoneOf(b.type, lookup) === zone ? inZone[k++] : b))
}

/**
 * Returns a new list with `block` inserted in its zone. Fixed zones, a missing or too-large index: at the
 * end of the zone (or of the list if the zone is empty). Otherwise before the zone's block at `indexInZone`.
 */
export function insertInZone(blocks: readonly Block[], block: Block, indexInZone: number | undefined, lookup: Lookup): Block[] {
  const zone = zoneOf(block.type, lookup)
  const slots: number[] = []
  blocks.forEach((b, i) => { if (zoneOf(b.type, lookup) === zone) slots.push(i) })
  const toEnd = zone !== 'contenido' || indexInZone === undefined || indexInZone >= slots.length
  const at = toEnd ? (slots.length ? slots[slots.length - 1] + 1 : blocks.length) : slots[Math.max(0, indexInZone)]
  return [...blocks.slice(0, at), block, ...blocks.slice(at)]
}

export function motivoText(motivo: Motivo, name: string): string {
  switch (motivo) {
    case 'ya-esta': return `Ya hay ${/^\S*a(\s|$)/.test(name) ? 'una' : 'un'} ${name} en esta pantalla`
    case 'limite': return `Esta pantalla ya tiene ${LIMITS.blocks.max} bloques`
    case 'desconocido': return `«${name}» ya no está disponible`
  }
}
