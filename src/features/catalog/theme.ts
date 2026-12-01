import type { CSSProperties } from 'react'
import { FONTS, RADII } from '../../lib/config'
import { isHex, onColor, readable } from '../../shared/lib/color'
import type { ProjectDoc } from '../projects/domain/project'

const FALLBACK = { primario: '#2f7bff', acento: '#c8a15a', fondo: '#ffffff', texto: '#16110b' }

/** `--s-*` variables of a project theme. Only validated hex colours and table lookups reach styles. */
export function themeVars({ palette, font, radius }: Pick<ProjectDoc, 'palette' | 'font' | 'radius'>): CSSProperties {
  const pick = (k: keyof typeof FALLBACK) => (isHex(palette[k]) ? palette[k] : FALLBACK[k])
  const brand = pick('primario')
  const bg = pick('fondo')
  const ink = pick('texto')
  return {
    '--s-bg': bg,
    '--s-ink': ink,
    // soft surface: ink at low alpha, so it works on light and dark backgrounds
    '--s-soft': `color-mix(in srgb, ${ink} 7%, transparent)`,
    '--s-brand': brand,
    '--s-on-brand': onColor(brand),
    '--s-second': pick('acento'),
    // brand used as text: only where it can be read on the background, else the ink
    '--s-accent': readable(brand, bg, ink),
    '--s-body': "'Host Grotesk Variable', sans-serif",
    '--s-r': RADII[radius].box,
    '--s-rb': RADII[radius].btn,
    ...FONTS[font].vars,
  } as CSSProperties
}
