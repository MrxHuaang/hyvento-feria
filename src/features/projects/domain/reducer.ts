// Pure document reducer and the single props normalization (plan.md §5.1). Never mutates its input and
// never imports the registry: the caller passes `lookup`. No React, no DOM.
import { FONT_IDS, LIMITS, RADII_IDS, cleanText, newBlock, newId, type Palette, type ProjectDoc, type Screen } from './project'
import type { FontId, Radius } from '../../../lib/config'
import { canAdd, canMove, insertInZone, moveWithinZone, type FieldSpec, type Lookup, type Motivo } from './zones'

export type Action =
  | { type: 'addBlock'; screenId: string; blockType: string; index?: number } // index is inside the block's zone
  | { type: 'moveBlock'; screenId: string; id: string; index: number }        // index is inside the block's zone
  | { type: 'removeBlock'; screenId: string; id: string }
  | { type: 'duplicateBlock'; screenId: string; id: string }
  | { type: 'toggleHidden'; screenId: string; id: string }
  | { type: 'setProp'; screenId: string; id: string; key: string; value: string }
  | { type: 'rename'; name: string }
  | { type: 'setPalette'; palette: Partial<Palette> }
  | { type: 'setFont'; font: FontId }
  | { type: 'setRadius'; radius: Radius }
  | { type: 'addScreen'; name?: string }
  | { type: 'renameScreen'; id: string; name: string }
  | { type: 'removeScreen'; id: string }
  | { type: 'moveScreen'; id: string; index: number }

/** `doc` is the same reference when the action did not apply. `motivo` is set when addBlock/duplicateBlock
 *  was refused; `id` is the id of the block or screen created. */
export interface Result { doc: ProjectDoc; motivo?: Motivo; id?: string }

const HEX = /^#[0-9a-f]{6}$/
const clip = (s: string, max: number) => [...s].slice(0, max).join('')
const maxOf = (f: FieldSpec) => Math.min(f.max ?? (f.kind === 'parrafo' ? 600 : 120), LIMITS.propValue)

function fieldValue(f: FieldSpec, v: unknown, fallback: string): string {
  if (typeof v !== 'string') return fallback
  if (f.kind === 'opcion') return f.options?.some(([o]) => o === v) ? v : fallback
  return clip(cleanText(v), maxOf(f))
}

/** Known type: only declared keys, cleaned and clipped, unlisted option -> default, missing -> default
 *  (missing implicit field -> still missing). Retired type: untouched. */
export function normalizeProps(type: string, props: Record<string, string>, lookup: Lookup, ctx: { projectName: string }): Record<string, string> {
  const def = lookup(type)
  if (!def) return props
  const defaults = def.defaults(ctx)
  const out: Record<string, string> = {}
  for (const f of def.fields) {
    if (f.implicit && props[f.key] === undefined) continue
    const dflt = f.kind === 'opcion' ? (f.options?.some(([o]) => o === defaults[f.key]) ? defaults[f.key] : (f.options?.[0]?.[0] ?? '')) : clip(cleanText(defaults[f.key] ?? ''), maxOf(f))
    out[f.key] = fieldValue(f, props[f.key], dflt)
  }
  return out
}

export function normalizeDoc(doc: ProjectDoc, lookup: Lookup): ProjectDoc {
  const ctx = { projectName: doc.name }
  return {
    ...doc,
    screens: doc.screens.map((s) => ({
      ...s,
      blocks: s.blocks.map((b) => ({ ...b, props: normalizeProps(b.type, b.props, lookup, ctx) })),
    })),
  }
}

const screenName = (raw: string) => clip(cleanText(raw), LIMITS.screenName.max)

export function reduce(doc: ProjectDoc, a: Action, lookup: Lookup): Result {
  const same: Result = { doc }
  const screen = 'screenId' in a ? doc.screens.find((s) => s.id === a.screenId) : undefined
  const withScreen = (s: Screen, extra?: Partial<Result>): Result => ({
    doc: { ...doc, screens: doc.screens.map((x) => (x.id === s.id ? s : x)) },
    ...extra,
  })
  const block = screen && 'id' in a ? screen.blocks.find((b) => b.id === a.id) : undefined

  switch (a.type) {
    case 'addBlock': {
      if (!screen) return same
      const can = canAdd(screen, a.blockType, lookup)
      if (!can.ok) return { doc, motivo: can.motivo }
      const nb = newBlock(a.blockType, normalizeProps(a.blockType, {}, lookup, { projectName: doc.name }))
      return withScreen({ ...screen, blocks: insertInZone(screen.blocks, nb, a.index, lookup) }, { id: nb.id })
    }
    case 'moveBlock': {
      if (!screen || !block || !canMove(screen, a.id, a.index, lookup)) return same
      return withScreen({ ...screen, blocks: moveWithinZone(screen, a.id, a.index, lookup)! })
    }
    case 'removeBlock':
      return screen && block ? withScreen({ ...screen, blocks: screen.blocks.filter((b) => b.id !== a.id) }) : same
    case 'duplicateBlock': {
      if (!screen || !block) return same
      const can = canAdd(screen, block.type, lookup) // fixed zones answer 'ya-esta'
      if (!can.ok) return { doc, motivo: can.motivo }
      const copy = { ...block, id: newId(), props: { ...block.props } }
      const at = screen.blocks.indexOf(block) + 1
      return withScreen({ ...screen, blocks: [...screen.blocks.slice(0, at), copy, ...screen.blocks.slice(at)] }, { id: copy.id })
    }
    case 'toggleHidden': {
      if (!screen || !block) return same
      const next = { ...block }
      if (block.hidden) delete next.hidden
      else next.hidden = true
      return withScreen({ ...screen, blocks: screen.blocks.map((b) => (b === block ? next : b)) })
    }
    case 'setProp': {
      if (!screen || !block || !lookup(block.type)?.fields.some((f) => f.key === a.key)) return same
      const props = normalizeProps(block.type, { ...block.props, [a.key]: a.value }, lookup, { projectName: doc.name })
      return withScreen({ ...screen, blocks: screen.blocks.map((b) => (b === block ? { ...b, props } : b)) })
    }
    case 'rename': {
      const name = clip(cleanText(a.name), LIMITS.name.max)
      return /\S/.test(name) ? { doc: { ...doc, name } } : same
    }
    case 'setPalette': {
      const palette = { ...doc.palette }
      for (const k of Object.keys(palette) as (keyof Palette)[]) {
        const v = a.palette[k]
        if (typeof v === 'string' && HEX.test(v)) palette[k] = v
      }
      return { doc: { ...doc, palette } }
    }
    case 'setFont': return FONT_IDS.includes(a.font) ? { doc: { ...doc, font: a.font } } : same
    case 'setRadius': return RADII_IDS.includes(a.radius) ? { doc: { ...doc, radius: a.radius } } : same
    case 'addScreen': {
      if (doc.screens.length >= LIMITS.screens.max) return same
      const given = screenName(a.name ?? '')
      const s: Screen = { id: newId(), name: /\S/.test(given) ? given : `Pantalla ${doc.screens.length + 1}`, blocks: [] }
      return { doc: { ...doc, screens: [...doc.screens, s] }, id: s.id }
    }
    case 'renameScreen': {
      const s = doc.screens.find((x) => x.id === a.id)
      const name = screenName(a.name)
      return s && /\S/.test(name) ? withScreen({ ...s, name }) : same
    }
    case 'removeScreen':
      if (doc.screens.length <= LIMITS.screens.min || !doc.screens.some((s) => s.id === a.id)) return same
      return { doc: { ...doc, screens: doc.screens.filter((s) => s.id !== a.id) } }
    case 'moveScreen': {
      const s = doc.screens.find((x) => x.id === a.id)
      if (!s || !Number.isInteger(a.index) || a.index < 0 || a.index >= doc.screens.length) return same
      const rest = doc.screens.filter((x) => x !== s)
      rest.splice(a.index, 0, s)
      return { doc: { ...doc, screens: rest } }
    }
  }
}
