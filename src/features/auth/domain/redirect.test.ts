import { describe, expect, it } from 'vitest'
import { safeReturnTo, saveReturnTo, takeReturnTo } from './redirect.ts'

const O = 'https://hyvento.test'
const ID = '123e4567-e89b-42d3-a456-426614174000'

describe('safeReturnTo', () => {
  it('keeps the allowed paths and drops search and hash', () => {
    expect(safeReturnTo('/app', O)).toBe('/app')
    expect(safeReturnTo(`/app/p/${ID}`, O)).toBe(`/app/p/${ID}`)
    expect(safeReturnTo(`/app/p/${ID}?x=1#y`, O)).toBe(`/app/p/${ID}`)
    expect(safeReturnTo(`${O}/app`, O)).toBe('/app')
  })
  it.each(['https://malo.test', '//malo.test', '/\\malo.test', '/app/../acceso', '/app/p/../../verificar', '/app@malo.test', '/acceso', '', 'javascript:alert(1)', '/app/p/abc'])(
    '%j -> /app',
    (v) => expect(safeReturnTo(v, O)).toBe('/app'),
  )
  it('handles null', () => expect(safeReturnTo(null, O)).toBe('/app'))
})

describe('saveReturnTo / takeReturnTo', () => {
  const mem = () => {
    const m = new Map<string, string>()
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
  }
  it('is consumed once', () => {
    const s = mem()
    saveReturnTo(`/app/p/${ID}`, O, s)
    expect(takeReturnTo(O, s)).toBe(`/app/p/${ID}`)
    expect(takeReturnTo(O, s)).toBe('/app')
  })
  it('revalidates what was stored', () => {
    const s = mem()
    s.setItem('hyvento:return-to', 'https://malo.test')
    expect(takeReturnTo(O, s)).toBe('/app')
  })
  it('tolerates failing storage', () => {
    const bad = {
      getItem: () => {
        throw new Error('x')
      },
      setItem: () => {
        throw new Error('x')
      },
      removeItem: () => {},
    }
    expect(() => saveReturnTo('/app', O, bad)).not.toThrow()
    expect(takeReturnTo(O, bad)).toBe('/app')
  })
  it('works on the default sessionStorage', () => {
    saveReturnTo('/app', O)
    expect(takeReturnTo(O)).toBe('/app')
  })
})
