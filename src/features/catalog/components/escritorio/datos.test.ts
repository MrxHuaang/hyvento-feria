import { describe, expect, it } from 'vitest'
import { REGISTRY } from '../../registry'

const esperado = {
  'escritorio.lista-detalle': 'datos',
  'escritorio.tablero-metricas': 'datos',
  'escritorio.kanban': 'datos',
  'escritorio.explorador-archivos': 'datos',
  'escritorio.ajustes': 'formularios',
} as const

describe('escritorio: datos y trabajo', () => {
  it.each(Object.entries(esperado))('%s: plataforma, zona y categoría', (id, categoria) => {
    const d = REGISTRY.get(id)
    expect(d).toBeDefined()
    expect(d!.platforms).toEqual(['escritorio'])
    expect(d!.zone ?? 'contenido').toBe('contenido')
    expect(d!.category).toBe(categoria)
  })
})
