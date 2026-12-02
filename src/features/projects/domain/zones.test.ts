import { describe, expect, it } from 'vitest'
import { LIMITS, newBlock, newId, type Screen } from './project'
import { canAdd, canMove, insertInZone, layout, moveWithinZone, motivoText, zoneOf, type DefSpec, type Lookup } from './zones'

const defs: Record<string, DefSpec> = {
  'escritorio.barra-menu': { zone: 'superior', fields: [], defaults: () => ({}) },
  'escritorio.barra-herramientas': { zone: 'superior', fields: [], defaults: () => ({}) },
  'movil.barra-pestanas': { zone: 'inferior', fields: [], defaults: () => ({}) },
  'web.hero': { fields: [], defaults: () => ({}) },
  'comun.agente': { zone: 'flotante', fields: [], defaults: () => ({}) },
  'comun.personalizado': { zone: 'contenido', fields: [], defaults: () => ({}) },
}
const lookup: Lookup = (t) => defs[t]
const screen = (...types: string[]): Screen => ({ id: newId(), name: 'Inicio', blocks: types.map((t) => newBlock(t)) })

describe('zones', () => {
  it('treats unknown and zone-less types as contenido', () => {
    expect(zoneOf('x.retirado', lookup)).toBe('contenido')
    expect(zoneOf('web.hero', lookup)).toBe('contenido')
    expect(zoneOf('movil.barra-pestanas', lookup)).toBe('inferior')
  })

  it('lets two distinct top-zone types coexist and lays them out in list order', () => {
    const s = screen('escritorio.barra-herramientas', 'web.hero', 'escritorio.barra-menu')
    expect(canAdd(s, 'escritorio.barra-menu', lookup)).toEqual({ ok: false, motivo: 'ya-esta' })
    expect(canAdd(screen('escritorio.barra-menu'), 'escritorio.barra-herramientas', lookup)).toEqual({ ok: true })
    expect(layout(s, lookup).superior.map((b) => b.type)).toEqual(['escritorio.barra-herramientas', 'escritorio.barra-menu'])
    expect(layout(s, lookup).contenido).toHaveLength(1)
  })

  it('refuses a second block of the same fixed type, but not repeated content', () => {
    expect(canAdd(screen('movil.barra-pestanas'), 'movil.barra-pestanas', lookup)).toEqual({ ok: false, motivo: 'ya-esta' })
    expect(canAdd(screen('web.hero'), 'web.hero', lookup)).toEqual({ ok: true })
  })

  it('keeps a floating block in its own fixed zone, appended at its end', () => {
    const s = screen('web.hero', 'comun.agente')
    expect(layout(s, lookup).flotante.map((b) => b.type)).toEqual(['comun.agente'])
    expect(canAdd(s, 'comun.agente', lookup)).toEqual({ ok: false, motivo: 'ya-esta' })
    const out = insertInZone(screen('web.hero').blocks, newBlock('comun.agente'), 0, lookup)
    expect(out.map((b) => b.type)).toEqual(['web.hero', 'comun.agente'])
  })

  it('refuses unknown types and a full screen', () => {
    expect(canAdd(screen(), 'x.retirado', lookup)).toEqual({ ok: false, motivo: 'desconocido' })
    const full = screen(...Array<string>(LIMITS.blocks.max).fill('web.hero'))
    expect(canAdd(full, 'web.hero', lookup)).toEqual({ ok: false, motivo: 'limite' })
  })

  it('never moves a block to an index of another zone', () => {
    const s = screen('escritorio.barra-menu', 'web.hero', 'web.hero', 'web.hero')
    const menu = s.blocks[0].id
    expect(canMove(s, menu, 0, lookup)).toBe(true)
    expect(canMove(s, menu, 1, lookup)).toBe(false) // the zone has one block
    expect(canMove(s, s.blocks[1].id, 3, lookup)).toBe(false) // content has 3 slots
    expect(moveWithinZone(s, menu, 2, lookup)).toBeNull()
  })

  it('reorders two blocks of the same fixed zone and keeps other zones in place', () => {
    const s = screen('escritorio.barra-menu', 'web.hero', 'escritorio.barra-herramientas')
    const [menu, hero, tools] = s.blocks
    expect(moveWithinZone(s, tools.id, 0, lookup)!.map((b) => b.id)).toEqual([tools.id, hero.id, menu.id])
    expect(moveWithinZone(s, menu.id, 1, lookup)!.map((b) => b.id)).toEqual([tools.id, hero.id, menu.id])
  })

  it('inserts content by zone index and fixed blocks at the end of their zone', () => {
    const s = screen('escritorio.barra-menu', 'web.hero', 'web.hero')
    const at1 = insertInZone(s.blocks, newBlock('comun.personalizado'), 1, lookup)
    expect(at1.map((b) => b.type)).toEqual(['escritorio.barra-menu', 'web.hero', 'comun.personalizado', 'web.hero'])
    const bar = insertInZone(s.blocks, newBlock('escritorio.barra-herramientas'), 0, lookup)
    expect(bar.map((b) => b.type)).toEqual(['escritorio.barra-menu', 'escritorio.barra-herramientas', 'web.hero', 'web.hero'])
    expect(insertInZone([], newBlock('web.hero'), undefined, lookup)).toHaveLength(1)
  })

  it('words each reason in Spanish', () => {
    expect(motivoText('ya-esta', 'barra de pestañas')).toBe('Ya hay una barra de pestañas en esta pantalla')
    expect(motivoText('ya-esta', 'panel lateral')).toBe('Ya hay un panel lateral en esta pantalla')
    expect(motivoText('limite', 'x')).toBe('Esta pantalla ya tiene 40 bloques')
    expect(motivoText('desconocido', 'X')).toContain('X')
  })
})
