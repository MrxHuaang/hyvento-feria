import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { forPlatform } from '../../registry'
import def from './personalizado'

const NOTICE = 'Se construirá en cuanto se pase al proceso de compra'
const show = (props: Record<string, string>) => render(<def.Render props={props} projectName="Prueba" />)

describe('comun.personalizado', () => {
  it('shows the title, the description as written and the notice', () => {
    const { container } = show({ titulo: 'Mi bloque', descripcion: 'Línea uno\nLínea dos <b>x</b>' })
    expect(screen.getByText('Mi bloque')).toBeInTheDocument()
    const p = screen.getByText(/Línea uno/)
    expect(p.textContent).toBe('Línea uno\nLínea dos <b>x</b>')
    expect(p).toHaveClass('whitespace-pre-line')
    expect(container.querySelector('b')).toBeNull()
    expect(screen.getByText(NOTICE)).toBeInTheDocument()
  })
  it('asks for a description when empty', () => {
    show({ titulo: 'T', descripcion: '' })
    expect(screen.getByText('Describe lo que necesitas en el panel')).toBeInTheDocument()
  })
  it('is offered on the three platforms, last in its category', () => {
    for (const p of ['web', 'escritorio', 'movil'] as const) {
      const groups = forPlatform(p)
      expect(groups.at(-1)?.category).toBe('personalizado')
      expect(groups.flatMap((g) => g.items.map((d) => d.id))).toContain('comun.personalizado')
    }
  })
})
