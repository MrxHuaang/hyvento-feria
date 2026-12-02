import { describe, expect, it } from 'vitest'
import { applyAction, canRedo, canUndo, initHistory, redo, resetHistory, undo, type History } from './history'
import { newProject, parseProject } from './project'
import type { Action } from './reducer'
import type { DefSpec, Lookup } from './zones'

const defs: Record<string, DefSpec> = {
  'web.hero': { fields: [{ key: 'titulo', kind: 'texto', max: 80 }], defaults: () => ({ titulo: 'Hola' }) },
}
const lookup: Lookup = (t) => defs[t]

const start = (): History => initHistory(newProject('web', 'Feria'))
const sid = (h: History) => h.present.screens[0].id
const ids = (h: History) => h.present.screens[0].blocks.map((b) => b.id)
const act = (h: History, a: Action) => applyAction(h, a, lookup)
const valid = (h: History) => {
  for (const d of [...h.past, h.present, ...h.future]) expect(parseProject(d).ok).toBe(true)
}
/** Adds three blocks and returns the history and their ids. */
function withBlocks() {
  let h = start()
  for (let i = 0; i < 3; i++) h = act(h, { type: 'addBlock', screenId: sid(h), blockType: 'web.hero' }).history
  return { h, order: ids(h) }
}

describe('history', () => {
  it('undoes a removal back into its place and redo removes it again', () => {
    const { h, order } = withBlocks()
    const removed = act(h, { type: 'removeBlock', screenId: sid(h), id: order[1] }).history
    expect(ids(removed)).toEqual([order[0], order[2]])
    const back = undo(removed)
    expect(ids(back)).toEqual(order)
    expect(ids(redo(back))).toEqual([order[0], order[2]])
    valid(back)
  })

  it('clears the future after a new action following an undo', () => {
    const { h, order } = withBlocks()
    const u = undo(act(h, { type: 'removeBlock', screenId: sid(h), id: order[0] }).history)
    expect(canRedo(u)).toBe(true)
    const next = act(u, { type: 'rename', name: 'Otro' }).history
    expect(canRedo(next)).toBe(false)
    expect(next.future).toEqual([])
  })

  it('discards the oldest state on step 51', () => {
    let h = start()
    const first = h.present
    // Separate renames (a streak break between them), so each one is its own step.
    for (let i = 0; i < 51; i++) h = { ...act(h, { type: 'rename', name: `N${i}` }).history, lastKey: undefined }
    expect(h.past).toHaveLength(50)
    expect(h.past[0]).not.toBe(first)
    for (let i = 0; i < 50; i++) h = undo(h)
    expect(canUndo(h)).toBe(false)
    expect(h.present.name).toBe('N0')
    valid(h)
  })

  it('undoes a name typed letter by letter at once', () => {
    let h = start()
    const before = h.present.name
    for (const name of ['A', 'An', 'Ana']) h = act(h, { type: 'rename', name }).history
    expect(h.past).toHaveLength(1)
    expect(undo(h).present.name).toBe(before)
  })

  it('undoes ten keystrokes in one field at once', () => {
    const { h, order } = withBlocks()
    const before = h.present
    let k = h
    for (let i = 1; i <= 10; i++) k = act(k, { type: 'setProp', screenId: sid(k), id: order[0], key: 'titulo', value: 'x'.repeat(i) }).history
    expect(k.present.screens[0].blocks[0].props.titulo).toBe('x'.repeat(10))
    const u = undo(k)
    expect(u.present).toBe(before)
    valid(k)
  })

  it('another action breaks the streak', () => {
    const { h, order } = withBlocks()
    const set = (x: History, value: string) => act(x, { type: 'setProp', screenId: sid(x), id: order[0], key: 'titulo', value }).history
    let k = set(h, 'a')
    k = set(k, 'ab')
    k = act(k, { type: 'rename', name: 'Z' }).history
    k = set(k, 'abc')
    expect(k.past).toHaveLength(h.past.length + 3)
  })

  it('a no-op creates no step', () => {
    const h = start()
    const r = act(h, { type: 'removeBlock', screenId: sid(h), id: 'nope' })
    expect(r.history).toBe(h)
    expect(canUndo(r.history)).toBe(false)
  })

  it('resetHistory starts over with the loaded document', () => {
    const { h } = withBlocks()
    const doc = newProject('web', 'Servidor')
    const r = resetHistory(h, doc)
    expect(r.present).toBe(doc)
    expect(canUndo(r)).toBe(false)
    expect(canRedo(r)).toBe(false)
  })
})
