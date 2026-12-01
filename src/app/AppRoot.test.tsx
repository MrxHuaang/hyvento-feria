import { render, screen } from '@testing-library/react'
import { Router } from 'wouter'
import { memoryLocation } from 'wouter/memory-location'
import { describe, expect, it } from 'vitest'
import AppRoot from './AppRoot.tsx'

function at(path: string) {
  const { hook } = memoryLocation({ path })
  render(
    <Router hook={hook}>
      <AppRoot />
    </Router>,
  )
}

describe('AppRoot', () => {
  it('shows the not-found page for unknown routes', () => {
    at('/nada')
    expect(screen.getByText('No encontramos esa página')).toBeInTheDocument()
  })
  it('mounts the access page', () => {
    at('/acceso')
    expect(screen.getByRole('heading', { name: 'Acceso' })).toBeInTheDocument()
  })
  it('mounts the editor with the project id', () => {
    at('/app/p/abc')
    expect(screen.getByTestId('editor')).toHaveTextContent('Editor · abc')
  })
})
