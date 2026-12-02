import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryAuth } from '../auth/data/memoryAuth'
import { AuthProvider } from '../auth/ui/AuthProvider'
import { createMemoryProjects } from '../projects/data/memoryProjects'
import { newBlock, newProject, type Block, type Platform } from '../projects/domain/project'
import { ProjectsProvider } from '../projects/ui/ProjectsProvider'
import { Editor } from './Editor'

const session = { userId: 'u-ana', email: 'ana@prueba.co', name: 'Ana', verified: true }
const gateway = () => ({ ...createMemoryAuth(), init: async () => ({ session, returnError: null }) })

async function open(platform: Platform, blocks: Block[]) {
  const doc = newProject(platform, 'Mi Tienda')
  doc.screens[0].blocks = blocks
  const repo = createMemoryProjects({ userId: () => 'u-ana' })
  const { id } = await repo.create(doc)
  render(
    <Router hook={memoryLocation({ path: `/app/p/${id}` }).hook}>
      <AuthProvider gateway={gateway()}>
        <ProjectsProvider repo={repo}>
        <Editor id={id} />
      </ProjectsProvider>
      </AuthProvider>
    </Router>,
  )
  await screen.findByRole('region', { name: 'Lienzo' })
  await userEvent.click(within(screen.getByRole('complementary', { name: 'Panel del bloque' })).getByRole('tab', { name: 'Capas' }))
}

const layers = () => within(screen.getByRole('tabpanel'))
const order = () =>
  [...document.querySelectorAll('[data-block-id]')].map((e) => e.closest('[data-canvas-block]')?.querySelector('[role="button"]')?.getAttribute('aria-label'))
const zone = (title: string) => within(layers().getByRole('region', { name: title }))

beforeEach(() => sessionStorage.clear())

describe('Capas', () => {
  it('agrupa por zona con los títulos de zones.ts', async () => {
    await open('movil', [newBlock('movil.barra-superior'), newBlock('comun.personalizado'), newBlock('movil.barra-pestanas', { cantidad: '4', activa: '1' })])
    expect(layers().getByRole('region', { name: 'Arriba (fijo)' })).toBeInTheDocument()
    expect(layers().getByRole('region', { name: 'Contenido' })).toBeInTheDocument()
    expect(layers().getByRole('region', { name: 'Abajo (fijo)' })).toBeInTheDocument()
    expect(layers().queryByRole('region', { name: 'Lateral (fijo)' })).toBeNull()
  })

  it('«bajar» cambia el orden en el lienzo y los extremos quedan deshabilitados', async () => {
    await open('web', [newBlock('comun.personalizado', { titulo: 'A' }), newBlock('web.hero')])
    expect(order()).toEqual(['Personalizado', 'Portada'])
    const c = zone('Contenido')
    expect(c.getByRole('button', { name: 'Subir Personalizado' })).toBeDisabled()
    expect(c.getByRole('button', { name: 'Bajar Portada' })).toBeDisabled()
    await userEvent.click(c.getByRole('button', { name: 'Bajar Personalizado' }))
    expect(order()).toEqual(['Portada', 'Personalizado'])
  })

  it('dos bloques de la zona superior se intercambian entre sí y ninguno sale de la zona', async () => {
    await open('escritorio', [newBlock('escritorio.barra-menu'), newBlock('escritorio.barra-herramientas'), newBlock('comun.personalizado')])
    const top = zone('Arriba (fijo)')
    expect(top.getByRole('button', { name: 'Subir Barra de menú' })).toBeDisabled()
    expect(top.getByRole('button', { name: 'Bajar Barra de herramientas' })).toBeDisabled()
    await userEvent.click(top.getByRole('button', { name: 'Bajar Barra de menú' }))
    expect(order()).toEqual(['Barra de herramientas', 'Barra de menú', 'Personalizado'])
  })

  it('una zona fija con un solo ocupante no ofrece subir ni bajar', async () => {
    await open('escritorio', [newBlock('escritorio.barra-menu'), newBlock('comun.personalizado')])
    const top = zone('Arriba (fijo)')
    expect(top.queryByRole('button', { name: /^Subir/ })).toBeNull()
    expect(top.queryByRole('button', { name: /^Bajar/ })).toBeNull()
    expect(top.getByRole('button', { name: 'Ocultar Barra de menú' })).toBeInTheDocument()
  })

  it('ocultar y mostrar, elegir y eliminar desde la lista', async () => {
    await open('web', [newBlock('comun.personalizado'), newBlock('web.hero')])
    const c = zone('Contenido')
    await userEvent.click(c.getByRole('button', { name: 'Ocultar Portada' }))
    expect(order()).toEqual(['Personalizado'])
    await userEvent.click(c.getByRole('button', { name: 'Mostrar Portada' }))
    expect(order()).toEqual(['Personalizado', 'Portada'])
    await userEvent.click(c.getByRole('button', { name: 'Personalizado' }))
    expect(within(screen.getByRole('region', { name: 'Lienzo' })).getByRole('button', { name: 'Personalizado', pressed: true })).toBeInTheDocument()
    await userEvent.click(c.getByRole('button', { name: 'Eliminar Personalizado' }))
    expect(order()).toEqual(['Portada'])
  })
})
