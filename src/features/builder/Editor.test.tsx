import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryProjects } from '../projects/data/memoryProjects'
import { newBlock, newProject, type Block, type Platform } from '../projects/domain/project'
import { ProjectsProvider } from '../projects/ui/ProjectsProvider'
import { Editor } from './Editor'

const repo = () => createMemoryProjects({ userId: () => 'u-ana' })

async function open(platform: Platform, blocks: Block[] = []) {
  const doc = newProject(platform, 'Mi Tienda')
  doc.screens[0].blocks = blocks
  const r = repo()
  const { id } = await r.create(doc)
  mount(id)
  await screen.findByRole('region', { name: 'Lienzo' })
  return { r, id }
}

function mount(id: string) {
  const loc = memoryLocation({ path: `/app/p/${id}` })
  render(
    <Router hook={loc.hook}>
      <ProjectsProvider repo={repo()}>
        <Editor id={id} />
      </ProjectsProvider>
    </Router>,
  )
}

const canvas = () => within(screen.getByRole('region', { name: 'Lienzo' }))
const library = () => within(screen.getByRole('complementary', { name: 'Biblioteca' }))
const card = (name: string) => library().getByRole('button', { name: new RegExp(`^${name}`) })

beforeEach(() => sessionStorage.clear())

describe('Editor', () => {
  it('abre un proyecto móvil con el marco de teléfono', async () => {
    await open('movil')
    expect(document.querySelector('[data-frame="phone"]')).not.toBeNull()
    expect(canvas().getByText('Toca un componente de la biblioteca para empezar')).toBeInTheDocument()
  })

  it('pulsar un componente de la biblioteca lo añade al lienzo, elegido, y lo anuncia', async () => {
    await open('movil')
    await userEvent.click(card('Lista'))
    expect(canvas().getByRole('button', { name: 'Lista' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Se añadió «Lista»')
  })

  it('el buscador filtra sin tildes ni mayúsculas y conserva Personalizado', async () => {
    await open('movil')
    await userEvent.type(library().getByRole('searchbox'), 'PESTANAS')
    expect(card('Barra de pestañas')).toBeInTheDocument()
    expect(library().queryByRole('button', { name: /^Lista/ })).toBeNull()
    expect(card('Personalizado')).toBeInTheDocument()
  })

  it('con una barra de pestañas ya puesta su tarjeta queda deshabilitada con el motivo', async () => {
    await open('movil', [newBlock('movil.barra-pestanas', { cantidad: '4', activa: '1' })])
    const c = card('Barra de pestañas')
    expect(c).toHaveAttribute('aria-disabled', 'true')
    expect(c).toHaveTextContent('Ya hay una barra de pestañas en esta pantalla')
    await userEvent.click(c)
    expect(canvas().getAllByRole('button', { name: 'Barra de pestañas' })).toHaveLength(1)
  })

  it('en escritorio se añaden barra de menú y barra de herramientas y las dos se pintan', async () => {
    await open('escritorio')
    await userEvent.click(card('Barra de menú'))
    await userEvent.click(card('Barra de herramientas'))
    expect(canvas().getByRole('button', { name: 'Barra de menú' })).toBeInTheDocument()
    expect(canvas().getByRole('button', { name: 'Barra de herramientas' })).toBeInTheDocument()
    expect(document.querySelectorAll('[data-zone="superior"] [data-block-id]')).toHaveLength(2)
  })

  it('añadir una pantalla y volver conserva los bloques de cada una', async () => {
    await open('movil')
    await userEvent.click(card('Lista'))
    await userEvent.click(screen.getByRole('button', { name: 'Añadir pantalla' }))
    expect(screen.getByRole('tab', { name: 'Pantalla 2' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(card('Barra superior'))
    expect(canvas().queryByRole('button', { name: 'Lista' })).toBeNull()
    await userEvent.click(screen.getByRole('tab', { name: 'Inicio' }))
    expect(canvas().getByRole('button', { name: 'Lista' })).toBeInTheDocument()
    expect(canvas().queryByRole('button', { name: 'Barra superior' })).toBeNull()
    await userEvent.click(screen.getByRole('tab', { name: 'Pantalla 2' }))
    expect(canvas().getByRole('button', { name: 'Barra superior' })).toBeInTheDocument()
  })

  it('un campo con una opción desconocida se abre con su valor predeterminado', async () => {
    const { r, id } = await open('web', [newBlock('web.hero', { titulo: 'Hola', disposicion: 'rara' })])
    expect(screen.getByText('Sin guardar')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('Guardado')).toBeInTheDocument()
    const props = (await r.get(id)).doc.screens[0].blocks[0].props
    expect(props).toMatchObject({ titulo: 'Hola', disposicion: 'dividida' })
  })

  it('un id inexistente muestra «No encontramos ese proyecto» con enlace a /app', async () => {
    mount('00000000-0000-4000-8000-000000000000')
    expect(await screen.findByRole('heading', { name: 'No encontramos ese proyecto' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Volver a mis proyectos' })).toHaveAttribute('href', '/app')
  })

  it('la biblioteca de un proyecto web no muestra componentes móviles', async () => {
    await open('web')
    expect(card('Portada')).toBeInTheDocument()
    expect(library().queryByRole('button', { name: /^Barra de pestañas/ })).toBeNull()
    expect(library().queryByRole('button', { name: /^Lista/ })).toBeNull()
  })

  it('añade bajo el bloque elegido dentro de su zona', async () => {
    await open('web')
    await userEvent.click(card('Portada'))
    await userEvent.click(card('Portada'))
    const [first] = canvas().getAllByRole('button', { name: 'Portada' })
    await userEvent.click(first)
    await userEvent.click(card('Personalizado'))
    expect(canvas().getAllByRole('button', { name: /^(Portada|Personalizado)$/ }).map((b) => b.getAttribute('aria-label'))).toEqual([
      'Portada',
      'Personalizado',
      'Portada',
    ])
  })

  it('renombra el proyecto en línea y guarda con la base conocida dos veces seguidas', async () => {
    const { r, id } = await open('movil')
    const name = screen.getByRole('textbox', { name: 'Nombre del proyecto' })
    await userEvent.clear(name)
    await userEvent.type(name, 'Agenda{Enter}')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await screen.findByText('Guardado')
    await userEvent.click(card('Lista'))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(async () => expect((await r.get(id)).doc.screens[0].blocks).toHaveLength(1))
    expect((await r.get(id)).doc.name).toBe('Agenda')
    expect(screen.getByText('Guardado')).toBeInTheDocument()
  })
})
