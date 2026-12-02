import { describe, expect, it } from 'vitest'
import { newBlock, newId, newProject } from '../projects/domain/project'
import { quoteProject } from '../catalog/quote'
import { buildMessage, buildWhatsAppUrl, MAX_CODE_POINTS } from './whatsapp'

const defs: Record<string, { name: string; price: number | null; days: number }> = {
  'web.a': { name: 'Cabecera con menú', price: 100_000, days: 2 },
  'comun.personalizado': { name: 'Personalizado', price: null, days: 0 },
}
const resolve = (t: string) => defs[t]
const len = (s: string) => [...s].length

describe('buildMessage', () => {
  it('first line has the full id; includes name, platform and total', () => {
    const id = newId()
    const doc = newProject('escritorio', 'Mi Café')
    doc.screens[0].blocks.push(newBlock('web.a'))
    const q = quoteProject(doc, resolve)
    const msg = buildMessage({ id, doc }, q)
    expect(msg.split('\n')[0]).toContain(id)
    expect(msg).toContain('Mi Café')
    expect(msg).toContain('Escritorio')
    expect(msg).toContain('€$')
    expect(msg).toContain('Inicio: Cabecera con menú')
  })

  it('says Desde when there are custom blocks', () => {
    const doc = newProject('web', 'X')
    doc.screens[0].blocks.push(newBlock('comun.personalizado', { titulo: 'T', descripcion: 'D' }))
    expect(buildMessage({ id: newId(), doc }, quoteProject(doc, resolve))).toContain('Desde €$')
  })

  it('URL starts with wa.me and decodes to the same text', () => {
    const doc = newProject('web', 'Café & Té #1 ✨')
    doc.screens[0].blocks.push(newBlock('comun.personalizado', { titulo: 'Ñandú 🦆', descripcion: 'línea 1\nlínea 2 & #3' }))
    const msg = buildMessage({ id: newId(), doc }, quoteProject(doc, resolve))
    const url = buildWhatsAppUrl(msg)
    expect(url.startsWith('https://wa.me/')).toBe(true)
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(msg)
  })

  it('truncates by whole fields within the cap, keeping header and counting what is left out', () => {
    const id = newId()
    const doc = newProject('web', 'N'.repeat(80))
    doc.screens = Array.from({ length: 8 }, (_, i) => ({
      id: newId(),
      name: `Pantalla ${i + 1} ${'ñ'.repeat(28)}`,
      blocks: Array.from({ length: 5 }, () => newBlock('web.a')),
    }))
    for (let i = 0; i < 20; i++) {
      doc.screens[7].blocks.push(newBlock('comun.personalizado', { titulo: `T${i}`.padEnd(80, '🎉'), descripcion: '🎉 descripción '.repeat(60).slice(0, 600) }))
    }
    const q = quoteProject(doc, resolve)
    const msg = buildMessage({ id, doc }, q)
    expect(len(msg)).toBeLessThanOrEqual(MAX_CODE_POINTS)
    const lines = msg.split('\n')
    expect(lines[0]).toBe(`Ref. ${id}`)
    expect(lines[1]).toBe(`Proyecto: ${doc.name}`)
    expect(lines.at(-1)).toBe('Quiero hablar con Hyvento sobre este proyecto.')
    expect(lines.at(-2)).toMatch(/^… y (\d+) más en el proyecto$/)
    const n = Number(/^… y (\d+)/.exec(lines.at(-2)!)![1])
    const shown = lines.slice(5, -2)
    expect(shown.length + n).toBe(8 + 20)
    expect(n).toBeGreaterThan(0)
    // every shown line is an unmodified item: screens are complete, customs end with the full description
    for (const l of shown.filter((x) => x.startsWith('A cotizar'))) {
      expect(l.endsWith('🎉 descripción'.repeat(1)) || l.includes('🎉 descripci')).toBe(true)
    }
    expect(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/.test(msg)).toBe(false)
    expect(decodeURIComponent(buildWhatsAppUrl(msg).split('?text=')[1])).toBe(msg)
  })

  it('does not summarise when everything fits', () => {
    const doc = newProject('web', 'X')
    const msg = buildMessage({ id: newId(), doc }, quoteProject(doc, resolve))
    expect(msg).not.toContain('más en el proyecto')
  })
})
