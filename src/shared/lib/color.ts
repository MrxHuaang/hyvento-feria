/** Only `#rrggbb` in lower case counts as a hex colour. */
export const isHex = (v: string) => /^#[0-9a-f]{6}$/.test(v)

export const luminance = (hex: string) => {
  const h = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** WCAG contrast ratio between two hex colours. */
export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** The brand colour when it can be read as text on `surface`, otherwise the fallback. */
export const readable = (brand: string, surface: string, fallback: string) => (contrast(brand, surface) >= 3 ? brand : fallback)

/** Dark or cream text, whichever reads better on the given hex colour. */
export const onColor = (hex: string) => (luminance(hex) > 0.36 ? '#16110b' : '#fbf6ea')

export type Hsv = { h: number; s: number; v: number }

/** Hex to HSV: h in degrees 0-360, s and v in 0-1. */
export function hexToHsv(hex: string): Hsv {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const d = max - Math.min(r, g, b)
  let h = 0
  if (d) {
    if (max === r) h = ((g - b) / d + 6) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
  }
  return { h: h * 60, s: max ? d / max : 0, v: max }
}

/** HSV (h 0-360, s and v 0-1) to lower-case `#rrggbb`. */
export function hsvToHex({ h, s, v }: Hsv) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return '#' + [f(5), f(3), f(1)].map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('')
}
