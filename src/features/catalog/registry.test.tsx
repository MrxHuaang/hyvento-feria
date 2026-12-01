import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Smiley } from '@phosphor-icons/react'
import { define } from './define'
import { REGISTRY, buildRegistry } from './registry'
import { themeVars } from './theme'
import type { ComponentDef, Field } from './types'

const theme = themeVars({ palette: { primario: '#2f7bff', acento: '#c8a15a', fondo: '#ffffff', texto: '#16110b' }, font: 'moderna', radius: 'suave' })
const defs = [...REGISTRY.values()]
const cp = (s: string) => [...s].length
const maxOf = (f: Field) => f.max ?? (f.kind === 'parrafo' ? 600 : 120)

const base: ComponentDef = {
  id: 'comun.x', platforms: ['web'], category: 'contenido', name: 'X', hint: 'x', icon: Smiley,
  fields: [{ key: 'a', label: 'A', kind: 'texto' }], defaults: () => ({ a: 'v' }), price: null, days: 1, Render: () => null,
}

afterEach(() => vi.restoreAllMocks())

describe('registry', () => {
  it('has at least one component', () => expect(defs.length).toBeGreaterThan(0))

  describe.each(defs.map((d) => [d.id, d] as const))('%s', (id, d) => {
    const initial = d.defaults({ projectName: 'Prueba' })

    it('has a unique id and defaults within max', () => {
      expect(defs.filter((x) => x.id === id)).toHaveLength(1)
      for (const f of d.fields) {
        expect(typeof initial[f.key]).toBe('string')
        expect(cp(initial[f.key])).toBeLessThanOrEqual(maxOf(f))
      }
    })

    it('renders without console errors', () => {
      const err = vi.spyOn(console, 'error').mockImplementation(() => {})
      render(<div style={theme}><d.Render props={initial} projectName="Prueba" /></div>)
      expect(err).not.toHaveBeenCalled()
    })

    it('is a mock-up: no real controls', () => {
      const { container } = render(<d.Render props={initial} projectName="Prueba" />)
      expect(container.querySelectorAll('button, a, input, select, textarea, [contenteditable], [tabindex]')).toHaveLength(0)
    })

    it.each(['<img src=x onerror=alert(1)>', 'javascript:alert(1)', 'url(x);color:red'])('treats %s as text only', (hostile) => {
      const props = Object.fromEntries(d.fields.map((f) => [f.key, f.kind === 'opcion' ? f.options![0][0] : hostile]))
      const { container } = render(<d.Render props={props} projectName={hostile} />)
      expect(container.querySelectorAll('img, script')).toHaveLength(0)
      for (const el of container.querySelectorAll('*')) {
        for (const a of el.attributes) {
          if (['href', 'src', 'style'].includes(a.name)) expect(a.value).not.toContain(hostile)
          expect(a.value).not.toContain('onerror')
        }
      }
    })
  })

  it('excludes test modules from the registry', () => {
    const m = buildRegistry({ './components/x/a.tsx': { default: base }, './components/x/a.test.tsx': { default: { ...base, id: 'comun.y' } } })
    expect([...m.keys()]).toEqual(['comun.x'])
  })
  it('rejects a repeated id', () => {
    expect(() => buildRegistry({ './components/a.tsx': { default: base }, './components/b.tsx': { default: base } })).toThrow(/repetido/)
  })
})

describe('define', () => {
  it('returns a valid def', () => expect(define(base)).toBe(base))
  it('rejects an id without a valid prefix', () => {
    expect(() => define({ ...base, id: 'otro.x' })).toThrow()
    expect(() => define({ ...base, id: 'web.Bad_Id' })).toThrow()
  })
  it('rejects repeated or malformed field keys', () => {
    const f = { key: 'a', label: 'A', kind: 'texto' } as const
    expect(() => define({ ...base, fields: [f, f] })).toThrow(/repetida/)
    expect(() => define({ ...base, fields: [{ ...f, key: 'A1' }] })).toThrow(/inválida/)
  })
  it('rejects max over 600, missing defaults and bad default option', () => {
    expect(() => define({ ...base, fields: [{ key: 'a', label: 'A', kind: 'parrafo', max: 601 }] })).toThrow(/600/)
    expect(() => define({ ...base, defaults: () => ({}) })).toThrow(/defaults/)
    expect(() => define({ ...base, fields: [{ key: 'a', label: 'A', kind: 'opcion', options: [['x', 'X']] }] })).toThrow(/opción/)
  })
})
