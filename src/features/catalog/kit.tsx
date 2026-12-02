// Minimal pieces shared by the catalog components. Only `var(--s-*)`, no literal colours.
// Controls are decorative: use span/div, never button, a or input (plan.md §4.5).

export const pad = 'px-5 py-4'
export const sect = 'border-b border-[var(--s-soft)] ' + pad
export const title = 'site-head text-[length:1.25em] leading-tight text-[var(--s-ink)]'
export const muted = 'text-[var(--s-ink)] opacity-60'
/** Brand-coloured pill for a `span` that looks like a button. */
export const btn =
  'inline-block bg-[var(--s-brand)] px-4 py-2 text-[0.8em] font-semibold text-[var(--s-on-brand)] [border-radius:var(--s-rb)]'

/** Engraved hatch standing in for an image; coloured by the theme variables. */
export function Hatch({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={`block w-full text-[var(--s-ink)] ${className}`} preserveAspectRatio="none" viewBox="0 0 120 80">
      <defs>
        <pattern id="catalog-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeWidth="0.8" opacity="0.35" />
        </pattern>
      </defs>
      <rect width="120" height="80" fill="var(--s-soft)" />
      <rect width="120" height="80" fill="url(#catalog-hatch)" />
      <rect x="0.5" y="0.5" width="119" height="79" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" />
    </svg>
  )
}

// Mobile pieces (8 pt grid, 44 px touch targets). Decorative spans, like `btn`.
/** Small uppercase label above a title. */
export const eyebrow = 'text-[0.7em] font-semibold uppercase tracking-[0.12em] text-[var(--s-accent)]'
/** Full-width primary action, 44 px tall. */
export const btnBlock =
  'flex min-h-11 items-center justify-center bg-[var(--s-brand)] px-5 text-center text-[0.9em] font-semibold text-[var(--s-on-brand)] [border-radius:var(--s-rb)]'
/** Secondary action on the soft surface, 44 px tall. */
export const btnSoft =
  'flex min-h-11 items-center justify-center bg-[var(--s-soft)] px-5 text-center text-[0.9em] font-semibold text-[var(--s-ink)] [border-radius:var(--s-rb)]'
/** Round 44 px icon target. */
export const iconTap = 'flex size-11 shrink-0 items-center justify-center rounded-full'
