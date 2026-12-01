import { StrictMode } from 'react'
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryProjects } from '../projects/data/memoryProjects'
import { newProject } from '../projects/domain/project'
import { ProjectError } from '../projects/domain/repository'
import type { ProjectRepository } from '../projects/domain/repository'
import { listDrafts, readDraft, recoverable } from './drafts'
import { useAutosave } from './useAutosave'
import type { AutosaveOptions } from './useAutosave'

const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

async function setup() {
  const userId = `u-${crypto.randomUUID()}`
  const repo = createMemoryProjects({ userId: () => userId })
  const p = await repo.create(newProject('web', 'Inicial'))
  const opts: AutosaveOptions = { userId, projectId: p.id, draftId: 'd1', doc: p.doc, baseUpdatedAt: p.updatedAt, repo }
  return { userId, repo, p, opts }
}

function mount(init: AutosaveOptions, strict = false) {
  let props = init
  const h = renderHook((o: AutosaveOptions) => useAutosave(o), { initialProps: props, wrapper: strict ? StrictMode : undefined })
  return {
    ...h,
    edit(name: string) {
      props = { ...props, doc: { ...props.doc, name } }
      h.rerender(props)
    },
    set(patch: Partial<AutosaveOptions>) {
      props = { ...props, ...patch }
      h.rerender(props)
    },
  }
}

function slow(repo: ProjectRepository, ms: number): ProjectRepository {
  return { ...repo, save: (id, doc, base) => new Promise((r) => setTimeout(r, ms)).then(() => repo.save(id, doc, base)) }
}

function flaky(repo: ProjectRepository) {
  const state = { fail: true }
  const wrapped: ProjectRepository = {
    ...repo,
    save: (id, doc, base) => (state.fail ? Promise.reject(new ProjectError('red')) : repo.save(id, doc, base)),
  }
  return { state, repo: wrapped }
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('useAutosave', () => {
  it('el documento inicial no cuenta como cambio, también en StrictMode', async () => {
    const { repo, opts } = await setup()
    const save = vi.spyOn(repo, 'save')
    const h = mount(opts, true)
    await tick(5000)
    expect(save).not.toHaveBeenCalled()
    expect(h.result.current.status).toBe('guardado')
    h.edit('Uno')
    await tick(1500)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('tres cambios en un segundo producen un solo save con el último documento', async () => {
    const { repo, p, opts, userId } = await setup()
    const save = vi.spyOn(repo, 'save')
    const h = mount(opts)
    h.edit('a')
    await tick(400)
    h.edit('b')
    await tick(400)
    h.edit('c')
    expect(h.result.current.status).toBe('pendiente')
    await tick(1499)
    expect(save).not.toHaveBeenCalled()
    await tick(1)
    expect(save).toHaveBeenCalledTimes(1)
    expect(save.mock.calls[0][1].name).toBe('c')
    expect(h.result.current.status).toBe('guardado')
    const server = await repo.get(p.id)
    expect(server.doc.name).toBe('c')
    expect(h.result.current.baseUpdatedAt).toBe(server.updatedAt)
    expect(readDraft(userId, p.id, 'd1')).toBeNull()
  })

  it('un cambio durante un guardado dispara otro al terminar, nunca dos a la vez', async () => {
    const { repo, p, opts } = await setup()
    const s = slow(repo, 3000)
    const save = vi.spyOn(s, 'save')
    const h = mount({ ...opts, repo: s })
    h.edit('a')
    await tick(1500)
    expect(h.result.current.status).toBe('guardando')
    h.edit('b')
    await tick(2999) // the timer for 'b' fired while 'a' was in flight
    expect(save).toHaveBeenCalledTimes(1)
    await tick(1) // 'a' lands
    await tick(3000) // 'b' lands
    expect(save).toHaveBeenCalledTimes(2)
    expect(save.mock.calls[1][1].name).toBe('b')
    expect(h.result.current.status).toBe('guardado')
    expect((await repo.get(p.id)).doc.name).toBe('b')
  })

  it('petición lenta y edición posterior: el borrador de la edición sigue hasta guardarse', async () => {
    const { repo, p, opts, userId } = await setup()
    const h = mount({ ...opts, repo: slow(repo, 1000) })
    h.edit('a')
    await tick(1600)
    h.edit('b')
    await tick(900) // 'a' confirmed; 'b' still debouncing
    const afterA = await repo.get(p.id)
    expect(afterA.doc.name).toBe('a')
    expect(h.result.current.status).toBe('pendiente')
    expect(readDraft(userId, p.id, 'd1')).toMatchObject({ doc: { name: 'b' }, baseUpdatedAt: afterA.updatedAt })
    await tick(1600)
    expect((await repo.get(p.id)).doc.name).toBe('b')
    expect(h.result.current.status).toBe('guardado')
    expect(readDraft(userId, p.id, 'd1')).toBeNull()
  })

  it('si save falla: error, el borrador sigue, reintento con espera creciente y manual', async () => {
    const { repo, p, opts, userId } = await setup()
    const f = flaky(repo)
    const save = vi.spyOn(f.repo, 'save')
    const h = mount({ ...opts, repo: f.repo })
    h.edit('a')
    await tick(1500)
    expect(h.result.current.status).toBe('error')
    expect(readDraft(userId, p.id, 'd1')?.doc.name).toBe('a')
    await tick(999)
    expect(save).toHaveBeenCalledTimes(1)
    await tick(1)
    expect(save).toHaveBeenCalledTimes(2)
    await tick(1999)
    expect(save).toHaveBeenCalledTimes(2)
    await tick(1)
    expect(save).toHaveBeenCalledTimes(3)
    f.state.fail = false
    await act(async () => h.result.current.retry())
    expect(h.result.current.status).toBe('guardado')
    expect(readDraft(userId, p.id, 'd1')).toBeNull()
    expect((await repo.get(p.id)).doc.name).toBe('a')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('la espera del reintento automático no pasa de 30 s y el reintento guarda', async () => {
    const { repo, opts } = await setup()
    const f = flaky(repo)
    const save = vi.spyOn(f.repo, 'save')
    const h = mount({ ...opts, repo: f.repo })
    h.edit('a')
    await tick(1500 + 1000 + 2000 + 4000 + 8000 + 16000) // six failures
    expect(save).toHaveBeenCalledTimes(6)
    await tick(30_000)
    expect(save).toHaveBeenCalledTimes(7)
    await tick(30_000)
    expect(save).toHaveBeenCalledTimes(8)
    f.state.fail = false
    await tick(30_000)
    expect(h.result.current.status).toBe('guardado')
  })

  it('flush() resuelve false si no se pudo guardar y true si sí', async () => {
    const { repo, opts } = await setup()
    const f = flaky(repo)
    const h = mount({ ...opts, repo: f.repo })
    h.edit('a')
    let ok: boolean | undefined
    await act(async () => { ok = await h.result.current.flush() })
    expect(ok).toBe(false)
    expect(h.result.current.status).toBe('error')
    f.state.fail = false
    await act(async () => { ok = await h.result.current.flush() })
    expect(ok).toBe(true)
    expect(h.result.current.status).toBe('guardado')
  })

  it('dos instancias: la segunda da conflicto, conserva su borrador y no reintenta; «mio» guarda', async () => {
    const { repo, p, opts, userId } = await setup()
    const save = vi.spyOn(repo, 'save')
    const a = mount({ ...opts, draftId: 'a' })
    const b = mount({ ...opts, draftId: 'b' })
    a.edit('de A')
    await tick(1500)
    b.edit('de B')
    await tick(1500)
    expect(a.result.current.status).toBe('guardado')
    expect(b.result.current.status).toBe('conflicto')
    expect(readDraft(userId, p.id, 'b')?.doc.name).toBe('de B')
    await tick(120_000)
    expect(save).toHaveBeenCalledTimes(2)
    expect(vi.getTimerCount()).toBe(0)
    await act(async () => { await b.result.current.resolveConflict('mio') })
    expect(b.result.current.status).toBe('guardado')
    const server = await repo.get(p.id)
    expect(server.doc.name).toBe('de B')
    expect(b.result.current.baseUpdatedAt).toBe(server.updatedAt)
    expect(readDraft(userId, p.id, 'b')).toBeNull()
  })

  it('«servidor» borra el borrador y devuelve el documento de la primera', async () => {
    const { repo, p, opts, userId } = await setup()
    const save = vi.spyOn(repo, 'save')
    const a = mount({ ...opts, draftId: 'a' })
    const b = mount({ ...opts, draftId: 'b' })
    a.edit('de A')
    await tick(1500)
    b.edit('de B')
    await tick(1500)
    let got: Awaited<ReturnType<typeof b.result.current.resolveConflict>> = null
    await act(async () => { got = await b.result.current.resolveConflict('servidor') })
    expect(got!.doc.name).toBe('de A')
    expect(readDraft(userId, p.id, 'b')).toBeNull()
    expect(b.result.current.status).toBe('guardado')
    expect(b.result.current.baseUpdatedAt).toBe(got!.updatedAt)
    b.set({ doc: got!.doc }) // the editor loads it: not an edit
    await tick(5000)
    expect(save).toHaveBeenCalledTimes(2)
  })

  it('§16.3: el guardado tardío de A no toca el borrador de B, que lo recupera tras conflicto y recarga', async () => {
    const { repo, p, opts, userId } = await setup()
    const a = mount({ ...opts, draftId: 'a', repo: slow(repo, 3000) })
    const b = mount({ ...opts, draftId: 'b' })
    a.edit('de A')
    await tick(3500)
    b.edit('de B')
    const before = localStorage.getItem(`borrador:${userId}:${p.id}:b`)
    await tick(1000) // A lands at 4500 ms
    expect(a.result.current.status).toBe('guardado')
    expect(readDraft(userId, p.id, 'a')).toBeNull()
    expect(localStorage.getItem(`borrador:${userId}:${p.id}:b`)).toBe(before)
    await tick(500)
    expect(b.result.current.status).toBe('conflicto')
    b.unmount() // reload
    a.unmount()
    const drafts = listDrafts(userId, p.id)
    expect(drafts.map((d) => [d.draftId, d.doc.name])).toEqual([['b', 'de B']])
    expect(recoverable(drafts[0], (await repo.get(p.id)).updatedAt)).toBe('distinta')
  })

  it('al desmontar con cambios: sin temporizadores, borrador intacto y un único último save', async () => {
    const { repo, p, opts, userId } = await setup()
    const f = flaky(repo)
    const save = vi.spyOn(f.repo, 'save')
    const h = mount({ ...opts, repo: f.repo })
    h.edit('a')
    await tick(1500) // fails, retry scheduled
    h.edit('b')
    await tick(500)
    h.unmount()
    expect(vi.getTimerCount()).toBe(0)
    expect(save).toHaveBeenCalledTimes(2)
    expect(save.mock.calls[1][1].name).toBe('b')
    await tick(60_000)
    expect(save).toHaveBeenCalledTimes(2)
    expect(readDraft(userId, p.id, 'd1')?.doc.name).toBe('b') // the last save failed
  })

  it('el último save confirmado limpia el borrador; en conflicto no se lanza', async () => {
    const { repo, p, opts, userId } = await setup()
    const save = vi.spyOn(repo, 'save')
    const h = mount(opts)
    h.edit('a')
    h.unmount()
    expect(save).toHaveBeenCalledTimes(1)
    expect(readDraft(userId, p.id, 'd1')?.doc.name).toBe('a')
    await tick(0)
    expect((await repo.get(p.id)).doc.name).toBe('a')
    expect(readDraft(userId, p.id, 'd1')).toBeNull()

    const stale = mount({ ...opts, draftId: 'x' })
    stale.edit('viejo')
    await tick(1500)
    expect(stale.result.current.status).toBe('conflicto')
    stale.unmount()
    expect(save).toHaveBeenCalledTimes(2)
    expect(readDraft(userId, p.id, 'x')?.doc.name).toBe('viejo')
  })

  it('cambio de cuenta: un último save, sin temporizadores, y el borrador no pasa al otro usuario', async () => {
    const { repo, p, opts, userId } = await setup()
    const save = vi.spyOn(repo, 'save')
    const h = mount(opts)
    h.edit('a')
    await tick(500)
    h.set({ userId: 'otro' })
    expect(save).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
    expect(readDraft(userId, p.id, 'd1')?.doc.name).toBe('a')
    expect(listDrafts('otro', p.id)).toEqual([])
    expect(h.result.current.status).toBe('guardado')
    await tick(0)
  })

  it('si el borrador no se puede escribir expone sinRespaldo y el guardado sigue', async () => {
    const { repo, p, opts } = await setup()
    const real = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if (k.startsWith('borrador:')) throw new DOMException('lleno', 'QuotaExceededError')
      real.call(this, k, v)
    })
    const h = mount(opts)
    h.edit('a')
    expect(h.result.current.sinRespaldo).toBe(true)
    await tick(1500)
    expect(h.result.current.status).toBe('guardado')
    expect((await repo.get(p.id)).doc.name).toBe('a')
  })
})
