import { describe, expect, it } from 'vitest'
import { REGISTRY } from '../../registry'

const esperado = {
  'web.rejilla-productos': ['comercio', 'contenido'],
  'web.carrito': ['comercio', 'contenido'],
  'web.precios': ['comercio', 'contenido'],
  'web.panel-metricas': ['datos', 'contenido'],
  'web.tabla-datos': ['datos', 'contenido'],
  'web.formulario-contacto': ['formularios', 'contenido'],
} as const

describe('catálogo web: comercio y datos', () => {
  it.each(Object.entries(esperado))('%s: plataforma, categoría y zona', (id, [categoria, zona]) => {
    const d = REGISTRY.get(id)
    expect(d).toBeDefined()
    expect(d!.platforms).toEqual(['web'])
    expect(d!.category).toBe(categoria)
    expect(d!.zone ?? 'contenido').toBe(zona)
  })
})
