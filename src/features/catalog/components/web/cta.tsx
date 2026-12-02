import { Megaphone } from '@phosphor-icons/react'
import { define } from '../../define'
import { btn } from '../../kit'

export default define({
  id: 'web.cta',
  platforms: ['web'],
  category: 'estructura',
  name: 'Llamada a la acción',
  hint: 'Una frase y un botón para cerrar la página',
  icon: Megaphone,
  fields: [
    { key: 'titulo', label: 'Frase', kind: 'texto', max: 80 },
    { key: 'boton', label: 'Texto del botón', kind: 'texto', max: 24 },
  ],
  defaults: () => ({ titulo: '¿Listo para probar?', boton: 'Empezar ahora' }),
  price: 120000,
  days: 1,
  Render: ({ props }) => (
    <div className="flex flex-col items-center gap-5 px-5 py-12 text-center text-[var(--s-ink)] @2xl:gap-6 @2xl:py-20">
      <p className="site-head max-w-[16ch] break-words text-[length:2.2em] leading-[0.98] @2xl:text-[length:3.2em]">{props.titulo}</p>
      <span className={`${btn} px-6 py-3`}>{props.boton}</span>
    </div>
  ),
})
