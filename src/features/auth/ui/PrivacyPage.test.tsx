import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PrivacyPage } from './PrivacyPage.tsx'

describe('PrivacyPage', () => {
  it('has the five sections, a link back to /acceso and the draft marker', () => {
    const { container } = render(<PrivacyPage />)
    for (const name of [
      'Quién trata tus datos',
      'Qué datos recogemos',
      'Para qué los usamos',
      'Tus derechos',
      'Contacto',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy()
    }
    expect(screen.getByRole('link', { name: 'Volver a ingresar' }).getAttribute('href')).toBe('/acceso')
    // Built piecewise so the marker appears only once in the source (grep check before launch).
    expect(container.textContent).toContain('PENDI' + 'ENTE')
  })
})
