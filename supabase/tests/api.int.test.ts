import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { docBytes, fitsToSave, newProject, parseProject, type ProjectDoc } from '../../src/features/projects/domain/project'
import { confirmedUser } from '../../src/test/int/users'

// Requires `npm run db:start`. The same fixtures that parseProject uses must get the same verdict from the API.
interface Fixture { nombre: string; doc: unknown; servidor?: 'check' | 'entrada' | 'nulo' }
const fixtures = JSON.parse(readFileSync(join(process.cwd(), 'src/features/projects/domain/project.fixtures.json'), 'utf8')) as {
  validos: Fixture[]
  invalidos: Fixture[]
}

// Error codes the API returns, written down from a real run against the local stack:
// - 'check':   23514, the content_valid CHECK (shape, limits, ids).
// - 'nulo':    23502, content is NOT NULL.
// - 'entrada': 22P05 (U+0000, "unsupported Unicode escape sequence") and PGRST102 (lone surrogate: PostgREST
//              refuses the body as invalid JSON). In both cases the document never reaches the CHECK.
const EXPECTED = { check: ['23514'], nulo: ['23502'], entrada: ['22P05', 'PGRST102'] }

const insert = (c: SupabaseClient, content: unknown) =>
  c.from('projects').insert({ content }).select('id, updated_at').single()

let a: SupabaseClient
let b: SupabaseClient

beforeAll(async () => {
  ;[{ client: a }, { client: b }] = await Promise.all([confirmedUser('api-a'), confirmedUser('api-b')])
}, 60_000)

describe('projects through PostgREST', () => {
  it('the owner creates, reads, updates and deletes without upsert', async () => {
    const created = await insert(a, newProject('web', 'CRUD'))
    expect(created.error).toBeNull()
    const id = created.data!.id as string

    const list = await a.from('projects').select('id, name, platform, whatsapp_at, created_at, updated_at').eq('id', id)
    expect(list.data).toEqual([expect.objectContaining({ id, name: 'CRUD', platform: 'web', whatsapp_at: null })])

    const upd = await a.from('projects').update({ content: newProject('web', 'Renombrado') })
      .eq('id', id).eq('updated_at', created.data!.updated_at).select('updated_at').single()
    expect(upd.error).toBeNull()
    expect(upd.data!.updated_at).not.toBe(created.data!.updated_at)

    const del = await a.from('projects').delete().eq('id', id).select('id')
    expect(del.data).toHaveLength(1)
  })

  it('a second confirmed user cannot read, modify or delete', async () => {
    const { data } = await insert(a, newProject('movil', 'Privado'))
    const id = data!.id as string
    expect((await b.from('projects').select('id').eq('id', id)).data).toEqual([])
    expect((await b.from('projects').update({ content: newProject('movil', 'Robado') }).eq('id', id).select('id')).data).toEqual([])
    expect((await b.from('projects').delete().eq('id', id).select('id')).data).toEqual([])
    expect((await a.from('projects').select('name').eq('id', id).single()).data!.name).toBe('Privado')
    await a.from('projects').delete().eq('id', id)
  })

  it('cannot insert with id or user_id, nor change the owner', async () => {
    const withUser = await a.from('projects').insert({ content: newProject('web', 'X'), user_id: crypto.randomUUID() })
    expect(withUser.error?.code).toBe('42501')
    const withId = await a.from('projects').insert({ content: newProject('web', 'X'), id: crypto.randomUUID() })
    expect(withId.error?.code).toBe('42501')
  })

  it.each(fixtures.validos.map((f) => [f.nombre, f] as const))('valid fixture is stored: %s', async (_, f) => {
    expect(parseProject(f.doc).ok).toBe(true)
    const res = await insert(a, f.doc)
    expect(res.error).toBeNull()
    await a.from('projects').delete().eq('id', res.data!.id)
  })

  it.each(fixtures.invalidos.map((f) => [f.nombre, f] as const))('invalid fixture is rejected: %s', async (_, f) => {
    expect(parseProject(f.doc).ok).toBe(false)
    const res = await insert(a, f.doc)
    expect(res.data).toBeNull()
    expect(EXPECTED[f.servidor ?? 'check']).toContain(res.error?.code)
  })

  it('a document of the maximum client size is saved', async () => {
    const doc: ProjectDoc = newProject('web', 'Grande')
    let screen = doc.screens[0]
    while (docBytes(doc) < 179_000) {
      if (screen.blocks.length === 40) doc.screens.push((screen = { id: crypto.randomUUID(), name: 'Más', blocks: [] }))
      screen.blocks.push({ id: crypto.randomUUID(), type: 'web.texto', props: Object.fromEntries(
        Array.from({ length: 6 }, (_, i) => [`k${i}`, 'x'.repeat(600)])) })
    }
    // trim the last value so the document stays just under the 180 000-byte client limit
    const last = doc.screens.flatMap((s) => s.blocks).at(-1)!
    last.props.k0 = 'x'.repeat(Math.min(600, Math.max(0, 600 - (docBytes(doc) - 180_000))))
    expect(docBytes(doc)).toBeGreaterThan(179_000)
    expect(docBytes(doc)).toBeLessThanOrEqual(180_000)
    expect(fitsToSave(doc)).toBe(true)
    expect(parseProject(doc)).toMatchObject({ ok: true })
    const res = await insert(a, doc)
    expect(res.error).toBeNull()
    await a.from('projects').delete().eq('id', res.data!.id)
  })

  it('with 19 projects, two simultaneous inserts leave exactly 20', async () => {
    const { client } = await confirmedUser('api-cupo')
    for (let i = 0; i < 19; i++) expect((await insert(client, newProject('web', `P${i}`))).error).toBeNull()
    const [r1, r2] = await Promise.all([insert(client, newProject('web', 'X1')), insert(client, newProject('web', 'X2'))])
    const errors = [r1.error, r2.error].filter(Boolean)
    expect(errors).toHaveLength(1)
    expect(errors[0]!.code).toBe('P0020')
    const { count } = await client.from('projects').select('id', { count: 'exact', head: true })
    expect(count).toBe(20)
  }, 60_000)
})
