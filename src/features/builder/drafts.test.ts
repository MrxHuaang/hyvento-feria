import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { newProject } from '../projects/domain/project'
import { listDrafts, readDraft, recoverable, removeDraft, writeDraft } from './drafts'

const doc = newProject('web', 'Borrador')

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('drafts', () => {
  it('escribe y lee el borrador con su base y la hora de guardado', () => {
    expect(writeDraft('u1', 'p1', 'd1', { doc, baseUpdatedAt: 'v1' })).toBe(true)
    const d = readDraft('u1', 'p1', 'd1')
    expect(d).toMatchObject({ doc, baseUpdatedAt: 'v1' })
    expect(typeof d?.savedAt).toBe('string')
    expect(localStorage.getItem('borrador:u1:p1:d1')).not.toBeNull()
  })

  it('con setItem lanzando QuotaExceededError, escribir devuelve false sin excepción', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('lleno', 'QuotaExceededError')
    })
    expect(writeDraft('u1', 'p1', 'd1', { doc, baseUpdatedAt: 'v1' })).toBe(false)
  })

  it('borrar con almacenamiento bloqueado devuelve false sin excepción', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError')
    })
    expect(removeDraft('u1', 'p1', 'd1')).toBe(false)
  })

  it('un borrador corrupto se descarta', () => {
    for (const bad of ['{no es json', 'null', '{"doc":{},"baseUpdatedAt":"v1","savedAt":"x"}', JSON.stringify({ doc, savedAt: 'x' })]) {
      localStorage.setItem('borrador:u1:p1:d1', bad)
      expect(readDraft('u1', 'p1', 'd1')).toBeNull()
      expect(localStorage.getItem('borrador:u1:p1:d1')).toBeNull()
    }
  })

  it('listDrafts devuelve solo los de ese usuario y proyecto, sin los corruptos', () => {
    writeDraft('u1', 'p1', 'a', { doc, baseUpdatedAt: 'v1' })
    writeDraft('u1', 'p1', 'b', { doc, baseUpdatedAt: 'v2' })
    writeDraft('u2', 'p1', 'c', { doc, baseUpdatedAt: 'v1' })
    writeDraft('u1', 'p2', 'd', { doc, baseUpdatedAt: 'v1' })
    localStorage.setItem('borrador:u1:p1:e', '{roto')
    expect(listDrafts('u1', 'p1').map((d) => d.draftId).sort()).toEqual(['a', 'b'])
    expect(listDrafts('u2', 'p1').map((d) => d.draftId)).toEqual(['c'])
    expect(localStorage.getItem('borrador:u1:p1:e')).toBeNull()
  })

  it('recoverable distingue base igual y base distinta de la del servidor', () => {
    writeDraft('u1', 'p1', 'd1', { doc, baseUpdatedAt: 'v1' })
    const d = readDraft('u1', 'p1', 'd1')!
    expect(recoverable(d, 'v1')).toBe('igual')
    expect(recoverable(d, 'v2')).toBe('distinta')
  })
})
