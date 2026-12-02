import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
// Read as text: Vite's JSON loader rejects the lone-surrogate escape that the contract needs.
import {
  LIMITS, cleanText, docBytes, fitsToSave, newBlock, newId, newProject, parseProject, type ProjectDoc,
} from './project'

// Vitest runs from the repo root (jsdom gives import.meta.url a non-file scheme).
const DIR = 'src/features/projects/domain/'
interface Case { nombre: string; doc: unknown; servidor?: string }
const fixtures = JSON.parse(
  readFileSync(DIR + 'project.fixtures.json', 'utf8'),
) as { validos: Case[]; invalidos: Case[] }

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('fixtures compartidas', () => {
  it.each(fixtures.validos.map((c) => [c.nombre, c.doc] as const))('valido: %s', (_n, doc) => {
    expect(parseProject(doc).ok).toBe(true)
  })

  it.each(fixtures.invalidos.map((c) => [c.nombre, c.doc] as const))('invalido: %s', (_n, doc) => {
    const r = parseProject(doc)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason.length).toBeGreaterThan(0)
  })

  it('cada invalido declara como lo rechaza el servidor', () => {
    for (const c of fixtures.invalidos) expect(['check', 'entrada', 'nulo']).toContain(c.servidor)
    expect(fixtures.invalidos.filter((c) => c.servidor === 'entrada')).toHaveLength(2)
    expect(fixtures.invalidos.filter((c) => c.servidor === 'nulo')).toHaveLength(1)
  })
})

describe('newProject', () => {
  it('sobrevive a JSON.stringify y parseProject sin cambios', () => {
    const doc = newProject('movil', 'X')
    const r = parseProject(JSON.parse(JSON.stringify(doc)))
    expect(r).toEqual({ ok: true, doc })
    expect(doc.screens).toHaveLength(1)
    expect(doc.screens[0].name).toBe('Inicio')
  })

  it('conserva un bloque de tipo retirado', () => {
    const doc = newProject('web', 'X')
    const block = newBlock('retirado.cosa', { a: 'b' })
    doc.screens[0].blocks.push(block)
    const r = parseProject(JSON.parse(JSON.stringify(doc)))
    expect(r.ok && r.doc.screens[0].blocks[0]).toEqual(block)
  })
})

describe('tamano', () => {
  // Pads one prop value to hit an exact byte count (ASCII filler = 1 byte per char).
  const docOfBytes = (target: number): ProjectDoc => {
    const doc = newProject('web', 'X')
    doc.screens[0].blocks.push(newBlock('web.hero', { a: '' }))
    const rest = target - docBytes(doc)
    const props = doc.screens[0].blocks[0].props
    props.a = 'x'.repeat(rest)
    return doc
  }

  it('180 000 bytes caben y 180 001 no', () => {
    const fits = docOfBytes(LIMITS.saveBytes)
    expect(docBytes(fits)).toBe(180_000)
    expect(fitsToSave(fits)).toBe(true)
    const over = docOfBytes(LIMITS.saveBytes + 1)
    expect(docBytes(over)).toBe(180_001)
    expect(fitsToSave(over)).toBe(false)
  })
})

describe('newId', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('devuelve un UUID v4', () => {
    expect(newId()).toMatch(UUID_V4)
  })

  it('sin crypto.randomUUID usa getRandomValues y sigue siendo UUID v4', () => {
    vi.stubGlobal('crypto', { getRandomValues: globalThis.crypto.getRandomValues.bind(globalThis.crypto) })
    const a = newId()
    expect(a).toMatch(UUID_V4)
    expect(newId()).not.toBe(a)
  })
})

describe('cleanText', () => {
  it('quita U+0000 y sustitutos sin pareja, deja el emoji', () => {
    const dirty = 'a\u0000b\ud800c\udc00d\u{1F600}e'
    const clean = cleanText(dirty)
    expect(clean).toBe('abcd\u{1F600}e')
    const doc = newProject('web', clean)
    expect(parseProject(doc).ok).toBe(true)
    expect(parseProject({ ...doc, name: dirty }).ok).toBe(false)
  })
})

describe('pureza', () => {
  it('project.ts no importa react, @supabase ni DOM', () => {
    const src = readFileSync(DIR + 'project.ts', 'utf8')
    const imports = src.split('\n').filter((l) => /^\s*import\b/.test(l)).join('\n')
    expect(imports).not.toMatch(/react|@supabase|react-dom/)
    expect(src).not.toMatch(/\b(document|window|localStorage|navigator)\./)
  })
})
