import type { Platform } from '../projects/domain/project'
import type { Category, ComponentDef, Field, Zone } from './types'

export const CATEGORY_ORDER: readonly Category[] = [
  'estructura', 'navegacion', 'contenido', 'datos', 'formularios', 'comercio', 'comunicacion', 'personalizado',
]

type Mod = { default: ComponentDef }

/** Pure: builds the id → definition map from glob modules; throws on a repeated id. */
export function buildRegistry(modules: Record<string, Mod>): ReadonlyMap<string, ComponentDef> {
  const map = new Map<string, ComponentDef>()
  for (const [path, mod] of Object.entries(modules)) {
    if (path.endsWith('.test.tsx')) continue
    const def = mod.default
    if (map.has(def.id)) throw new Error(`Componente repetido en el registro: ${def.id}`)
    map.set(def.id, def)
  }
  return map
}

export const REGISTRY = buildRegistry(
  import.meta.glob<Mod>(['./components/**/*.tsx', '!./components/**/*.test.tsx'], { eager: true }),
)

/** Components of a platform (including `comun.*`), grouped by category in fixed order. */
export function forPlatform(platform: Platform): { category: Category; items: ComponentDef[] }[] {
  const all = [...REGISTRY.values()].filter((d) => d.platforms.includes(platform))
  return CATEGORY_ORDER.map((category) => ({ category, items: all.filter((d) => d.category === category) })).filter((g) => g.items.length)
}

/** Shape the reducer needs; undefined for a type that is no longer registered. */
export function lookup(type: string): { zone: Zone; fields: readonly Field[]; defaults: ComponentDef['defaults'] } | undefined {
  const d = REGISTRY.get(type)
  return d && { zone: d.zone ?? 'contenido', fields: d.fields, defaults: d.defaults }
}
