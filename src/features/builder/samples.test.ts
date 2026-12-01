import { describe, expect, it } from 'vitest'
import { REGISTRY } from '../catalog/registry'
import { parseProject } from '../projects/domain/project'
import { SAMPLE_PROJECTS } from './samples'

describe('SAMPLE_PROJECTS', () => {
  it('covers web, escritorio and movil', () => {
    expect(SAMPLE_PROJECTS.map((d) => d.platform)).toEqual(['web', 'escritorio', 'movil'])
  })

  it.each(SAMPLE_PROJECTS.map((d) => [d.name, d] as const))('%s passes parseProject', (_n, doc) => {
    expect(parseProject(doc)).toEqual({ ok: true, doc })
  })

  it('uses only registered components, with unique ids across the three projects', () => {
    const ids = SAMPLE_PROJECTS.flatMap((d) => d.screens.flatMap((s) => [s.id, ...s.blocks.map((b) => b.id)]))
    expect(new Set(ids).size).toBe(ids.length)
    for (const d of SAMPLE_PROJECTS) for (const b of d.screens.flatMap((s) => s.blocks)) expect(REGISTRY.has(b.type)).toBe(true)
  })
})
