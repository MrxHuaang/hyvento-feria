// Shared contract for any ProjectRepository adapter. TEST CODE (imports vitest): production must not import it.
// Usage: repositoryContract('memoria', async () => ({ repo, other }))
//  - makeRepo runs once per case and must return repositories bound to a FRESH user (clean state).
//  - `other` is a repository bound to a different user; without it, the cross-user case is skipped.
import { describe, expect, it } from 'vitest'
import { newBlock, newProject } from '../domain/project'
import type { ProjectDoc } from '../domain/project'
import { ProjectError } from '../domain/repository'
import type { ProjectErrorCode, ProjectRepository } from '../domain/repository'

export interface ContractRepos { repo: ProjectRepository; other?: ProjectRepository }

const doc = (name = 'Proyecto'): ProjectDoc => newProject('web', name)

async function codeOf(p: Promise<unknown>): Promise<ProjectErrorCode | 'ok'> {
  try {
    await p
    return 'ok'
  } catch (e) {
    return e instanceof ProjectError ? e.code : 'desconocido'
  }
}

export function repositoryContract(label: string, makeRepo: () => Promise<ContractRepos>): void {
  describe(`contrato ProjectRepository: ${label}`, () => {
    it('create y get devuelven el mismo documento', async () => {
      const { repo } = await makeRepo()
      const d = doc('Uno')
      const created = await repo.create(d)
      expect(created.doc).toEqual(d)
      expect(created.whatsappAt).toBeNull()
      expect((await repo.get(created.id)).doc).toEqual(d)
    })

    it('list ordena por actualización descendente y no trae el documento', async () => {
      const { repo } = await makeRepo()
      const a = await repo.create(doc('A'))
      const b = await repo.create(doc('B'))
      await repo.save(a.id, doc('A2'), a.updatedAt)
      const list = await repo.list()
      expect(list.map((p) => p.id)).toEqual([a.id, b.id])
      expect(list[0]).not.toHaveProperty('doc')
      expect(list[0]).toMatchObject({ name: 'A2', platform: 'web', whatsappAt: null })
    })

    it('save con la base vigente devuelve un updatedAt distinto', async () => {
      const { repo } = await makeRepo()
      const p = await repo.create(doc())
      const next = await repo.save(p.id, doc('Nuevo'), p.updatedAt)
      expect(next).not.toBe(p.updatedAt)
      const got = await repo.get(p.id)
      expect(got.updatedAt).toBe(next)
      expect(got.doc.name).toBe('Nuevo')
    })

    it('save con una base antigua da conflicto y no cambia el documento', async () => {
      const { repo } = await makeRepo()
      const p = await repo.create(doc('Original'))
      await repo.save(p.id, doc('Segundo'), p.updatedAt)
      expect(await codeOf(repo.save(p.id, doc('Pisado'), p.updatedAt))).toBe('conflicto')
      expect((await repo.get(p.id)).doc.name).toBe('Segundo')
    })

    it('markWhatsapp no cambia updatedAt', async () => {
      const { repo } = await makeRepo()
      const p = await repo.create(doc())
      const at = await repo.markWhatsapp(p.id)
      const got = await repo.get(p.id)
      expect(got.updatedAt).toBe(p.updatedAt)
      expect(got.whatsappAt).toBe(at)
    })

    it('remove lo quita', async () => {
      const { repo } = await makeRepo()
      const p = await repo.create(doc())
      await repo.remove(p.id)
      expect(await repo.list()).toEqual([])
      expect(await codeOf(repo.get(p.id))).toBe('no-encontrado')
    })

    it('get de un id inexistente da no-encontrado', async () => {
      const { repo } = await makeRepo()
      expect(await codeOf(repo.get('00000000-0000-4000-8000-000000000000'))).toBe('no-encontrado')
    })

    it('get de un id de otro usuario da no-encontrado', async (ctx) => {
      const { repo, other } = await makeRepo()
      if (!other) return ctx.skip()
      const p = await other.create(doc())
      expect(await codeOf(repo.get(p.id))).toBe('no-encontrado')
    })

    it('el proyecto 21 da cupo', { timeout: 120_000 }, async () => {
      const { repo } = await makeRepo()
      for (let i = 0; i < 20; i++) await repo.create(doc(`P${i}`))
      expect(await codeOf(repo.create(doc('P20')))).toBe('cupo')
      expect(await repo.list()).toHaveLength(20)
    })

    it('un documento que no pasa parseProject da invalido', async () => {
      const { repo } = await makeRepo()
      expect(await codeOf(repo.create({ ...doc(), name: '' }))).toBe('invalido')
      const p = await repo.create(doc())
      expect(await codeOf(repo.save(p.id, { ...doc(), screens: [] }, p.updatedAt))).toBe('invalido')
    })

    it('un documento que no pasa fitsToSave da demasiado-grande', async () => {
      const { repo } = await makeRepo()
      const big = doc()
      const props = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`p${i}`, 'a'.repeat(600)]))
      big.screens[0].blocks = Array.from({ length: 40 }, () => newBlock('comun.texto', props))
      expect(await codeOf(repo.create(big))).toBe('demasiado-grande')
    })
  })
}
