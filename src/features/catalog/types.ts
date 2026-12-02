// Declarative component registry types (plan.md §4.5).
import type { ComponentType } from 'react'
import type { Icon } from '@phosphor-icons/react'
import type { Platform } from '../projects/domain/project'

export type Zone = 'superior' | 'lateral' | 'contenido' | 'inferior' | 'flotante' // flotante: over the content, bottom right
export type Category =
  | 'estructura' | 'navegacion' | 'contenido' | 'datos'
  | 'formularios' | 'comercio' | 'comunicacion' | 'personalizado'

export interface Field {
  key: string
  label: string
  kind: 'texto' | 'parrafo' | 'opcion'
  options?: readonly (readonly [value: string, label: string])[]
  max?: number // default 120 (texto) or 600 (parrafo); never more than 600
  // Field added after projects were saved: normalizing never writes it, so opening an old project does not
  // grow it; Render and the inspector read an absent value as the default.
  implicit?: boolean
}

export interface ComponentDef {
  id: string // 'movil.barra-pestanas'
  platforms: readonly Platform[]
  category: Category
  name: string
  hint: string
  icon: Icon
  zone?: Zone // default 'contenido'
  fields: readonly Field[]
  defaults: (ctx: { projectName: string }) => Record<string, string>
  price: number | null // null = quote on request
  days: number
  Render: ComponentType<{ props: Record<string, string>; projectName: string }>
}
