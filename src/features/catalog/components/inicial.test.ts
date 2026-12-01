import { describe, expect, it } from 'vitest'
import { REGISTRY } from '../registry'

const esperado = {
  'web.barra-navegacion': ['web', 'superior'],
  'web.hero': ['web', 'contenido'],
  'escritorio.barra-menu': ['escritorio', 'superior'],
  'escritorio.barra-herramientas': ['escritorio', 'superior'],
  'escritorio.tabla': ['escritorio', 'contenido'],
  'movil.barra-superior': ['movil', 'superior'],
  'movil.barra-pestanas': ['movil', 'inferior'],
  'movil.lista': ['movil', 'contenido'],
} as const

describe('conjunto inicial', () => {
  it.each(Object.entries(esperado))('%s: su plataforma y su zona', (id, [plataforma, zona]) => {
    const d = REGISTRY.get(id)
    expect(d).toBeDefined()
    expect(d!.platforms).toEqual([plataforma])
    expect(d!.zone ?? 'contenido').toBe(zona)
  })
})
