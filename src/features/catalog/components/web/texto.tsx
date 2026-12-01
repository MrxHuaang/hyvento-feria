import { TextAlignLeft } from '@phosphor-icons/react'
import { define } from '../../define'

export default define({
  id: 'web.texto',
  platforms: ['web'],
  category: 'contenido',
  name: 'Texto',
  hint: 'Título y párrafo en dos columnas',
  icon: TextAlignLeft,
  fields: [
    { key: 'titulo', label: 'Título', kind: 'texto', max: 80 },
    { key: 'cuerpo', label: 'Párrafo', kind: 'parrafo', max: 600 },
  ],
  defaults: ({ projectName }) => ({
    titulo: `Por qué ${[...projectName].slice(0, 40).join('') || 'nosotros'}`,
    cuerpo:
      'Llevamos años haciendo lo mismo, cada vez mejor. Cuidamos cada detalle para que tu experiencia sea sencilla desde el primer contacto. Ven y compruébalo.',
  }),
  price: 120000,
  days: 1,
  Render: ({ props }) => (
    <div className="grid gap-4 px-5 py-10 text-[var(--s-ink)] @md:grid-cols-[1fr_1.1fr] @md:gap-10 @2xl:px-10 @2xl:py-14">
      <p className="site-head min-w-0 break-words text-[length:1.6em] leading-[1.05] @md:text-[length:2em]">{props.titulo}</p>
      <p className="min-w-0 max-w-[58ch] break-words text-[0.9em] leading-relaxed opacity-80">{props.cuerpo}</p>
    </div>
  ),
})
