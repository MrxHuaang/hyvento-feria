import { describe, expect, it } from 'vitest'
import { contrast, hexToHsv, hsvToHex, isHex, onColor, readable } from './color'

describe('color', () => {
  it.each(['#000000', '#ffffff', '#ff0000', '#c8a15a'])('hexToHsv and hsvToHex are inverse for %s', (hex) => {
    expect(hsvToHex(hexToHsv(hex))).toBe(hex)
  })

  it('converts pure red to h=0 s=1 v=1', () => {
    expect(hexToHsv('#ff0000')).toEqual({ h: 0, s: 1, v: 1 })
  })

  it('isHex accepts only lower-case #rrggbb', () => {
    expect(isHex('#c8a15a')).toBe(true)
    for (const bad of ['#fff', '#FFFFFF', 'rojo', '#12345g']) expect(isHex(bad)).toBe(false)
  })

  it('contrast of black on white is 21', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
  })

  it('readable falls back when contrast is under 3', () => {
    expect(readable('#ffffff', '#fefefe', '#000000')).toBe('#000000')
    expect(readable('#000000', '#ffffff', '#ff0000')).toBe('#000000')
  })

  it('onColor picks dark text on light colours and cream on dark', () => {
    expect(onColor('#ffffff')).toBe('#16110b')
    expect(onColor('#000000')).toBe('#fbf6ea')
  })
})
