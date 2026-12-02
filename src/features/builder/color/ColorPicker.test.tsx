import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ColorPicker } from './ColorPicker'

const setup = (value = '#ff0000') => {
  const onChange = vi.fn()
  render(<ColorPicker label="Selector" value={value} onChange={onChange} />)
  return onChange
}
const hex = () => screen.getByLabelText('Hexadecimal')

describe('ColorPicker', () => {
  it('ofrece tres deslizadores con nombre y valor numérico', () => {
    setup('#ff0000')
    expect(screen.getAllByRole('slider')).toHaveLength(3)
    expect(screen.getByRole('slider', { name: 'Tono' })).toHaveValue('0')
    expect(screen.getByRole('slider', { name: 'Saturación' })).toHaveValue('100')
    expect(screen.getByRole('slider', { name: 'Brillo' })).toHaveValue('100')
  })

  it('mover cada deslizador llama a onChange con el color esperado', () => {
    const onChange = setup('#ff0000')
    fireEvent.change(screen.getByRole('slider', { name: 'Tono' }), { target: { value: '120' } })
    expect(onChange).toHaveBeenLastCalledWith('#00ff00')
    fireEvent.change(screen.getByRole('slider', { name: 'Saturación' }), { target: { value: '0' } })
    expect(onChange).toHaveBeenLastCalledWith('#ffffff')
    fireEvent.change(screen.getByRole('slider', { name: 'Brillo' }), { target: { value: '0' } })
    expect(onChange).toHaveBeenLastCalledWith('#000000')
  })

  it('el plano es decorativo y no entra en el orden de tabulación', () => {
    setup()
    const plane = screen.getByTestId('color-plane')
    expect(plane).toHaveAttribute('aria-hidden', 'true')
    expect(plane).not.toHaveAttribute('tabindex')
    expect(plane.style.touchAction).toBe('none')
  })

  it('un pointerdown en el plano cambia saturación y brillo a la vez', () => {
    const onChange = setup('#ff0000')
    const plane = screen.getByTestId('color-plane')
    plane.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => ({}) })
    fireEvent.pointerDown(plane, { clientX: 100, clientY: 50, pointerId: 1 })
    expect(onChange).toHaveBeenLastCalledWith('#804040')
    expect(screen.getByRole('slider', { name: 'Saturación' })).toHaveValue('50')
    expect(screen.getByRole('slider', { name: 'Brillo' })).toHaveValue('50')
  })

  it('hexadecimal: acepta mayúsculas y guarda en minúscula', async () => {
    const onChange = setup()
    await userEvent.clear(hex())
    await userEvent.type(hex(), '#1F4E3D')
    expect(onChange).toHaveBeenLastCalledWith('#1f4e3d')
    expect(hex()).toHaveAttribute('aria-invalid', 'false')
  })

  it('hexadecimal inválido no llama a onChange, marca el error y al salir vuelve al último válido', async () => {
    const onChange = setup('#1f4e3d')
    for (const bad of ['#12', 'verde']) {
      await userEvent.clear(hex())
      await userEvent.type(hex(), bad)
      expect(hex()).toHaveAttribute('aria-invalid', 'true')
      expect(hex()).toHaveAccessibleDescription(/seis dígitos/)
    }
    expect(onChange).not.toHaveBeenCalled()
    await userEvent.tab()
    expect(hex()).toHaveValue('#1f4e3d')
    expect(hex()).toHaveAttribute('aria-invalid', 'false')
  })

  it('pulsar una muestra la aplica', async () => {
    const onChange = setup()
    await userEvent.click(screen.getByRole('button', { name: '#1f4e3d' }))
    expect(onChange).toHaveBeenCalledWith('#1f4e3d')
  })
})
