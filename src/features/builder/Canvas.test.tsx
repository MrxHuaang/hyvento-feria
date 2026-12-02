import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { lookup } from '../catalog/registry'
import { newBlock, newProject, type Block, type ProjectDoc } from '../projects/domain/project'
import { normalizeDoc, reduce } from '../projects/domain/reducer'
import { Canvas, blockAction, lineMark } from './Canvas'

// Real registry (props filled by normalizeDoc): two top bars share 'superior', two content blocks below them.
const menu = newBlock('escritorio.barra-menu')
const tools = newBlock('escritorio.barra-herramientas')
const tableA = newBlock('escritorio.tabla')
const tableB = newBlock('escritorio.tabla')

function mkDoc(blocks: Block[]): ProjectDoc {
  const doc = newProject('escritorio', 'Inventario')
  doc.screens[0].blocks = blocks
  return normalizeDoc(doc, lookup)
}

function view(selectedId: string | null, blocks = [menu, tools, tableA, tableB]) {
  const doc = mkDoc(blocks)
  const onSelect = vi.fn()
  const onAction = vi.fn()
  render(<Canvas doc={doc} screen={doc.screens[0]} selectedId={selectedId} onSelect={onSelect} onAction={onAction} />)
  return { doc, onSelect, onAction }
}

const zoneOrder = (doc: ProjectDoc) => doc.screens[0].blocks.map((b) => b.id)

describe('Canvas', () => {
  it('pulsar un bloque llama a onSelect con su id; Intro también', async () => {
    const { onSelect } = view(null)
    await userEvent.click(screen.getByRole('button', { name: 'Barra de herramientas' }))
    expect(onSelect).toHaveBeenLastCalledWith(tools.id)
    screen.getByRole('button', { name: 'Barra de menú' }).focus()
    await userEvent.keyboard('{Enter}')
    expect(onSelect).toHaveBeenLastCalledWith(menu.id)
  })

  it('las acciones de la barra llaman a onAction con el bloque elegido', async () => {
    const { onAction } = view(tableA.id)
    for (const [label, kind] of [['Bajar', 'down'], ['Duplicar', 'duplicate'], ['Ocultar', 'hide'], ['Eliminar', 'remove']] as const) {
      await userEvent.click(screen.getByRole('button', { name: label }))
      expect(onAction).toHaveBeenLastCalledWith(kind, tableA.id)
    }
  })

  it('la barra de acciones no está dentro de un elemento inert', () => {
    view(tableA.id)
    const bar = screen.getByRole('group', { name: 'Acciones de Tabla' })
    expect(bar.closest('[inert]')).toBeNull()
    expect(document.querySelectorAll('[inert]').length).toBeGreaterThan(0)
  })

  it('«subir» y «bajar» se deshabilitan en los extremos de la zona, no de la lista', () => {
    view(tableA.id)
    // tableA is third in the list but first of 'contenido'
    expect(screen.getByRole('button', { name: 'Subir' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Bajar' })).toBeEnabled()
  })

  it('duplicar está deshabilitado en una zona fija', () => {
    view(tools.id)
    expect(screen.getByRole('button', { name: 'Duplicar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Subir' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Bajar' })).toBeDisabled()
  })

  it('«subir» y «bajar» nunca sacan un bloque de su zona', () => {
    const doc = mkDoc([menu, tools, tableA, tableB])
    const s = doc.screens[0]
    expect(blockAction('up', tableA.id, s)).toBeNull()
    expect(blockAction('down', tools.id, s)).toBeNull()
    const up = blockAction('up', tableB.id, s)!
    expect(zoneOrder(reduce(doc, up, lookup).doc)).toEqual([menu.id, tools.id, tableB.id, tableA.id])
    const upBar = blockAction('up', tools.id, s)!
    expect(zoneOrder(reduce(doc, upBar, lookup).doc)).toEqual([tools.id, menu.id, tableA.id, tableB.id])
  })

  it('un lienzo vacío invita a tocar la biblioteca y pulsar fuera de un bloque quita la selección', async () => {
    const { onSelect } = view(null, [])
    expect(screen.getByText('Toca un componente de la biblioteca para empezar')).toBeInTheDocument()
    expect(document.querySelector('[data-frame="window"]')).not.toBeNull()
    await userEvent.click(screen.getByText('Toca un componente de la biblioteca para empezar'))
    expect(onSelect).toHaveBeenCalledWith(null)
  })
})

describe('lineMark', () => {
  // The build targets Safari 14, which has no Array.prototype.findLast.
  it('marks after the last shown block (end of zone, hidden tail) without ES2023 array methods', () => {
    const own = Object.getOwnPropertyDescriptor(Array.prototype, 'findLast')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- removing the method on purpose
    delete (Array.prototype as any).findLast
    try {
      const blocks = ['a', 'b', 'c'].map((id) => ({ ...newBlock('movil.lista', {}), id }))
      expect(lineMark(blocks, 3)).toEqual(['c', 'despues'])
      expect(lineMark(blocks, 2, (b) => b.id !== 'c')).toEqual(['b', 'despues'])
      expect(lineMark([], 0)).toBeNull()
    } finally {
      if (own) Object.defineProperty(Array.prototype, 'findLast', own)
    }
  })
})
