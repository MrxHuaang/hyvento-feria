import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { pts } from '../../lib/config'
import { reducedMotion } from '../lib/motion'

/** Number that rolls to its new value. Writes to the DOM directly, no re-render per frame. */
export function Money({ value, className = '' }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const current = useRef({ v: value })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reducedMotion()) {
      current.current.v = value
      el.textContent = pts(value)
      return
    }
    const tween = gsap.to(current.current, { v: value, duration: 0.9, ease: 'expo.out', onUpdate: () => (el.textContent = pts(current.current.v)) })
    return () => {
      tween.kill()
    }
  }, [value])
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {pts(value)}
    </span>
  )
}
