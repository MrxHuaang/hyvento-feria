import { describe, expect, it } from 'vitest'
import { REGISTRY } from '../../registry'

const esperado = {
  'movil.onboarding': ['estructura', 'contenido'],
  'movil.acceso': ['formularios', 'contenido'],
  'movil.buscador': ['navegacion', 'contenido'],
  'movil.tarjetas': ['contenido', 'contenido'],
  'movil.perfil': ['contenido', 'contenido'],
} as const

describe('catálogo móvil: entrada y navegación', () => {
  it.each(Object.entries(esperado))('%s: solo móvil, con su categoría y su zona', (id, [categoria, zona]) => {
    const d = REGISTRY.get(id)
    expect(d).toBeDefined()
    expect(d!.platforms).toEqual(['movil'])
    expect(d!.category).toBe(categoria)
    expect(d!.zone ?? 'contenido').toBe(zona)
  })
})
