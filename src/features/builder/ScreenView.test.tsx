import { render, screen as dom } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { ComponentDef } from '../catalog/types'
import type { Block, ProjectDoc } from '../projects/domain/project'
import { ScreenView } from './ScreenView'

const mk = (id: string, zone?: ComponentDef['zone']) =>
  ({ id, zone, platforms: ['web'], fields: [], defaults: () => ({}), Render: ({ props }: { props: Record<string, string> }) => <p>{`${id}:${props.t ?? ''}`}</p> }) as unknown as ComponentDef
const defs = new Map([mk('t.nav', 'superior'), mk('t.hero'), mk('t.foot', 'inferior'), mk('t.bar', 'superior'), mk('t.side', 'lateral'), mk('t.fab', 'flotante')].map((d) => [d.id, d]))
const resolve = (t: string) => defs.get(t)

const blk = (id: string, type: string, hidden?: boolean): Block => ({ id, type, props: { t: id }, hidden })
const mkDoc = (platform: ProjectDoc['platform'], blocks: Block[]) =>
  ({
    version: 1,
    platform,
    name: 'Mi Tienda',
    font: 'moderna',
    radius: 'suave',
    palette: { primario: '#2f7bff', acento: '#c8a15a', fondo: '#ffffff', texto: '#16110b' },
    screens: [{ id: 's', name: 'Inicio', blocks }],
  }) as unknown as ProjectDoc
const view = (d: ProjectDoc, extra: { renderBlock?: (b: Block, c: ReactNode, z: string) => ReactNode } = {}) =>
  render(<ScreenView doc={d} screen={d.screens[0]} resolve={resolve} {...(extra as object)} />)
const before = (a: HTMLElement, b: HTMLElement) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)

describe('ScreenView', () => {
  it.each([
    ['web', 'browser'],
    ['escritorio', 'window'],
    ['movil', 'phone'],
  ] as const)('%s usa el marco %s', (p, f) => {
    const { container } = view(mkDoc(p, [blk('a', 't.hero')]))
    expect(container.querySelector(`[data-frame="${f}"]`)).not.toBeNull()
  })

  it('la zona inferior queda después del contenido aunque esté primera', () => {
    view(mkDoc('web', [blk('f', 't.foot'), blk('h', 't.hero')]))
    expect(before(dom.getByText('t.hero:h'), dom.getByText('t.foot:f'))).toBe(true)
  })

  it('la zona flotante va sobre el contenido, dentro de su fila y antes de la zona inferior', () => {
    const { container } = view(mkDoc('movil', [blk('a', 't.fab'), blk('f', 't.foot'), blk('h', 't.hero')]))
    const float = container.querySelector<HTMLElement>('[data-zone="flotante"]')!.parentElement! // its size-container layer
    expect(float.className).toMatch(/absolute/)
    expect(float.parentElement).toBe(container.querySelector('[data-zone="contenido"]')!.parentElement)
    expect(float.parentElement!.className).toMatch(/relative/)
    expect(before(dom.getByText('t.fab:a'), dom.getByText('t.foot:f'))).toBe(true)
  })

  it('pinta dos tipos de la zona superior en orden de lista', () => {
    view(mkDoc('web', [blk('b', 't.bar'), blk('n', 't.nav')]))
    expect(before(dom.getByText('t.bar:b'), dom.getByText('t.nav:n'))).toBe(true)
  })

  it('no pinta un bloque oculto', () => {
    view(mkDoc('web', [blk('h', 't.hero', true), blk('n', 't.nav')]))
    expect(dom.queryByText('t.hero:h')).toBeNull()
    expect(dom.getByText('t.nav:n')).toBeInTheDocument()
  })

  it('un tipo desconocido muestra «Componente no disponible»', () => {
    view(mkDoc('web', [blk('x', 'ya.no.existe')]))
    expect(dom.getByText('Componente no disponible')).toBeInTheDocument()
  })

  it('el contenido de cada bloque es inert y lleva data-block-id', () => {
    const { container } = view(mkDoc('web', [blk('h', 't.hero'), blk('s', 't.side')]))
    const nodes = container.querySelectorAll('[data-block-id]')
    expect(nodes).toHaveLength(2)
    nodes.forEach((n) => expect(n).toHaveAttribute('inert'))
  })

  it('renderBlock recibe cada bloque visible con su zona', () => {
    const rb = vi.fn((_b: Block, content: ReactNode, _z: string) => <section>{content}</section>)
    view(mkDoc('web', [blk('h', 't.hero'), blk('n', 't.nav'), blk('o', 't.foot', true)]), { renderBlock: rb })
    expect(rb.mock.calls.map((c) => [c[0].id, c[2]])).toEqual([['n', 'superior'], ['h', 'contenido']])
  })

  it('un lienzo vacío muestra el estado vacío', () => {
    view(mkDoc('web', []))
    expect(dom.getByText('Arrastra o toca un componente para empezar')).toBeInTheDocument()
  })

  // B1: at 1100 px the window frame is ~468 px. With the side panel beside it (14 rem) the content kept ~230 px
  // while its blocks still read the frame's width (@md) and drew their wide variants, overflowing.
  it('el panel lateral pasa a franja hasta que caben ambos (42rem) y el contenido es su propio contenedor', async () => {
    const { container } = view(mkDoc('escritorio', [blk('s', 't.side'), blk('h', 't.hero')]))
    const side = container.querySelector('[data-zone="lateral"]')!
    expect(side.className).toContain('@max-2xl:w-full')
    expect(side.parentElement!.className).toContain('@max-2xl:flex-col')
    expect(container.querySelector('[data-zone="contenido"]')!.className.split(' ')).toContain('@container')
    // The side panel's compact variant switches at the same threshold as the strip.
    const { default: panel } = await import('../catalog/components/escritorio/panel-lateral.tsx?raw')
    expect(panel).not.toMatch(/@max-md:/)
    expect(panel).toMatch(/@max-2xl:/)
  })

  it('el archivo no importa dnd-kit ni data', async () => {
    const { default: src } = await import('./ScreenView.tsx?raw')
    expect(src).not.toMatch(/@dnd-kit|\/data\b|supabase/)
  })
})
