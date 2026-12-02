import { renderHook } from '@testing-library/react'
import gsap from 'gsap'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { newBlock, newProject, type Screen } from '../projects/domain/project'
import { useBuildAnimation, useEntrance } from './useBuildAnimation'

const motion = (reduce: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) => ({ matches: reduce && query.includes('reduce'), media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList,
  )

/** A root with one painted block per id, as the canvas renders them. */
function stage(ids: string[]) {
  const root = document.createElement('div')
  for (const id of ids) root.insertAdjacentHTML('beforeend', `<div data-canvas-block="${id}"><div aria-label="Lista">contenido</div></div>`)
  document.body.append(root)
  return { current: root }
}

const screenWith = (n: number): Screen => {
  const s = newProject('movil', 'Mi Tienda').screens[0]
  return { ...s, blocks: Array.from({ length: n }, () => newBlock('movil.lista', {})) }
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('useBuildAnimation', () => {
  it('con movimiento reducido no crea animaciones y el bloque nuevo se ve de inmediato', () => {
    motion(true)
    const timeline = vi.spyOn(gsap, 'timeline')
    const from = vi.spyOn(gsap, 'from')
    const one = screenWith(1)
    const two = { ...one, blocks: [...one.blocks, newBlock('movil.lista', {})] }
    const root = stage(two.blocks.map((b) => b.id))
    const { rerender } = renderHook(({ s }) => (useBuildAnimation(root, s), useEntrance(root)), { initialProps: { s: one } })
    rerender({ s: two })
    expect(timeline).not.toHaveBeenCalled()
    expect(from).not.toHaveBeenCalled()
    const body = root.current.querySelector<HTMLElement>(`[data-canvas-block="${two.blocks[1].id}"] > div`)!
    expect(body.style.clipPath).toBe('')
    expect(root.current.querySelectorAll('span')).toHaveLength(0)
  })

  it('sin movimiento reducido anima solo el bloque añadido, no la carga ni el cambio de pantalla', () => {
    motion(false)
    const timeline = vi.spyOn(gsap, 'timeline')
    const one = screenWith(1)
    const two = { ...one, blocks: [...one.blocks, newBlock('movil.lista', {})] }
    const root = stage(two.blocks.map((b) => b.id))
    const { rerender } = renderHook(({ s }) => useBuildAnimation(root, s), { initialProps: { s: one } })
    expect(timeline).not.toHaveBeenCalled()
    rerender({ s: two })
    expect(timeline).toHaveBeenCalledTimes(1)
    rerender({ s: { ...screenWith(3), id: 'otra' } })
    expect(timeline).toHaveBeenCalledTimes(1)
  })
})
