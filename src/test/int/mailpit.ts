// Ayudante de pruebas de integración (entorno node): lee los correos de Mailpit por su API HTTP.
const BASE = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms))

export interface Correo {
  subject: string
  html: string
  /** Primer enlace hacia /verificar o /restablecer, con `&amp;` desescapado. */
  link: string
}

/** Último correo recibido por `to`; reintenta 20 × 250 ms y lanza si no llega. */
export async function ultimoCorreo(to: string): Promise<Correo> {
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`${BASE}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)
    const { messages } = (await res.json()) as { messages: { ID: string; Subject: string }[] }
    if (messages.length > 0) {
      // La búsqueda devuelve del más reciente al más antiguo.
      const m = messages[0]
      const det = (await (await fetch(`${BASE}/api/v1/message/${m.ID}`)).json()) as { HTML: string }
      const html = det.HTML
      const href = html.match(/href="([^"]*\/(?:verificar|restablecer)\?[^"]*)"/)?.[1] ?? ''
      return { subject: m.Subject, html, link: href.replaceAll('&amp;', '&') }
    }
    await dormir(250)
  }
  throw new Error(`Mailpit: no llegó correo para ${to}`)
}

export async function borrarCorreos(): Promise<void> {
  await fetch(`${BASE}/api/v1/messages`, { method: 'DELETE' })
}
