import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { beforeAll, describe, expect, it } from 'vitest'
import { createMemoryProjects } from '../data/memoryProjects.ts'
import { newProject } from '../domain/project.ts'
import { ProjectError, type ProjectRepository } from '../domain/repository.ts'
import { ProjectsPage } from './ProjectsPage.tsx'
import { ProjectsProvider } from './ProjectsProvider.tsx'

// jsdom has no showModal/close on <dialog>: minimal stand-ins, test only.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})

const freshRepo = () => {
  const u = `u-${crypto.randomUUID()}`
  return createMemoryProjects({ userId: () => u })
}

function mount(repo: ProjectRepository) {
  const loc = memoryLocation({ path: '/app', record: true })
  render(
    <Router hook={loc.hook} searchHook={loc.searchHook}>
      <ProjectsProvider repo={repo}>
        <ProjectsPage />
      </ProjectsProvider>
    </Router>,
  )
  return loc
}

describe('ProjectsPage', () => {
  it('sin proyectos muestra el estado vacío', async () => {
    mount(freshRepo())
    expect(await screen.findByRole('button', { name: 'Crea tu primer proyecto' })).toBeInTheDocument()
  })

  it('crear uno móvil navega a /app/p/<id> y la lista lo muestra con su plataforma', async () => {
    const repo = freshRepo()
    const loc = mount(repo)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Nuevo proyecto' }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByLabelText('Nombre'), 'Mi app')
    await user.click(within(dialog).getByRole('radio', { name: /Móvil/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Crear proyecto' }))
    const [saved] = await repo.list()
    expect(saved).toMatchObject({ name: 'Mi app', platform: 'movil' })
    await waitFor(() => expect(loc.history!.at(-1)).toBe(`/app/p/${saved.id}`))
  })

  it('la lista muestra nombre, plataforma y enlace al proyecto', async () => {
    const repo = freshRepo()
    const p = await repo.create(newProject('movil', 'Tienda de Ana'))
    mount(repo)
    const link = await screen.findByRole('link', { name: 'Tienda de Ana' })
    expect(link).toHaveAttribute('href', `/app/p/${p.id}`)
    expect(screen.getByText('Móvil')).toBeInTheDocument()
  })

  it('renombrar guarda el nombre nuevo', async () => {
    const repo = freshRepo()
    const p = await repo.create(newProject('web', 'Viejo'))
    mount(repo)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Renombrar Viejo' }))
    const input = within(screen.getByRole('dialog')).getByLabelText('Nombre')
    await user.clear(input)
    await user.type(input, 'Nuevo')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByRole('link', { name: 'Nuevo' })).toBeInTheDocument()
    expect((await repo.get(p.id)).doc.name).toBe('Nuevo')
  })

  it('eliminar pide confirmación y lo quita', async () => {
    const repo = freshRepo()
    await repo.create(newProject('web', 'Borrable'))
    mount(repo)
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Eliminar Borrable' }))
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveTextContent('¿Seguro que quieres eliminar «Borrable»?')
    expect(await repo.list()).toHaveLength(1)
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Borrable' })).not.toBeInTheDocument())
    expect(await repo.list()).toEqual([])
  })

  it('un fallo de red muestra «Reintentar» y al reintentar carga', async () => {
    const repo = freshRepo()
    await repo.create(newProject('web', 'Sobrevive'))
    let calls = 0
    mount({
      ...repo,
      list: () => (calls++ === 0 ? Promise.reject(new ProjectError('red')) : repo.list()),
    })
    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByRole('link', { name: 'Sobrevive' })).toBeInTheDocument()
  })

  it('un proyecto con whatsappAt muestra «Abierto en WhatsApp»', async () => {
    const repo = freshRepo()
    const sent = await repo.create(newProject('web', 'Enviado'))
    await repo.create(newProject('web', 'Pendiente'))
    await repo.markWhatsapp(sent.id)
    mount(repo)
    await screen.findByRole('link', { name: 'Enviado' })
    expect(screen.getAllByText('Abierto en WhatsApp')).toHaveLength(1)
  })

  it('con 20 proyectos el botón queda deshabilitado y explica el cupo', async () => {
    const repo = freshRepo()
    for (let i = 0; i < 20; i++) await repo.create(newProject('web', `P${i}`))
    mount(repo)
    const button = await screen.findByRole('button', { name: 'Nuevo proyecto' })
    expect(button).toBeDisabled()
    expect(screen.getByText('Llegaste al máximo de 20 proyectos. Elimina uno para crear otro.')).toBeInTheDocument()
  })

  it('el diálogo se cierra con Escape y devuelve el foco al botón que lo abrió', async () => {
    mount(freshRepo())
    const user = userEvent.setup()
    const opener = await screen.findByRole('button', { name: 'Nuevo proyecto' })
    await user.click(opener)
    const dialog = screen.getByRole('dialog')
    fireEvent(dialog, new Event('cancel', { cancelable: true })) // what the browser fires on Escape
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(opener).toHaveFocus()
  })
})
