// Motion preferences. Importing this file has no side effects (no Lenis, no GSAP plugins).
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Phones and tablets: native touch scrolling, lighter effects. */
export const touchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches
