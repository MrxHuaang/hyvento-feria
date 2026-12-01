import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const motion = vi.hoisted(() => ({ reduced: false }))
vi.mock('../lib/scroll', () => ({ reducedMotion: () => motion.reduced, touchDevice: false, lenis: null, goTo: vi.fn() }))

import { ROTATE_MS, SAMPLES, Showcase } from './Showcase'

const CONTROLS = 'button, a[href], input, textarea, select, [contenteditable], [tabindex]'

// jsdom has no IntersectionObserver: this one reports the stage as on screen right away
class OnScreen {
  cb: IntersectionObserverCallback
  constructor(cb: IntersectionObserverCallback) {
    this.cb = cb
  }
  observe(target: Element) {
    this.cb([{ isIntersecting: true, target } as IntersectionObserverEntry], this as unknown as IntersectionObserver)
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}

function mount() {
  const { container } = render(<Showcase />)
  const section = container.querySelector<HTMLElement>('#estudio')!
  const stage = section.querySelector<HTMLElement>('[inert]')!
  return { section, stage }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IntersectionObserver', OnScreen)
  motion.reduced = false
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Showcase', () => {
  it('holds no control inside the stage in any state of the rotation', () => {
    const { stage } = mount()
    expect(SAMPLES.length).toBeGreaterThanOrEqual(3)
    for (let i = 0; i < SAMPLES.length; i++) {
      expect(stage.dataset.sample).toBe(String(i))
      expect(stage.querySelectorAll(CONTROLS)).toHaveLength(0)
      act(() => vi.advanceTimersByTime(ROTATE_MS))
    }
    // and wraps back to the first sample
    expect(stage.dataset.sample).toBe('0')
  })

  it('hides the stage from input and assistive tech', () => {
    const { stage } = mount()
    expect(stage).toHaveAttribute('inert')
    expect(stage).toHaveAttribute('aria-hidden', 'true')
  })

  it('has one control outside the stage: the link to /app', () => {
    const { section, stage } = mount()
    const outside = Array.from(section.querySelectorAll(CONTROLS)).filter((el) => !stage.contains(el))
    expect(outside).toHaveLength(1)
    expect(outside[0].tagName).toBe('A')
    expect(outside[0]).toHaveAttribute('href', '/app')
    expect(outside[0]).toHaveTextContent('Crear mi proyecto')
  })

  it('says what it does, for whom and how it is used', () => {
    mount()
    // `hidden`: the entrance animation keeps the text invisible until it scrolls into view
    expect(screen.getByRole('heading', { level: 2, hidden: true })).toHaveTextContent('Arma tu aplicación web, de escritorio o móvil con piezas reales')
    expect(screen.getByText(/Para quien tiene un negocio o una idea y aún no sabe explicarla a un desarrollador/)).toBeInTheDocument()
    for (const step of ['Elige la plataforma', 'Arrastra los componentes', 'Envía tu idea a Hyvento']) expect(screen.getByText(step)).toBeInTheDocument()
    expect(screen.getByText('Crear mi proyecto').closest('a')).toHaveAttribute('href', '/app')
  })

  it('stays on one sample with reduced motion', () => {
    motion.reduced = true
    const { stage } = mount()
    act(() => vi.advanceTimersByTime(ROTATE_MS * 3))
    expect(stage.dataset.sample).toBe('0')
    expect(stage.querySelectorAll(CONTROLS)).toHaveLength(0)
  })
})
