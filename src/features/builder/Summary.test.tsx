import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { newBlock, newId, newProject, type ProjectDoc } from '../projects/domain/project'
import { Summary, type SaveStatus } from './Summary'

// jsdom has no modal dialog: minimal polyfill (test only).
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open')
  }
})

const ID = newId()
function mkDoc(custom: boolean): ProjectDoc {
  const doc = newProject('web', 'Mi Café')
  doc.screens[0].blocks.push(newBlock('web.hero'))
  if (custom) doc.screens[0].blocks.push(newBlock('comun.personalizado', { titulo: 'Mapa de mesas', descripcion: 'Con rutas del salón' }))
  return doc
}

function view(status: SaveStatus, custom = false) {
  const fns = { onClose: vi.fn(), onOpen: vi.fn(), onRetry: vi.fn(), onWhatsapp: vi.fn() }
  render(<Summary open project={{ id: ID, doc: mkDoc(custom) }} status={status} {...fns} />)
  return fns
}

describe('Summary', () => {
  it('calls onOpen when it opens', () => {
    const { onOpen } = view('guardado')
    expect(onOpen).toHaveBeenCalledTimes(1)
  })

  it('says Desde and lists the custom description under A cotizar', () => {
    view('guardado', true)
    expect(screen.getByText('Desde')).toBeTruthy()
    const section = screen.getByRole('heading', { name: 'A cotizar' }).closest('section')!
    expect(section.textContent).toContain('Mapa de mesas')
    expect(section.textContent).toContain('Con rutas del salón')
  })

  it('has no active WhatsApp link while saving', () => {
    view('guardando')
    expect(screen.queryByRole('link', { name: /whatsapp/i })).toBeNull()
    expect(screen.getByText('Guardando…').getAttribute('aria-disabled')).toBe('true')
  })

  it('shows Reintentar and no link on error', async () => {
    const { onRetry } = view('error')
    expect(screen.getByText('No pudimos guardar tu proyecto.')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /whatsapp/i })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRetry).toHaveBeenCalled()
  })

  it('no link on conflict, with a notice', () => {
    view('conflicto')
    expect(screen.queryByRole('link', { name: /whatsapp/i })).toBeNull()
    expect(screen.getByText(/Resuelve el conflicto/)).toBeTruthy()
  })

  it('once saved, the link goes to wa.me with the project id and calls onWhatsapp', async () => {
    const { onWhatsapp } = view('guardado', true)
    const link = screen.getByRole('link', { name: 'Abrir en WhatsApp' })
    const href = link.getAttribute('href')!
    expect(href.startsWith('https://wa.me/')).toBe(true)
    expect(decodeURIComponent(href.split('?text=')[1]).split('\n')[0]).toContain(ID)
    expect(link.getAttribute('target')).toBe('_blank')
    link.addEventListener('click', (e) => e.preventDefault()) // jsdom does not navigate
    await userEvent.click(link)
    expect(onWhatsapp).toHaveBeenCalledTimes(1)
    expect(document.body.textContent).not.toMatch(/enviado/i)
  })

  it('Seguir editando and Escape close it', async () => {
    const { onClose } = view('guardado')
    await userEvent.click(screen.getByRole('button', { name: 'Seguir editando' }))
    fireEvent(document.querySelector('dialog')!, new Event('cancel', { cancelable: true }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
