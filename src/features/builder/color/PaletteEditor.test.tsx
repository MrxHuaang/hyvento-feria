import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryAuth } from '../../auth/data/memoryAuth'
import { AuthProvider } from '../../auth/ui/AuthProvider'
import { createMemoryProjects } from '../../projects/data/memoryProjects'
import { newBlock, newProject, parseProject, type Palette } from '../../projects/domain/project'
import { ProjectsProvider } from '../../projects/ui/ProjectsProvider'
import { Editor } from '../Editor'
import { PaletteEditor } from './PaletteEditor'

const base: Palette = { primario: '#2f7bff', acento: '#c8a15a', fondo: '#ffffff', texto: '#f4ebd9' }

function Harness({ initial }: { initial: Palette }) {
  const [p, setP] = useState(initial)
  return <PaletteEditor palette={p} onChange={(partial) => setP({ ...p, ...partial })} />
}

beforeEach(() => sessionStorage.clear())

describe('PaletteEditor', () => {
  it('avisa cuando el texto no contrasta con el fondo y «Corregir» lo quita', async () => {
    render(<Harness initial={base} />)
    expect(screen.getByRole('status')).toHaveTextContent(/El texto se lee mal sobre el fondo \(\d,\d:1\)/)
    await userEvent.click(screen.getByRole('button', { name: 'Corregir' }))
    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByRole('button', { name: /Texto/ })).toHaveTextContent('#16110b')
  })

  it('abre un solo selector a la vez', async () => {
    render(<Harness initial={base} />)
    const [a, b] = [screen.getByRole('button', { name: /Primario/ }), screen.getByRole('button', { name: /Acento/ })]
    await userEvent.click(a)
    expect(a).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('group')).toHaveLength(1)
    await userEvent.click(b)
    expect(a).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('group', { name: 'Selector de acento' })).toBeInTheDocument()
  })

  it('en el editor, cambiar el primario cambia --s-brand y el documento sigue siendo válido', { timeout: 10000 }, async () => {
    const doc = newProject('web', 'Mi Tienda')
    doc.screens[0].blocks = [newBlock('web.hero', { titulo: 'Hola', subtitulo: 'x', boton: 'Ir', disposicion: 'dividida' })]
    const repo = createMemoryProjects({ userId: () => 'u-ana' })
    const { id } = await repo.create(doc)
    const session = { userId: 'u-ana', email: 'ana@prueba.co', name: 'Ana', verified: true }
    render(
      <Router hook={memoryLocation({ path: `/app/p/${id}` }).hook}>
        <AuthProvider gateway={{ ...createMemoryAuth(), init: async () => ({ session, returnError: null }) }}>
          <ProjectsProvider repo={repo}>
            <Editor id={id} />
          </ProjectsProvider>
        </AuthProvider>
      </Router>,
    )
    await screen.findByRole('region', { name: 'Lienzo' })
    const panel = within(screen.getByRole('complementary', { name: 'Panel del bloque' }))
    await userEvent.click(panel.getByRole('tab', { name: 'Estilo' }))
    await userEvent.click(panel.getByRole('button', { name: /Primario/ }))
    await userEvent.click(panel.getByRole('button', { name: '#1f4e3d' }))
    const themed = document.querySelector<HTMLElement>('[data-block-id]')!.closest<HTMLElement>('[style*="--s-brand"]')!
    expect(themed.style.getPropertyValue('--s-brand')).toBe('#1f4e3d')
    // The autosave writes the edited document; it must still pass the same validation used on load.
    await waitFor(async () => expect((await repo.get(id)).doc.palette.primario).toBe('#1f4e3d'), { timeout: 4000 })
    expect(parseProject((await repo.get(id)).doc).ok).toBe(true)
  })
})
