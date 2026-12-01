import type { ComponentDef } from './types'

const ID = /^(web|escritorio|movil|comun)\.[a-z0-9-]{1,40}$/
const KEY = /^[a-z][a-zA-Z0-9]{0,31}$/

function check(def: ComponentDef): void {
  const fail = (m: string): never => {
    throw new Error(`define(${def.id}): ${m}`)
  }
  if (!ID.test(def.id)) fail('id sin prefijo válido (web., escritorio., movil. o comun.)')
  const seen = new Set<string>()
  const values = def.defaults({ projectName: 'Prueba' })
  for (const f of def.fields) {
    if (!KEY.test(f.key)) fail(`clave de campo inválida «${f.key}»`)
    if (seen.has(f.key)) fail(`clave de campo repetida «${f.key}»`)
    seen.add(f.key)
    if (f.max !== undefined && f.max > 600) fail(`max de «${f.key}» supera 600`)
    if (typeof values[f.key] !== 'string') fail(`defaults sin valor para «${f.key}»`)
    if (f.kind === 'opcion' && !f.options?.some(([v]) => v === values[f.key])) fail(`opción por defecto de «${f.key}» no está entre las opciones`)
  }
}

/** Identity that validates the definition in development and tests. */
export function define(def: ComponentDef): ComponentDef {
  if (import.meta.env.DEV || import.meta.env.MODE === 'test') check(def)
  return def
}
