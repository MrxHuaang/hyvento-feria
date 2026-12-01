import { describe, expect, it } from 'vitest'
import { contrast, initialState, pts, quote } from './config'

describe('config', () => {
  it('pts shows symbolic eurodollars', () => {
    expect(pts(1_250_000)).toBe('€$ 125')
    expect(pts(0)).toBe('€$ 0')
  })

  it('contrast is 21 for black on white and 1 for equal colours', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
    expect(contrast('#c8a15a', '#c8a15a')).toBeCloseTo(1)
  })

  it('quote adds base, blocks and extras', () => {
    const s = initialState()
    const q = quote(s)
    expect(q.total).toBe(q.base + q.mods.reduce((a, m) => a + m.price, 0))
    expect(q.days).toBeGreaterThanOrEqual(7)
  })
})
