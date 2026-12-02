import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const leer = (n: string) => readFileSync(join(process.cwd(), 'supabase/templates', n), 'utf8') // jsdom rompe import.meta.url

describe.each([
  ['confirmacion.html', '/verificar', 'email'],
  ['recuperacion.html', '/restablecer', 'recovery'],
])('%s', (archivo, ruta, tipo) => {
  const html = leer(archivo)

  it('arma el enlace con SiteURL y TokenHash', () => {
    expect(html).toContain('{{ .TokenHash }}')
    expect(html).toContain('{{ .SiteURL }}')
    expect(html).toContain(`{{ .SiteURL }}${ruta}?token_hash={{ .TokenHash }}&type=${tipo}`)
  })

  it('muestra el enlace en texto plano además del botón', () => {
    expect(html.split(`{{ .SiteURL }}${ruta}?token_hash=`).length - 1).toBe(2)
  })

  it('no lleva recursos externos ni datos del usuario', () => {
    for (const prohibido of ['<img', '<script', '<link', '{{ .Data', '{{ .RedirectTo', '{{ .Email']) {
      expect(html.toLowerCase()).not.toContain(prohibido.toLowerCase())
    }
    const urls = html.match(/https?:\/\/[^\s"'<]*/g) ?? []
    expect(urls.filter((u) => !u.startsWith('{{ .SiteURL }}'))).toEqual([])
  })

  it('usa la marca y está en español', () => {
    expect(html).toContain('HYVENTO')
    expect(html).toContain('#16110b')
    expect(html).toContain('#f4ebd9')
    expect(html).toContain('<html lang="es">')
    expect(html).toContain('vence en 1 hora')
    expect(html).toContain('puedes ignorar')
  })
})
