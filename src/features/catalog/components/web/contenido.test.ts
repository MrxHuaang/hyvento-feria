import { describe, expect, it } from 'vitest'
import { REGISTRY } from '../../registry'

const esperado = {
  'web.caracteristicas': 'contenido',
  'web.texto': 'contenido',
  'web.cifras': 'contenido',
  'web.testimonios': 'contenido',
  'web.entradas-blog': 'contenido',
  'web.cta': 'estructura',
  'web.faq': 'contenido',
} as const

describe('catálogo web: contenido', () => {
  it.each(Object.entries(esperado))('%s: solo web, zona contenido y su categoría', (id, categoria) => {
    const d = REGISTRY.get(id)
    expect(d).toBeDefined()
    expect(d!.platforms).toEqual(['web'])
    expect(d!.zone ?? 'contenido').toBe('contenido')
    expect(d!.category).toBe(categoria)
  })
})
