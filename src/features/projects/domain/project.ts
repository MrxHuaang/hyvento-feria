// Project document model and write contract (plan.md §5.1). Pure TypeScript:
// no React, no Supabase, no DOM (only the global `crypto` and `TextEncoder`).
import type { FontId, Radius } from '../../../lib/config'

export const SCHEMA_VERSION = 1
export type Platform = 'web' | 'escritorio' | 'movil'
export interface Palette { primario: string; acento: string; fondo: string; texto: string }
export interface Block { id: string; type: string; props: Record<string, string>; hidden?: boolean }
export interface Screen { id: string; name: string; blocks: Block[] }
export interface ProjectDoc {
  version: 1
  platform: Platform
  name: string
  palette: Palette
  font: FontId
  radius: Radius
  screens: Screen[]
}
export interface Project { id: string; doc: ProjectDoc; whatsappAt: string | null; createdAt: string; updatedAt: string }

// Records make the compiler flag any FontId / Radius added or removed in config.ts.
const FONT_MAP: Record<FontId, true> = {
  moderna: true, clasica: true, elegante: true, editorial: true, cartel: true,
  impacto: true, amable: true, tecnica: true, amano: true, audaz: true,
}
const RADIUS_MAP: Record<Radius, true> = { recto: true, suave: true, pildora: true }
export const FONT_IDS: readonly FontId[] = Object.keys(FONT_MAP) as FontId[]
export const RADII_IDS: readonly Radius[] = Object.keys(RADIUS_MAP) as Radius[]
export const PLATFORMS: readonly Platform[] = ['web', 'escritorio', 'movil']

export const LIMITS = {
  screens: { min: 1, max: 8 },
  screenName: { min: 1, max: 40 },
  blocks: { min: 0, max: 40 },
  propKeys: 24,
  propKeyPattern: /^[a-z][a-zA-Z0-9]{0,31}$/,
  propValue: 600,
  name: { min: 1, max: 80 },
  typePattern: /^[a-z]+\.[a-z0-9-]{1,40}$/,
  custom: { type: 'comun.personalizado', titulo: 80, descripcion: 600 },
  saveBytes: 180_000,
  docBytesServer: 200_000,
} as const

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const HEX = /^#[0-9a-f]{6}$/
// U+0000 and unpaired surrogates: jsonb rejects them. No `u` flag, so surrogates match as code units.
// eslint-disable-next-line no-control-regex
const BAD_CHARS = /\u0000|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/

export function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40 // version 4
  b[8] = (b[8] & 0x3f) | 0x80 // variant 10xx
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

const PALETTES: Record<Platform, Palette> = {
  web: { primario: '#2f7bff', acento: '#c8a15a', fondo: '#f4ebd9', texto: '#16110b' },
  escritorio: { primario: '#c8a15a', acento: '#2f7bff', fondo: '#16110b', texto: '#f4ebd9' },
  movil: { primario: '#2f7bff', acento: '#c8a15a', fondo: '#ffffff', texto: '#16110b' },
}

export function newBlock(type: string, props: Record<string, string> = {}): Block {
  return { id: newId(), type, props: { ...props } }
}

export function newProject(platform: Platform, name: string): ProjectDoc {
  return {
    version: SCHEMA_VERSION,
    platform,
    name,
    palette: { ...PALETTES[platform] },
    font: 'moderna',
    radius: 'suave',
    screens: [{ id: newId(), name: 'Inicio', blocks: [] }],
  }
}

/** Removes U+0000 and unpaired surrogates; complete emoji (surrogate pairs) stay. */
export function cleanText(s: string): string {
  return s.replace(new RegExp(BAD_CHARS.source, 'g'), '')
}

const len = (s: string) => [...s].length
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Exact keys: every `required` present, nothing outside `required` + `optional`. */
function keysError(o: Record<string, unknown>, required: string[], optional: string[], where: string): string | null {
  for (const k of required) if (!(k in o)) return `${where}: falta la propiedad «${k}»`
  for (const k of Object.keys(o)) {
    if (!required.includes(k) && !optional.includes(k)) return `${where}: propiedad no permitida «${k}»`
  }
  return null
}

function textError(v: unknown, min: number, max: number, where: string): string | null {
  if (typeof v !== 'string') return `${where}: debe ser texto`
  if (BAD_CHARS.test(v)) return `${where}: contiene caracteres no admitidos`
  const n = len(v)
  if (n < min || n > max) return `${where}: debe tener entre ${min} y ${max} caracteres`
  return null
}

function blockError(b: unknown, where: string): string | null {
  if (!isObj(b)) return `${where}: debe ser un objeto`
  const e = keysError(b, ['id', 'type', 'props'], ['hidden'], where)
  if (e) return e
  if (typeof b.id !== 'string' || !UUID.test(b.id)) return `${where}: id no es un UUID`
  if (typeof b.type !== 'string' || !LIMITS.typePattern.test(b.type)) return `${where}: type inválido`
  if ('hidden' in b && typeof b.hidden !== 'boolean') return `${where}: hidden debe ser booleano`
  if (!isObj(b.props)) return `${where}: props debe ser un objeto`
  const keys = Object.keys(b.props)
  if (keys.length > LIMITS.propKeys) return `${where}: props admite hasta ${LIMITS.propKeys} claves`
  for (const k of keys) {
    if (!LIMITS.propKeyPattern.test(k)) return `${where}: clave de props inválida «${k}»`
    const ve = textError(b.props[k], 0, LIMITS.propValue, `${where}: props.${k}`)
    if (ve) return ve
  }
  if (b.type === LIMITS.custom.type) {
    const te = textError(b.props.titulo ?? '', 0, LIMITS.custom.titulo, `${where}: titulo`)
    if (te) return te
    const de = textError(b.props.descripcion ?? '', 0, LIMITS.custom.descripcion, `${where}: descripcion`)
    if (de) return de
  }
  return null
}

function screenError(s: unknown, where: string): string | null {
  if (!isObj(s)) return `${where}: debe ser un objeto`
  const e = keysError(s, ['id', 'name', 'blocks'], [], where)
  if (e) return e
  if (typeof s.id !== 'string' || !UUID.test(s.id)) return `${where}: id no es un UUID`
  const ne = textError(s.name, LIMITS.screenName.min, LIMITS.screenName.max, `${where}: name`)
  if (ne) return ne
  if (!Array.isArray(s.blocks)) return `${where}: blocks debe ser un arreglo`
  if (s.blocks.length > LIMITS.blocks.max) return `${where}: admite hasta ${LIMITS.blocks.max} bloques`
  for (let i = 0; i < s.blocks.length; i++) {
    const be = blockError(s.blocks[i], `${where}.blocks[${i}]`)
    if (be) return be
  }
  return null
}

function docError(input: unknown): string | null {
  if (!isObj(input)) return 'el documento debe ser un objeto'
  const e = keysError(input, ['version', 'platform', 'name', 'palette', 'font', 'radius', 'screens'], [], 'documento')
  if (e) return e
  if (input.version !== SCHEMA_VERSION) return 'version no admitida: debe ser 1'
  if (typeof input.platform !== 'string' || !PLATFORMS.includes(input.platform as Platform)) return 'platform desconocida'
  const ne = textError(input.name, LIMITS.name.min, LIMITS.name.max, 'name')
  if (ne) return ne
  if (!/\S/.test(input.name as string)) return 'name: debe tener al menos un carácter que no sea espacio'
  const p = input.palette
  if (!isObj(p)) return 'palette debe ser un objeto'
  const pe = keysError(p, ['primario', 'acento', 'fondo', 'texto'], [], 'palette')
  if (pe) return pe
  for (const k of ['primario', 'acento', 'fondo', 'texto']) {
    const v = p[k]
    if (typeof v !== 'string' || !HEX.test(v)) return `palette.${k}: debe ser #rrggbb en minúscula`
  }
  if (typeof input.font !== 'string' || !FONT_IDS.includes(input.font as FontId)) return 'font desconocida'
  if (typeof input.radius !== 'string' || !RADII_IDS.includes(input.radius as Radius)) return 'radius desconocido'
  if (!Array.isArray(input.screens)) return 'screens debe ser un arreglo'
  if (input.screens.length < LIMITS.screens.min || input.screens.length > LIMITS.screens.max) {
    return `screens: debe haber entre ${LIMITS.screens.min} y ${LIMITS.screens.max} pantallas`
  }
  const screenIds = new Set<string>()
  const blockIds = new Set<string>()
  for (let i = 0; i < input.screens.length; i++) {
    const se = screenError(input.screens[i], `screens[${i}]`)
    if (se) return se
    const s = input.screens[i] as Screen
    if (screenIds.has(s.id)) return `screens[${i}]: id de pantalla repetido`
    screenIds.add(s.id)
    for (const b of s.blocks) {
      if (blockIds.has(b.id)) return `screens[${i}]: id de bloque repetido`
      blockIds.add(b.id)
    }
  }
  return null
}

/** Applies the write contract of plan.md §5.1. Never throws; does not look at size. */
export function parseProject(input: unknown): { ok: true; doc: ProjectDoc } | { ok: false; reason: string } {
  try {
    const reason = docError(input)
    return reason ? { ok: false, reason } : { ok: true, doc: input as ProjectDoc }
  } catch {
    return { ok: false, reason: 'documento ilegible' }
  }
}

export const docBytes = (doc: ProjectDoc): number => new TextEncoder().encode(JSON.stringify(doc)).length
export const fitsToSave = (doc: ProjectDoc): boolean => docBytes(doc) <= LIMITS.saveBytes
