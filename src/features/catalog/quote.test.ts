import { describe, expect, it } from 'vitest'
import { newBlock, newProject } from '../projects/domain/project'
import { formatTotal, PLATFORM_BASE, quoteProject } from './quote'

const defs: Record<string, { name: string; price: number | null; days: number }> = {
  'web.a': { name: 'A', price: 100_000, days: 2 },
  'web.b': { name: 'B', price: 250_000, days: 3 },
  'comun.personalizado': { name: 'Personalizado', price: null, days: 0 },
}
const resolve = (t: string) => defs[t]

describe('quoteProject', () => {
  it('an empty project costs the platform base', () => {
    const q = quoteProject(newProject('movil', 'X'), resolve)
    expect(q.total).toBe(PLATFORM_BASE.movil.base)
    expect(q.days).toBe(PLATFORM_BASE.movil.days)
    expect(q.hasCustom).toBe(false)
  })

  it('two blocks add price and days', () => {
    const doc = newProject('web', 'X')
    doc.screens[0].blocks.push(newBlock('web.a'), newBlock('web.b'))
    const q = quoteProject(doc, resolve)
    expect(q.total).toBe(PLATFORM_BASE.web.base + 350_000)
    expect(q.days).toBe(PLATFORM_BASE.web.days + 5)
    expect(q.lines.map((l) => l.name)).toEqual(['A', 'B'])
    expect(formatTotal(q)).toMatch(/^€\$ \d+$/)
  })

  it('a hidden block adds nothing', () => {
    const doc = newProject('web', 'X')
    doc.screens[0].blocks.push({ ...newBlock('web.a'), hidden: true })
    const q = quoteProject(doc, resolve)
    expect(q.total).toBe(PLATFORM_BASE.web.base)
    expect(q.lines).toHaveLength(0)
  })

  it('a custom block does not add, goes to quote-on-request and sets hasCustom', () => {
    const doc = newProject('web', 'X')
    doc.screens[0].blocks.push(newBlock('comun.personalizado', { titulo: 'Mapa', descripcion: 'Con rutas' }))
    const q = quoteProject(doc, resolve)
    expect(q.total).toBe(PLATFORM_BASE.web.base)
    expect(q.custom).toMatchObject([{ titulo: 'Mapa', descripcion: 'Con rutas', screen: 'Inicio' }])
    expect(q.hasCustom).toBe(true)
    expect(formatTotal(q).startsWith('Desde ')).toBe(true)
  })

  it('an unknown type is ignored without error', () => {
    const doc = newProject('web', 'X')
    doc.screens[0].blocks.push(newBlock('web.nope'))
    const q = quoteProject(doc, resolve)
    expect(q.total).toBe(PLATFORM_BASE.web.base)
    expect(q.lines).toHaveLength(0)
    expect(q.custom).toHaveLength(0)
  })
})
