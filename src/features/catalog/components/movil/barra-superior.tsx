import { Bell, CaretLeft, DotsThree, Heart, Layout, MagnifyingGlass, ShareNetwork } from '@phosphor-icons/react'
import { define } from '../../define'
import { iconTap, muted } from '../../kit'

// Translucent chip for icons laid over an image (transparente).
const chip = `${iconTap} bg-[color-mix(in_srgb,var(--s-bg)_85%,transparent)] shadow-[0_2px_8px_color-mix(in_srgb,var(--s-ink)_20%,transparent)]`

export default define({
  id: 'movil.barra-superior',
  platforms: ['movil'],
  category: 'navegacion',
  zone: 'superior',
  name: 'Barra superior',
  hint: 'Centrada, título grande, con buscador o transparente',
  icon: Layout,
  fields: [
    { key: 'titulo', label: 'Título de la pantalla', kind: 'texto', max: 28 },
    {
      key: 'estilo',
      label: 'Estilo',
      kind: 'opcion',
      implicit: true,
      options: [
        ['centrada', 'Centrada con atrás y acción'],
        ['grande', 'Título grande'],
        ['buscador', 'Con buscador'],
        ['transparente', 'Transparente sobre la portada'],
      ],
    },
  ],
  // `estilo` came later and is implicit: a block without it shows 'centrada', the look it had.
  defaults: ({ projectName }) => ({ titulo: [...projectName].slice(0, 28).join('') || 'Mis pedidos', estilo: 'centrada' }),
  price: 120000,
  days: 1,
  Render: ({ props }) => {
    if (props.estilo === 'transparente') {
      // Lies over the first content block (usually a cover image): no height of its own.
      return (
        <div className="relative z-10 -mb-14 flex h-14 items-center gap-2 px-2 text-[var(--s-ink)]">
          <span className={chip}><CaretLeft aria-hidden="true" size={20} weight="bold" /></span>
          <span className="flex-1" />
          <span className={chip}><ShareNetwork aria-hidden="true" size={20} /></span>
          <span className={chip}><Heart aria-hidden="true" size={20} /></span>
        </div>
      )
    }
    if (props.estilo === 'grande') {
      return (
        <div className="border-b border-[var(--s-soft)] bg-[var(--s-bg)] pb-3 text-[var(--s-ink)]">
          <div className="flex h-11 items-center justify-end px-2">
            <span className={iconTap}><MagnifyingGlass aria-hidden="true" size={22} /></span>
            <span className={`${iconTap} relative`}>
              <Bell aria-hidden="true" size={22} />
              <span className="absolute top-2.5 right-3 size-2 rounded-full bg-[var(--s-brand)]" />
            </span>
          </div>
          <p className="site-head truncate px-4 text-[length:2em] leading-[1.1] tracking-tight">{props.titulo}</p>
        </div>
      )
    }
    if (props.estilo === 'buscador') {
      return (
        <div className="flex flex-col gap-2 border-b border-[var(--s-soft)] bg-[var(--s-bg)] px-4 pb-3 text-[var(--s-ink)]">
          <div className="flex h-11 items-center gap-2">
            <span className="site-head min-w-0 flex-1 truncate text-[length:1.25em]">{props.titulo}</span>
            <span className="size-9 shrink-0 rounded-full bg-[var(--s-soft)]" />
          </div>
          <div className={`flex min-h-11 items-center gap-2 bg-[var(--s-soft)] px-3 text-[0.9em] [border-radius:var(--s-rb)]`}>
            <MagnifyingGlass aria-hidden="true" size={18} className="opacity-60" />
            <span className={muted}>Buscar</span>
          </div>
        </div>
      )
    }
    return (
      <div className="flex h-14 items-center border-b border-[var(--s-soft)] bg-[var(--s-bg)] px-1 text-[var(--s-ink)]">
        <span className={`${iconTap} text-[var(--s-accent)]`}><CaretLeft aria-hidden="true" size={22} weight="bold" /></span>
        <span className="site-head min-w-0 flex-1 truncate text-center text-[length:1.05em]">{props.titulo}</span>
        <span className={iconTap}><DotsThree aria-hidden="true" size={24} weight="bold" /></span>
      </div>
    )
  },
})
