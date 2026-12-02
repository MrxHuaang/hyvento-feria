import { describe, expect, it } from 'vitest'
import { REGISTRY } from '../../registry'

const esperado = {
  'escritorio.panel-lateral': ['navegacion', 'lateral'],
  'escritorio.barra-estado': ['estructura', 'inferior'],
  'escritorio.pestanas': ['estructura', 'contenido'],
  'escritorio.dialogo': ['comunicacion', 'contenido'],
  'escritorio.formulario': ['formularios', 'contenido'],
} as const

describe('escritorio: estructura y formularios', () => {
  it.each(Object.entries(esperado))('%s: plataforma, categoría y zona', (id, [categoria, zona]) => {
    const d = REGISTRY.get(id)
    expect(d).toBeDefined()
    expect(d!.platforms).toEqual(['escritorio'])
    expect(d!.category).toBe(categoria)
    expect(d!.zone ?? 'contenido').toBe(zona)
  })
})
