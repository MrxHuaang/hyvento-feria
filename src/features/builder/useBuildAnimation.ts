// Engraved-style build animations (same language as the landing's MiniSite): a new block shows up as a
// dashed outline with its name, then its content is revealed top to bottom. Skipped entirely with
// prefers-reduced-motion. Order changes are not animated here: dnd-kit owns them.
import gsap from 'gsap'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { Screen } from '../projects/domain/project'
import { reducedMotion } from '../../shared/lib/motion'

const BLUE = '#2f7bff'

function build(el: HTMLElement): gsap.core.Timeline {
  const body = el.firstElementChild as HTMLElement | null
  const tag = document.createElement('span')
  tag.textContent = body?.getAttribute('aria-label') ?? '' // text node only, never HTML
  tag.setAttribute('aria-hidden', 'true')
  Object.assign(tag.style, {
    position: 'absolute', inset: '0', display: 'grid', placeItems: 'center', pointerEvents: 'none', zIndex: '5',
    outline: `1px dashed ${BLUE}`, outlineOffset: '-1px', color: BLUE,
    font: '600 10px/1 var(--font-sans, sans-serif)', letterSpacing: '0.14em', textTransform: 'uppercase',
  })
  el.append(tag)
  return gsap
    .timeline({ onComplete: () => tag.remove(), onInterrupt: () => tag.remove() })
    .fromTo(tag, { opacity: 0 }, { opacity: 1, duration: 0.25 })
    .fromTo(body, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'expo.out', clearProps: 'clipPath' }, 0.25)
    .to(tag, { opacity: 0, duration: 0.4 }, 0.75)
}

/** Animates the blocks that appear in `screen` since the last render (not on load or on a screen change). */
export function useBuildAnimation(root: RefObject<HTMLElement | null>, screen: Screen) {
  const prev = useRef<{ screenId: string; ids: string[] } | null>(null)
  useLayoutEffect(() => {
    const ids = screen.blocks.map((b) => b.id)
    const before = prev.current
    prev.current = { screenId: screen.id, ids }
    if (!before || before.screenId !== screen.id || reducedMotion()) return
    const added = ids.filter((id) => !before.ids.includes(id))
    const tls = added.flatMap((id) => {
      const el = root.current?.querySelector<HTMLElement>(`[data-canvas-block="${id}"]`)
      return el ? [build(el)] : []
    })
    return () => tls.forEach((t) => t.progress(1).kill())
  }, [root, screen])
}

/** Frame and panels come in once when the editor opens. */
export function useEntrance(root: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const el = root.current
    if (!el || reducedMotion()) return
    const tween = gsap.from(el.children, { opacity: 0, duration: 0.6, ease: 'expo.out', stagger: 0.07, clearProps: 'opacity' })
    return () => void tween.progress(1).kill()
  }, [root])
}
