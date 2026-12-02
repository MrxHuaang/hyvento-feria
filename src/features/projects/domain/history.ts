// Pure undo/redo around the document reducer (plan.md §10.3 B7). No React, no DOM.
import type { ProjectDoc } from './project'
import { reduce, type Action, type Result } from './reducer'
import type { Lookup } from './zones'

export const MAX_PAST = 50

export interface History {
  past: ProjectDoc[]
  present: ProjectDoc
  future: ProjectDoc[]
  /** Key of the field being typed in; consecutive setProp with the same key share one undo step. */
  lastKey?: string
}

export const initHistory = (doc: ProjectDoc): History => ({ past: [], present: doc, future: [] })

/** Loading a document from outside (recovered draft, server version) restarts the history:
 *  it is not an undoable step and older states no longer belong to it. */
export const resetHistory = (_h: History, doc: ProjectDoc): History => initHistory(doc)

export const canUndo = (h: History): boolean => h.past.length > 0
export const canRedo = (h: History): boolean => h.future.length > 0

const coalesceKey = (a: Action): string | undefined =>
  a.type === 'setProp'
    ? `${a.screenId}\u0000${a.id}\u0000${a.key}`
    : a.type === 'rename'
      ? 'rename'
      : a.type === 'renameScreen'
        ? `renameScreen\u0000${a.id}`
        : undefined

/** Runs the reducer; a no-op (same reference or equal content) creates no step and keeps the streak. */
export function applyAction(h: History, action: Action, lookup: Lookup): { history: History; result: Result } {
  const result = reduce(h.present, action, lookup)
  if (result.doc === h.present || JSON.stringify(result.doc) === JSON.stringify(h.present)) return { history: h, result }
  const key = coalesceKey(action)
  if (key !== undefined && key === h.lastKey && h.past.length > 0) {
    return { history: { ...h, present: result.doc, future: [] }, result }
  }
  const past = [...h.past, h.present].slice(-MAX_PAST)
  return { history: { past, present: result.doc, future: [], lastKey: key }, result }
}

export function undo(h: History): History {
  if (!canUndo(h)) return h
  return { past: h.past.slice(0, -1), present: h.past[h.past.length - 1], future: [h.present, ...h.future] }
}

export function redo(h: History): History {
  if (!canRedo(h)) return h
  return { past: [...h.past, h.present].slice(-MAX_PAST), present: h.future[0], future: h.future.slice(1) }
}
