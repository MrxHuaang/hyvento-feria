// Needs `npm run db:start` (real Supabase) and Mailpit. Runs with `npm run test:int`.
import { describe, expect, it, vi } from 'vitest'
import { newBlock, newProject } from '../domain/project'
import { ProjectError } from '../domain/repository'
import { confirmedUser, freshClient, PASSWORD } from '../../../test/int/users'
import { repositoryContract } from './contract'
import { createSupabaseProjects, toProjectError } from './supabaseProjects'

repositoryContract('supabase', async () => {
  const [a, b] = await Promise.all([confirmedUser('p-a'), confirmedUser('p-b')])
  return { repo: createSupabaseProjects(a.client), other: createSupabaseProjects(b.client) }
})

const doc = (name = 'Proyecto') => newProject('web', name)
const codeOf = async (p: Promise<unknown>) => {
  try {
    await p
    return 'ok'
  } catch (e) {
    return e instanceof ProjectError ? e.code : 'otro'
  }
}

describe('supabase adapter details', () => {
  it('list does not fetch content', async () => {
    const { client } = await confirmedUser('p-list')
    await createSupabaseProjects(client).create(doc())
    const spy = vi.spyOn(globalThis, 'fetch')
    await createSupabaseProjects(client).list()
    const url = new URL(String(spy.mock.calls[0][0] instanceof Request ? (spy.mock.calls[0][0] as Request).url : spy.mock.calls[0][0]))
    spy.mockRestore()
    expect(url.searchParams.get('select')).toBe('id,name,platform,whatsapp_at,created_at,updated_at')
  })

  it('markWhatsapp stamps the server time and keeps updatedAt', async () => {
    const { client } = await confirmedUser('p-wa')
    const repo = createSupabaseProjects(client)
    const p = await repo.create(doc())
    const before = Date.now()
    const at = await repo.markWhatsapp(p.id)
    const got = await repo.get(p.id)
    expect(got.updatedAt).toBe(p.updatedAt)
    expect(got.whatsappAt).toBe(at)
    expect(Math.abs(new Date(at).getTime() - before)).toBeLessThan(60_000)
  })

  it('two clients of one user: stale base conflicts without touching the row, current base saves', async () => {
    const { client, email } = await confirmedUser('p-two')
    const second = freshClient()
    const { error } = await second.auth.signInWithPassword({ email, password: PASSWORD })
    expect(error).toBeNull()
    const A = createSupabaseProjects(client)
    const B = createSupabaseProjects(second)
    const p = await A.create(doc('Base'))
    const aNext = await A.save(p.id, doc('De A'), p.updatedAt)
    expect(await codeOf(B.save(p.id, doc('De B'), p.updatedAt))).toBe('conflicto')
    const got = await B.get(p.id)
    expect(got.doc.name).toBe('De A')
    expect(got.updatedAt).toBe(aNext)
    const bNext = await B.save(p.id, doc('De B'), got.updatedAt)
    expect((await A.get(p.id)).updatedAt).toBe(bNext)
  })

  it('save on a missing row is no-encontrado, not conflicto', async () => {
    const { client } = await confirmedUser('p-miss')
    const repo = createSupabaseProjects(client)
    expect(await codeOf(repo.save('00000000-0000-4000-8000-000000000000', doc(), '2026-01-01T00:00:00+00:00'))).toBe('no-encontrado')
  })

  it('an oversized document is demasiado-grande without touching the network', async () => {
    const client = freshClient()
    const spy = vi.spyOn(client, 'from')
    const big = doc()
    const props = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [`p${i}`, 'a'.repeat(600)]))
    big.screens[0].blocks = Array.from({ length: 40 }, () => newBlock('comun.texto', props))
    const repo = createSupabaseProjects(client)
    expect(await codeOf(repo.create(big))).toBe('demasiado-grande')
    expect(await codeOf(repo.save('00000000-0000-4000-8000-000000000000', big, 'x'))).toBe('demasiado-grande')
    expect(spy).not.toHaveBeenCalled()
  })

  it('translates the real errors the API returns for rejected documents', async () => {
    const { client } = await confirmedUser('p-err')
    const bad = (content: unknown) => client.from('projects').insert({ content }).select('id').single()
    const check = await bad({ ...doc(), name: '' })
    expect(check.error?.code).toBe('23514')
    expect(toProjectError(check.error).code).toBe('invalido')
    const nul = await bad(null)
    expect(nul.error?.code).toBe('23502')
    expect(toProjectError(nul.error).code).toBe('invalido')
    const nulChar = await bad({ ...doc(), name: 'a\u0000b' })
    expect(toProjectError(nulChar.error).code).toBe('invalido')
  })

  it('translates the quota and network errors', () => {
    expect(toProjectError({ code: 'P0020', message: 'project quota reached' }).code).toBe('cupo')
    expect(toProjectError({ code: 'PGRST116' }).code).toBe('no-encontrado')
    expect(toProjectError({ code: '', message: 'TypeError: fetch failed' }).code).toBe('red')
    expect(toProjectError(new TypeError('Failed to fetch')).code).toBe('red')
    expect(toProjectError({ code: '42501', message: 'denied' }).code).toBe('desconocido')
  })
})
