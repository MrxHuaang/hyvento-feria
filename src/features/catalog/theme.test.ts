import { describe, expect, it } from 'vitest'
import { themeVars } from './theme'

const base = { font: 'moderna', radius: 'suave' } as const
const pal = { primario: '#c9f23a', acento: '#d4577a', fondo: '#fbf8f2', texto: '#1a1611' }
const vars = (p = pal) => themeVars({ ...base, palette: p }) as Record<string, string>

describe('themeVars', () => {
  it('uses dark text on a light primary colour', () => {
    expect(vars()['--s-on-brand']).toBe('#16110b')
  })
  it('falls back to the ink when the primary is unreadable on the background', () => {
    const v = vars()
    expect(v['--s-brand']).toBe('#c9f23a')
    expect(v['--s-accent']).toBe('#1a1611')
  })
  it('keeps a readable primary as accent and exposes the second colour', () => {
    const v = vars({ ...pal, primario: '#27408b' })
    expect(v['--s-accent']).toBe('#27408b')
    expect(v['--s-second']).toBe('#d4577a')
  })
  it('replaces non-hex colours with defaults', () => {
    const v = vars({ primario: 'red;x:y', acento: 'url(x)', fondo: '#FFF', texto: 'javascript:1' })
    for (const k of ['--s-brand', '--s-second', '--s-bg', '--s-ink']) expect(v[k]).toMatch(/^#[0-9a-f]{6}$/)
  })
  it('translates font and radius by table', () => {
    const v = themeVars({ palette: pal, font: 'cartel', radius: 'pildora' }) as Record<string, string>
    expect(v['--s-head-case']).toBe('uppercase')
    expect(v['--s-rb']).toBe('999px')
  })
})
