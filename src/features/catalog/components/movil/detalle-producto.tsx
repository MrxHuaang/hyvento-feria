import { Heart, Star, Truck } from '@phosphor-icons/react'
import { define } from '../../define'
import { Hatch, btn, muted } from '../../kit'

const tallas = ['S', 'M', 'L', 'XL']

export default define({
  id: 'movil.detalle-producto',
  platforms: ['movil'],
  category: 'comercio',
  name: 'Detalle de producto',
  hint: 'Imagen, precio, tallas y botón de compra',
  icon: Star,
  fields: [
    { key: 'producto', label: 'Nombre del producto', kind: 'texto', max: 50 },
    { key: 'precio', label: 'Precio', kind: 'texto', max: 20 },
    { key: 'descripcion', label: 'Descripción', kind: 'parrafo', max: 200 },
    { key: 'accion', label: 'Texto del botón', kind: 'texto', max: 24 },
  ],
  defaults: ({ projectName }) => ({
    producto: 'Chaqueta de lana merino',
    precio: '$ 289.000',
    descripcion: `Abrigo ligero y cálido, pensado para el día a día. Disponible solo en ${projectName}.`,
    accion: 'Agregar al carrito',
  }),
  price: 280000,
  days: 3,
  Render: ({ props }) => (
    <div className="@container text-[var(--s-ink)]">
      <div className="@md:grid @md:grid-cols-2 @md:gap-6 @md:p-4">
        <div className="relative aspect-[4/3] overflow-hidden @md:aspect-square @md:[border-radius:var(--s-r)]">
          <Hatch className="h-full" />
          <span className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--s-bg)]">
            <Heart aria-hidden="true" size={20} />
          </span>
        </div>
        <div className="flex flex-col gap-3 px-4 py-4 @md:px-0">
          <div className="flex items-start justify-between gap-3">
            <p className="site-head text-[length:1.25em] leading-tight">{props.producto}</p>
            <p className="shrink-0 text-[1.1em] font-bold text-[var(--s-brand)]">{props.precio}</p>
          </div>
          <div className={`flex items-center gap-1 text-[0.75em] ${muted}`}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} aria-hidden="true" size={14} weight={i < 4 ? 'fill' : 'regular'} />
            ))}
            <span className="ml-1">4,0 · 128 reseñas</span>
          </div>
          <p className={`text-[0.85em] leading-relaxed ${muted}`}>{props.descripcion}</p>
          <div className="flex gap-2">
            {tallas.map((t, i) => (
              <span
                key={t}
                className={`flex h-11 w-11 items-center justify-center border text-[0.85em] font-semibold [border-radius:var(--s-rb)] ${i === 1 ? 'border-[var(--s-brand)] bg-[var(--s-brand)] text-[var(--s-on-brand)]' : 'border-[var(--s-soft)]'}`}
              >
                {t}
              </span>
            ))}
          </div>
          <div className={`flex items-center gap-2 text-[0.75em] ${muted}`}>
            <Truck aria-hidden="true" size={16} /> Envío gratis desde $ 150.000
          </div>
          <span className={`${btn} flex min-h-11 items-center justify-center text-center`}>{props.accion}</span>
        </div>
      </div>
    </div>
  ),
})
