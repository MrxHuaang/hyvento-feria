import { describe, expect, it } from 'vitest'
import { REGISTRY } from '../../registry'

const esperado = {
  'movil.detalle-producto': ['comercio', 'contenido'],
  'movil.checkout': ['comercio', 'contenido'],
  'movil.reservas': ['comercio', 'contenido'],
  'movil.mapa': ['contenido', 'contenido'],
  'movil.chat': ['comunicacion', 'contenido'],
  'movil.notificaciones': ['comunicacion', 'contenido'],
} as const

describe('catálogo móvil: contenido y transacción', () => {
  it.each(Object.entries(esperado))('%s: plataforma, categoría y zona', (id, [categoria, zona]) => {
    const d = REGISTRY.get(id)
    expect(d).toBeDefined()
    expect(d!.platforms).toEqual(['movil'])
    expect(d!.category).toBe(categoria)
    expect(d!.zone ?? 'contenido').toBe(zona)
  })
})
