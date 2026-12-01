import { describe, expect, it } from 'vitest'
import { newProject } from '../domain/project'
import { repositoryContract } from './contract'
import { createMemoryProjects } from './memoryProjects'

const fresh = () => `u-${crypto.randomUUID()}`

repositoryContract('memoria', async () => {
  const a = fresh()
  const b = fresh()
  return {
    repo: createMemoryProjects({ userId: () => a }),
    other: createMemoryProjects({ userId: () => b }),
  }
})

describe('memoryProjects', () => {
  it('un dato corrupto en el almacenamiento da error de proyecto, no excepción cruda', async () => {
    const u = fresh()
    const repo = createMemoryProjects({ userId: () => u })
    for (const bad of ['{no es json', '{"a":1}', '[{"id":"x","doc":{}}]']) {
      sessionStorage.setItem(`proyectos:${u}`, bad)
      await expect(repo.list()).rejects.toMatchObject({ name: 'ProjectError', code: 'desconocido' })
    }
  })

  it('al cambiar el usuario, la lista es la de ese usuario', async () => {
    let user = fresh()
    const first = user
    const repo = createMemoryProjects({ userId: () => user })
    await repo.create(newProject('web', 'De uno'))
    user = fresh()
    expect(await repo.list()).toEqual([])
    user = first
    expect((await repo.list()).map((p) => p.name)).toEqual(['De uno'])
  })

  it('sin usuario da error de proyecto', async () => {
    const repo = createMemoryProjects({ userId: () => null })
    await expect(repo.list()).rejects.toMatchObject({ code: 'desconocido' })
  })
})
