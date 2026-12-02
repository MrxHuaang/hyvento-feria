import { describe, expect, it } from 'vitest'
import { LIMITS, docBytes, fitsToSave, newBlock, newId, newProject, parseProject, type ProjectDoc } from './project'
import { normalizeDoc, normalizeProps, reduce, type Action } from './reducer'
import type { DefSpec, Lookup } from './zones'

const defs: Record<string, DefSpec> = {
  'escritorio.barra-menu': { zone: 'superior', fields: [{ key: 'titulo', kind: 'texto' }], defaults: ({ projectName }) => ({ titulo: projectName }) },
  'escritorio.barra-herramientas': { zone: 'superior', fields: [], defaults: () => ({}) },
  'movil.barra-pestanas': { zone: 'inferior', fields: [], defaults: () => ({}) },
  'web.hero': {
    fields: [
      { key: 'titulo', kind: 'texto', max: 10 },
      { key: 'texto', kind: 'parrafo' },
      { key: 'estilo', kind: 'opcion', options: [['a', 'A'], ['b', 'B']] },
    ],
    defaults: () => ({ titulo: 'Hola', texto: 'Texto', estilo: 'b' }),
  },
  'comun.personalizado': {
    fields: [{ key: 'titulo', kind: 'texto', max: 80 }, { key: 'descripcion', kind: 'parrafo' }],
    defaults: () => ({ titulo: '', descripcion: '' }),
  },
}
const lookup: Lookup = (t) => defs[t]

const deepFreeze = <T>(o: T): T => {
  if (o && typeof o === 'object') { Object.values(o).forEach(deepFreeze); Object.freeze(o) }
  return o
}
const base = () => newProject('web', 'Feria')
const sid = (d: ProjectDoc) => d.screens[0].id
const types = (d: ProjectDoc) => d.screens[0].blocks.map((b) => b.type)
/** Applies an action to a frozen doc and checks the result parses. */
function run(doc: ProjectDoc, a: Action) {
  const r = reduce(deepFreeze(doc), a, lookup)
  expect(parseProject(r.doc).ok).toBe(true)
  return r
}
const add = (doc: ProjectDoc, blockType: string, index?: number) => run(doc, { type: 'addBlock', screenId: sid(doc), blockType, index })

describe('reduce: blocks', () => {
  it('adds with defaults, reports the id, and fixed zones go to the end of their zone', () => {
    let { doc } = add(base(), 'web.hero')
    expect(doc.screens[0].blocks[0].props).toEqual({ titulo: 'Hola', texto: 'Texto', estilo: 'b' })
    const r = add(doc, 'escritorio.barra-menu')
    expect(r.doc.screens[0].blocks.at(-1)!.id).toBe(r.id)
    expect(r.doc.screens[0].blocks.at(-1)!.props.titulo).toBe('Feria')
    doc = add(r.doc, 'escritorio.barra-herramientas').doc
    expect(types(doc)).toEqual(['web.hero', 'escritorio.barra-menu', 'escritorio.barra-herramientas'])
  })

  it('inserts content at an index inside the zone', () => {
    let doc = add(add(base(), 'web.hero').doc, 'web.hero').doc
    doc = add(doc, 'comun.personalizado', 1).doc
    expect(types(doc)).toEqual(['web.hero', 'comun.personalizado', 'web.hero'])
  })

  it('reports the reason when it does not fit', () => {
    const doc = add(base(), 'movil.barra-pestanas').doc
    const dup = reduce(doc, { type: 'addBlock', screenId: sid(doc), blockType: 'movil.barra-pestanas' }, lookup)
    expect(dup).toEqual({ doc, motivo: 'ya-esta' })
    expect(reduce(doc, { type: 'addBlock', screenId: sid(doc), blockType: 'x.retirado' }, lookup).motivo).toBe('desconocido')
  })

  it('does not add block 41', () => {
    const d = base()
    d.screens[0].blocks = Array.from({ length: LIMITS.blocks.max }, () => newBlock('web.hero'))
    const r = run(d, { type: 'addBlock', screenId: sid(d), blockType: 'web.hero' })
    expect(r.motivo).toBe('limite')
    expect(r.doc.screens[0].blocks).toHaveLength(40)
  })

  it('moves inside the zone; out of range changes nothing', () => {
    let doc = add(add(add(base(), 'web.hero').doc, 'comun.personalizado').doc, 'escritorio.barra-menu').doc
    const [hero, custom] = doc.screens[0].blocks
    const moved = run(doc, { type: 'moveBlock', screenId: sid(doc), id: hero.id, index: 1 }).doc
    expect(moved.screens[0].blocks.map((b) => b.id)).toEqual([custom.id, hero.id, doc.screens[0].blocks[2].id])
    for (const index of [2, -1, 99, 0.5]) {
      expect(run(doc, { type: 'moveBlock', screenId: sid(doc), id: hero.id, index }).doc).toBe(doc)
    }
    doc = moved
    expect(run(doc, { type: 'moveBlock', screenId: 'no', id: hero.id, index: 0 }).doc).toBe(doc)
  })

  it('removes, toggles hidden and ignores unknown ids', () => {
    const doc = add(add(base(), 'web.hero').doc, 'web.hero').doc
    const [a, b] = doc.screens[0].blocks
    expect(run(doc, { type: 'removeBlock', screenId: sid(doc), id: a.id }).doc.screens[0].blocks.map((x) => x.id)).toEqual([b.id])
    expect(run(doc, { type: 'removeBlock', screenId: sid(doc), id: 'nope' }).doc).toBe(doc)
    const hidden = run(doc, { type: 'toggleHidden', screenId: sid(doc), id: a.id }).doc
    expect(hidden.screens[0].blocks[0].hidden).toBe(true)
    expect('hidden' in run(hidden, { type: 'toggleHidden', screenId: sid(doc), id: a.id }).doc.screens[0].blocks[0]).toBe(false)
  })

  it('duplicates content right after, with a new id; not fixed zones; respects the limit', () => {
    const doc = add(add(add(base(), 'web.hero').doc, 'web.hero').doc, 'escritorio.barra-menu').doc
    const [a, b, bar] = doc.screens[0].blocks
    const r = run(doc, { type: 'duplicateBlock', screenId: sid(doc), id: a.id })
    const got = r.doc.screens[0].blocks
    expect(got.map((x) => x.id)).toEqual([a.id, r.id, b.id, bar.id])
    expect(got[1].props).toEqual(a.props)
    expect(got[1].props).not.toBe(a.props)
    expect(run(doc, { type: 'duplicateBlock', screenId: sid(doc), id: bar.id })).toEqual({ doc, motivo: 'ya-esta' })
    const full = base()
    full.screens[0].blocks = Array.from({ length: 40 }, () => newBlock('web.hero'))
    expect(run(full, { type: 'duplicateBlock', screenId: sid(full), id: full.screens[0].blocks[0].id }).motivo).toBe('limite')
  })

  it('setProp normalizes: code-point clip, undeclared keys, bad option, U+0000', () => {
    const doc = add(base(), 'web.hero').doc
    const id = doc.screens[0].blocks[0].id
    const set = (key: string, value: string) => run(doc, { type: 'setProp', screenId: sid(doc), id, key, value })
    expect(set('titulo', '😀'.repeat(20)).doc.screens[0].blocks[0].props.titulo).toBe('😀'.repeat(10))
    expect(set('titulo', 'a\u0000b').doc.screens[0].blocks[0].props.titulo).toBe('ab')
    expect(set('estilo', 'zzz').doc.screens[0].blocks[0].props.estilo).toBe('b')
    expect(set('estilo', 'a').doc.screens[0].blocks[0].props.estilo).toBe('a')
    expect(set('otra', 'x').doc).toBe(doc)
  })
})

describe('reduce: project and screens', () => {
  it('rename clips to 80, cleans, and ignores empty', () => {
    const doc = base()
    expect(run(doc, { type: 'rename', name: '😀'.repeat(100) }).doc.name).toBe('😀'.repeat(80))
    expect(run(doc, { type: 'rename', name: 'a\u0000b' }).doc.name).toBe('ab')
    expect(run(doc, { type: 'rename', name: '   ' }).doc).toBe(doc)
  })

  it('palette keeps only valid lowercase hex; font and radius ignore invalid values', () => {
    const doc = base()
    const p = run(doc, { type: 'setPalette', palette: { primario: '#112233', acento: '#ABCDEF', fondo: 'rojo' } }).doc.palette
    expect(p).toEqual({ ...doc.palette, primario: '#112233' })
    expect(run(doc, { type: 'setFont', font: 'cartel' }).doc.font).toBe('cartel')
    expect(run(doc, { type: 'setFont', font: 'nope' as never }).doc).toBe(doc)
    expect(run(doc, { type: 'setRadius', radius: 'recto' }).doc.radius).toBe('recto')
    expect(run(doc, { type: 'setRadius', radius: 'nope' as never }).doc).toBe(doc)
  })

  it('adds screens (default name, max 8), renames, removes (never the last) and moves', () => {
    let doc = base()
    const r = run(doc, { type: 'addScreen' })
    expect(r.doc.screens[1]).toEqual({ id: r.id, name: 'Pantalla 2', blocks: [] })
    expect(run(doc, { type: 'addScreen', name: 'Contacto' }).doc.screens[1].name).toBe('Contacto')
    for (let i = 0; i < 7; i++) doc = run(doc, { type: 'addScreen' }).doc
    expect(doc.screens).toHaveLength(8)
    expect(run(doc, { type: 'addScreen' }).doc).toBe(doc)

    const [s0, s1] = doc.screens
    expect(run(doc, { type: 'renameScreen', id: s1.id, name: 'Nueva' }).doc.screens[1].name).toBe('Nueva')
    expect(run(doc, { type: 'renameScreen', id: s1.id, name: ' ' }).doc).toBe(doc)
    expect(run(doc, { type: 'moveScreen', id: s0.id, index: 3 }).doc.screens[3].id).toBe(s0.id)
    expect(run(doc, { type: 'moveScreen', id: s0.id, index: 8 }).doc).toBe(doc)
    expect(run(doc, { type: 'removeScreen', id: s1.id }).doc.screens).toHaveLength(7)

    const one = base()
    expect(run(one, { type: 'removeScreen', id: sid(one) }).doc).toBe(one)
  })

  it('never mutates its input', () => {
    const doc = deepFreeze(base())
    expect(() => reduce(doc, { type: 'addBlock', screenId: sid(doc), blockType: 'web.hero' }, lookup)).not.toThrow()
    expect(() => reduce(doc, { type: 'addScreen' }, lookup)).not.toThrow()
  })
})

describe('normalization', () => {
  const ctx = { projectName: 'Feria' }
  it('fixes unknown options, drops undeclared keys, fills missing ones, clips and cleans', () => {
    const got = normalizeProps('web.hero', { estilo: 'zzz', extra: 'x', titulo: `a\u0000${'😀'.repeat(30)}` }, lookup, ctx)
    expect(got).toEqual({ titulo: `a${'😀'.repeat(9)}`, texto: 'Texto', estilo: 'b' })
  })

  it('clips a paragraph at 600 and a text at its field max by code points', () => {
    expect(normalizeProps('web.hero', { texto: '😀'.repeat(700) }, lookup, ctx).texto).toBe('😀'.repeat(600))
    expect(normalizeProps('escritorio.barra-menu', { titulo: '😀'.repeat(200) }, lookup, ctx).titulo).toBe('😀'.repeat(120))
  })

  it('leaves a retired type intact', () => {
    const props = { cualquier: 'cosa' }
    expect(normalizeProps('x.retirado', props, lookup, ctx)).toBe(props)
  })

  it('normalizeDoc is idempotent and its result parses', () => {
    const doc = base()
    doc.screens[0].blocks = [
      { ...newBlock('web.hero', { estilo: 'zzz', titulo: '😀'.repeat(50), extra: 'x' }), hidden: true },
      newBlock('x.retirado', { raro: 'valor' }),
    ]
    const once = normalizeDoc(deepFreeze(doc), lookup)
    expect(normalizeDoc(once, lookup)).toEqual(once)
    expect(once.screens[0].blocks[0].hidden).toBe(true)
    expect(once.screens[0].blocks[0].props).toEqual({ titulo: '😀'.repeat(10), texto: 'Texto', estilo: 'b' })
    expect(once.screens[0].blocks[1]).toEqual(doc.screens[0].blocks[1])
    expect(parseProject(once).ok).toBe(true)
  })
  it('keeps an absent implicit field absent: a project at the save limit opens and saves an edit of the same size', () => {
    const withStyle: Lookup = (t) =>
      t === 'movil.barra-pestanas'
        ? {
            zone: 'inferior',
            fields: [{ key: 'cantidad', kind: 'opcion', options: [['4', '4'], ['5', '5']] }, { key: 'estilo', kind: 'opcion', options: [['clasica', 'C'], ['flotante', 'F']], implicit: true }],
            defaults: () => ({ cantidad: '4', estilo: 'clasica' }),
          }
        : lookup(t)
    const doc = newProject('movil', 'Feria')
    doc.screens = Array.from({ length: 8 }, (_, i) => ({
      id: newId(),
      name: `Pantalla ${i + 1}`,
      blocks: [newBlock('movil.barra-pestanas', { cantidad: '5' })],
    }))
    // fill with custom blocks until the limit is passed, then trim the last one to land exactly on it
    let last = newBlock('comun.personalizado')
    for (let i = 0; docBytes(doc) <= LIMITS.saveBytes; i++) {
      last = newBlock('comun.personalizado', { titulo: 'Bloque', descripcion: 'a'.repeat(600) })
      doc.screens[i % 8].blocks.push(last)
    }
    last.props.descripcion = 'a'.repeat(600 - (docBytes(doc) - LIMITS.saveBytes))
    expect(docBytes(doc)).toBe(LIMITS.saveBytes)

    const opened = normalizeDoc(deepFreeze(doc), withStyle)
    expect(opened.screens[0].blocks[0].props).toEqual({ cantidad: '5' })
    expect(docBytes(opened)).toBe(LIMITS.saveBytes)
    const edited = reduce(opened, { type: 'rename', name: 'Ferio' }, withStyle).doc
    expect(edited.name).toBe('Ferio')
    expect(fitsToSave(edited)).toBe(true)
    // choosing the style writes it; an invalid one is normalized to the default
    const styled = reduce(edited, { type: 'setProp', screenId: edited.screens[0].id, id: edited.screens[0].blocks[0].id, key: 'estilo', value: 'flotante' }, withStyle).doc
    expect(styled.screens[0].blocks[0].props).toEqual({ cantidad: '5', estilo: 'flotante' })
    expect(normalizeProps('movil.barra-pestanas', { cantidad: '4', estilo: 'zzz' }, withStyle, ctx)).toEqual({ cantidad: '4', estilo: 'clasica' })
  })
})
