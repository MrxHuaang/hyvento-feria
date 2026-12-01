import { render, screen, waitFor, within } from '@testing-library/react'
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
}

const canvas = () => within(screen.getByRole('region', { name: 'Lienzo' }))
const panel = () => within(screen.getByRole('complementary', { name: 'Panel del bloque' }))
const themed = () => document.querySelector<HTMLElement>('[data-block-id]')!.closest<HTMLElement>('[style*="--s-brand"]')!
const hero = () => newBlock('web.hero', { titulo: 'Hola', subtitulo: 'x', boton: 'Ir', disposicion: 'dividida' })

beforeEach(() => sessionStorage.clear())

describe('Inspector', () => {
  it('sin bloque elegido invita a elegir uno; elegirlo en el lienzo abre «Bloque» aunque se estuviera en otra pestaña', async () => {
    await open('web', [hero()])
    expect(panel().getByText(/Elige un bloque en el lienzo/)).toBeInTheDocument()
    await userEvent.click(panel().getByRole('tab', { name: 'Capas' }))
    await userEvent.click(canvas().getByRole('button', { name: 'Portada' }))
    expect(panel().getByRole('tab', { name: 'Bloque' })).toHaveAttribute('aria-selected', 'true')
    expect(panel().getByLabelText('Título')).toHaveValue('Hola')
  })

  it('cambiar un campo de texto actualiza el lienzo y respeta su máximo', async () => {
    await open('web', [hero()])
    await userEvent.click(canvas().getByRole('button', { name: 'Portada' }))
    const f = panel().getByLabelText('Texto del botón')
    expect(f).toHaveAttribute('maxLength', '24')
    await userEvent.clear(f)
    await userEvent.type(f, 'Comprar')
    expect(canvas().getByText('Comprar')).toBeInTheDocument()
  })

  it('un párrafo no admite más de su máximo y muestra el contador', async () => {
    await open('web', [hero()])
    await userEvent.click(canvas().getByRole('button', { name: 'Portada' }))
    const f = panel().getByLabelText('Subtítulo')
    await userEvent.clear(f)
    await userEvent.click(f)
    await userEvent.paste('a'.repeat(205)) // paste, not 205 keystrokes: keeps the test fast under load
    expect((f as HTMLTextAreaElement).value).toHaveLength(200)
    expect(panel().getByText('200/200')).toBeInTheDocument()
  })

  it('un campo de opción es un grupo de chips y cambia la variante', async () => {
    await open('web', [hero()])
    await userEvent.click(canvas().getByRole('button', { name: 'Portada' }))
    const group = panel().getByRole('radiogroup', { name: 'Disposición' })
    expect(within(group).getByRole('radio', { name: 'Dividida' })).toBeChecked()
    expect(document.querySelector('[data-block-id] .aspect-\\[3\\/2\\]')).not.toBeNull()
    await userEvent.click(within(group).getByRole('radio', { name: 'Centrada' }))
    expect(within(group).getByRole('radio', { name: 'Centrada' })).toBeChecked()
    expect(document.querySelector('[data-block-id] .aspect-\\[3\\/2\\]')).toBeNull()
  })

  it('con el personalizado, la descripción sale en el lienzo junto al aviso de cotización', async () => {
    await open('web', [newBlock('comun.personalizado', { titulo: 'Mapa', descripcion: '' })])
    await userEvent.click(canvas().getByRole('button', { name: 'Personalizado' }))
    expect(panel().getByRole('note')).toHaveTextContent('Se cotiza aparte: Hyvento te dará el precio al revisar tu descripción.')
    await userEvent.type(panel().getByLabelText('Descripción'), 'Con rutas')
    expect(canvas().getByText('Con rutas')).toBeInTheDocument()
  })

  it('las acciones del panel actúan sobre el bloque elegido', async () => {
    await open('web', [newBlock('comun.personalizado', { titulo: 'Mapa', descripcion: '' })])
    await userEvent.click(canvas().getByRole('button', { name: 'Personalizado' }))
    await userEvent.click(within(panel().getByRole('group', { name: 'Acciones del bloque' })).getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(canvas().queryByRole('button', { name: 'Personalizado' })).toBeNull())
    expect(panel().getByText(/Elige un bloque/)).toBeInTheDocument()
  })
})

describe('Estilo', () => {
  it('elegir una paleta lista cambia --s-brand en el lienzo', async () => {
    await open('web', [newBlock('comun.personalizado')])
    await userEvent.click(panel().getByRole('tab', { name: 'Estilo' }))
    expect(themed().style.getPropertyValue('--s-brand')).toBe('#2f7bff')
    await userEvent.click(panel().getByRole('button', { name: /Bosque/ }))
    expect(themed().style.getPropertyValue('--s-brand')).toBe('#1f4e3d')
  })

  it('cambiar la tipografía cambia --s-head y las esquinas --s-r', async () => {
    await open('web', [newBlock('comun.personalizado')])
    await userEvent.click(panel().getByRole('tab', { name: 'Estilo' }))
    const before = themed().style.getPropertyValue('--s-head')
    await userEvent.click(panel().getByRole('button', { name: /Clásica/ }))
    expect(themed().style.getPropertyValue('--s-head')).not.toBe(before)
    await userEvent.click(panel().getByRole('button', { name: /Recto/ }))
    expect(themed().style.getPropertyValue('--s-r')).toBe('0px')
  })

  it('renombrar desde el panel cambia el nombre del proyecto', async () => {
    await open('web', [])
    await userEvent.click(panel().getByRole('tab', { name: 'Estilo' }))
    const f = panel().getByLabelText('Nombre del proyecto')
    await userEvent.clear(f)
    await userEvent.type(f, 'Otra{Enter}')
    expect(screen.getByRole('main', { name: 'Editor de Otra' })).toBeInTheDocument()
  })
})
