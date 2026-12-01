import { describe, expect, it } from 'vitest'
import type { Block, Screen } from '../../projects/domain/project'
import type { DefSpec, Lookup, Zone } from '../../projects/domain/zones'
import { blkId, layId, libId, parseId, zoneId } from './ids'
import { dropSlots, resolveDrop } from './resolveDrop'

const zones: Record<string, Zone | undefined> = {
  texto: undefined, imagen: undefined, menu: 'superior', herramientas: 'superior', pie: 'inferior',
}
const lookup: Lookup = (t) => (t in zones ? ({ zone: zones[t], fields: [], defaults: () => ({}) } as DefSpec) : undefined)
const blk = (id: string, type: string): Block => ({ id, type, props: {} })
const scr = (...bs: Block[]): Screen => ({ id: 's', name: 'S', blocks: bs })
const four = scr(blk('a', 'texto'), blk('b', 'texto'), blk('c', 'texto'), blk('d', 'texto'))

describe('ids', () => {
  it('builds and parses', () => {
    expect(parseId(libId('x'))).toEqual({ kind: 'lib', value: 'x' })
    expect(parseId(blkId('b1'))).toEqual({ kind: 'blk', value: 'b1' })
    expect(parseId(layId('b1'))).toEqual({ kind: 'lay', value: 'b1' })
    expect(parseId(zoneId('inferior'))).toEqual({ kind: 'zone', value: 'inferior' })
    expect(parseId('nada')).toBeNull()
    expect(parseId('foo:x')).toBeNull()
    expect(parseId('blk:')).toBeNull()
  })
})

describe('resolveDrop: cards', () => {
  it('inserts before/after by half', () => {
    expect(resolveDrop('lib:texto', 'blk:c', 'antes', four, lookup)).toEqual({ kind: 'add', defId: 'texto', index: 2 })
    expect(resolveDrop('lib:texto', 'blk:c', 'despues', four, lookup)).toEqual({ kind: 'add', defId: 'texto', index: 3 })
  })
  it('empty canvas and zone add at the end', () => {
    expect(resolveDrop('lib:texto', 'zone:contenido', 'despues', scr(), lookup)).toEqual({ kind: 'add', defId: 'texto', index: 0 })
    expect(resolveDrop('lib:texto', 'zone:contenido', 'antes', four, lookup)).toEqual({ kind: 'add', defId: 'texto', index: 4 })
  })
  it('fixed-zone component goes to its zone wherever dropped', () => {
    const s = scr(blk('a', 'texto'), blk('f', 'pie'))
    expect(resolveDrop('lib:pie', 'blk:a', 'antes', scr(blk('a', 'texto')), lookup)).toEqual({ kind: 'add', defId: 'pie', index: 0 })
    expect(resolveDrop('lib:herramientas', 'blk:a', 'antes', s, lookup)).toEqual({ kind: 'add', defId: 'herramientas', index: 0 })
    expect(resolveDrop('lib:menu', 'zone:contenido', 'antes', scr(blk('h', 'herramientas')), lookup)).toEqual({ kind: 'add', defId: 'menu', index: 1 })
  })
  it('denies a second one of the same fixed type but not a different one', () => {
    expect(resolveDrop('lib:menu', 'blk:m', 'antes', scr(blk('m', 'menu')), lookup)).toBeNull()
    expect(resolveDrop('lib:herramientas', 'blk:m', 'antes', scr(blk('m', 'menu')), lookup)).toEqual({ kind: 'add', defId: 'herramientas', index: 1 })
  })
  it('content card over a block of another zone goes to the end of contenido', () => {
    const s = scr(blk('m', 'menu'), blk('a', 'texto'))
    expect(resolveDrop('lib:texto', 'blk:m', 'antes', s, lookup)).toEqual({ kind: 'add', defId: 'texto', index: 1 })
  })
  it('unknown card, card over card, missing target', () => {
    expect(resolveDrop('lib:nope', 'blk:a', 'antes', four, lookup)).toBeNull()
    expect(resolveDrop('lib:texto', 'lib:imagen', 'antes', four, lookup)).toBeNull()
    expect(resolveDrop('lib:texto', 'blk:zzz', 'antes', four, lookup)).toBeNull()
    expect(resolveDrop('lib:texto', null, 'antes', four, lookup)).toBeNull()
  })
})

describe('resolveDrop: moves', () => {
  it('uses the final index in the zone', () => {
    expect(resolveDrop('blk:a', 'blk:d', 'despues', four, lookup)).toEqual({ kind: 'move', id: 'a', index: 3 })
    expect(resolveDrop('blk:a', 'blk:d', 'antes', four, lookup)).toEqual({ kind: 'move', id: 'a', index: 2 })
    expect(resolveDrop('blk:d', 'blk:a', 'antes', four, lookup)).toEqual({ kind: 'move', id: 'd', index: 0 })
    expect(resolveDrop('blk:a', 'zone:contenido', 'antes', four, lookup)).toEqual({ kind: 'move', id: 'a', index: 3 })
  })
  it('lay resolves like blk', () => {
    expect(resolveDrop('lay:a', 'lay:d', 'despues', four, lookup)).toEqual(resolveDrop('blk:a', 'blk:d', 'despues', four, lookup))
    expect(resolveDrop('lay:a', 'blk:d', 'despues', four, lookup)).toEqual({ kind: 'move', id: 'a', index: 3 })
  })
  it('does not cross zones', () => {
    const s = scr(blk('m', 'menu'), blk('a', 'texto'))
    expect(resolveDrop('blk:a', 'blk:m', 'antes', s, lookup)).toBeNull()
    expect(resolveDrop('blk:a', 'zone:superior', 'antes', s, lookup)).toBeNull()
  })
  it('swaps two blocks of the top zone', () => {
    const s = scr(blk('m', 'menu'), blk('h', 'herramientas'))
    expect(resolveDrop('blk:m', 'blk:h', 'despues', s, lookup)).toEqual({ kind: 'move', id: 'm', index: 1 })
    expect(resolveDrop('blk:h', 'blk:m', 'antes', s, lookup)).toEqual({ kind: 'move', id: 'h', index: 0 })
  })
  it('self, outside and no-ops give null', () => {
    expect(resolveDrop('blk:b', 'blk:b', 'antes', four, lookup)).toBeNull()
    expect(resolveDrop('lay:b', 'blk:b', 'despues', four, lookup)).toBeNull()
    expect(resolveDrop('blk:b', null, 'antes', four, lookup)).toBeNull()
    expect(resolveDrop('blk:b', 'blk:a', 'despues', four, lookup)).toBeNull()
    expect(resolveDrop('zone:contenido', 'blk:a', 'antes', four, lookup)).toBeNull()
  })
})

describe('dropSlots', () => {
  it('empty canvas: only 0', () => expect(dropSlots('texto', scr(), lookup)).toEqual([{ index: 0 }]))
  it('three content blocks: four slots in order', () => {
    const s = scr(blk('a', 'texto'), blk('m', 'menu'), blk('b', 'texto'), blk('c', 'texto'))
    expect(dropSlots('imagen', s, lookup).map((x) => x.index)).toEqual([0, 1, 2, 3])
  })
  it('fixed zone: a single slot', () => {
    expect(dropSlots('menu', four, lookup)).toEqual([{ index: 0 }])
    expect(dropSlots('herramientas', scr(blk('m', 'menu')), lookup)).toEqual([{ index: 1 }])
  })
  it('empty when canAdd denies', () => {
    expect(dropSlots('menu', scr(blk('m', 'menu')), lookup)).toEqual([])
    expect(dropSlots('nope', four, lookup)).toEqual([])
  })
  it('every slot matches a resolveDrop result', () => {
    const s = scr(blk('a', 'texto'), blk('b', 'texto'))
    const reach = new Set<number>()
    for (const over of ['zone:contenido', 'blk:a', 'blk:b'])
      for (const h of ['antes', 'despues'] as const) {
        const d = resolveDrop('lib:imagen', over, h, s, lookup)
        if (d?.kind === 'add') reach.add(d.index)
      }
    expect(dropSlots('imagen', s, lookup).map((x) => x.index)).toEqual([...reach].sort())
  })
})
