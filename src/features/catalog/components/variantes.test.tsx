import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { REGISTRY } from '../registry'

const esperado = {
  'comun.titulo': [['movil', 'web', 'escritorio'], 'contenido', 'contenido'],
  'comun.agente': [['movil', 'web', 'escritorio'], 'comunicacion', 'flotante'],
  'movil.portada-imagen': [['movil'], 'estructura', 'contenido'],
  'movil.portada-texto': [['movil'], 'estructura', 'contenido'],
  'movil.portada-carrusel': [['movil'], 'estructura', 'contenido'],
  'movil.portada-buscador': [['movil'], 'estructura', 'contenido'],
  'movil.barra-superior': [['movil'], 'navegacion', 'superior'],
  'movil.barra-pestanas': [['movil'], 'navegacion', 'inferior'],
} as const

const def = (id: string) => REGISTRY.get(id)!
const html = (id: string, props: Record<string, string>) => render(<div>{(() => { const D = def(id).Render; return <D props={props} projectName="Prueba" /> })()}</div>).container

afterEach(() => vi.restoreAllMocks())

describe('títulos, portadas, barras y asistente', () => {
  it.each(Object.entries(esperado))('%s: plataformas, categoría y zona', (id, [plataformas, categoria, zona]) => {
    const d = REGISTRY.get(id)
    expect(d).toBeDefined()
    expect(d!.platforms).toEqual(plataformas)
    expect(d!.category).toBe(categoria)
    expect(d!.zone ?? 'contenido').toBe(zona)
  })

  // Every value of every option field renders on its own, as a mock-up and without console errors.
  const cases = Object.keys(esperado).flatMap((id) =>
    def(id).fields.filter((f) => f.kind === 'opcion').flatMap((f) => f.options!.map(([v]) => [id, f.key, v] as const)),
  )
  it.each(cases)('%s con %s=%s se pinta como maqueta', (id, key, value) => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const c = html(id, { ...def(id).defaults({ projectName: 'Prueba' }), [key]: value })
    expect(c.textContent!.length + c.querySelectorAll('svg').length).toBeGreaterThan(0)
    expect(c.querySelectorAll('button, a, input, select, textarea, [contenteditable], [tabindex], img')).toHaveLength(0)
    expect(err).not.toHaveBeenCalled()
  })

  it('las variantes de cada pieza se ven distintas', () => {
    for (const id of Object.keys(esperado)) {
      const d = def(id)
      const f = d.fields.find((x) => x.key === 'estilo' || x.key === 'variante')
      if (!f) continue
      const base = d.defaults({ projectName: 'Prueba' })
      const out = new Set(f.options!.map(([v]) => html(id, { ...base, [f.key]: v }).innerHTML))
      expect(out.size, id).toBe(f.options!.length)
    }
  })

  it.each([
    ['movil.barra-superior', { titulo: 'Pedidos' }, 'centrada'],
    ['movil.barra-pestanas', { cantidad: '4', activa: '2' }, 'clasica'],
  ] as const)('%s guardada antes del campo estilo se ve como su estilo por defecto', (id, viejo, estilo) => {
    expect(def(id).defaults({ projectName: 'x' }).estilo).toBe(estilo)
    expect(html(id, viejo).innerHTML).toBe(html(id, { ...viejo, estilo }).innerHTML)
  })

  it('el asistente muestra el saludo en el globo y en el chat abierto, no con solo el botón', () => {
    const base = def('comun.agente').defaults({ projectName: 'Prueba' })
    expect(html('comun.agente', { ...base, variante: 'boton' }).textContent).not.toContain(base.saludo)
    expect(html('comun.agente', { ...base, variante: 'saludo' }).textContent).toContain(base.saludo)
    expect(html('comun.agente', { ...base, variante: 'panel' }).textContent).toContain(base.saludo)
  })

  it('la barra de pestañas con botón central conserva la cantidad de pestañas', () => {
    for (const cantidad of ['3', '4', '5']) {
      const c = html('movil.barra-pestanas', { cantidad, activa: '1', estilo: 'central' })
      expect(c.querySelectorAll('.text-\\[0\\.65em\\]')).toHaveLength(Number(cantidad))
    }
  })

  it('la barra de pestañas clásica o sin estilo conserva el aspecto anterior: sin indicador, insignia ni barra de inicio', () => {
    for (const props of [{ cantidad: '5', activa: '3' }, { cantidad: '5', activa: '3', estilo: 'clasica' }] as Record<string, string>[]) {
      const c = html('movil.barra-pestanas', props)
      expect(c.textContent).toBe('InicioBuscarAvisosPedidosPerfil')
      expect(c.querySelectorAll('.rounded-full')).toHaveLength(0)
    }
    expect(html('movil.barra-pestanas', { cantidad: '5', activa: '3', estilo: 'central' }).textContent).toContain('2')
  })
})
