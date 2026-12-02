// Screen-reader announcements in Spanish (plan.md §9.3). Pure. `index` params are 0-based zone indexes
// (as resolveDrop/dropSlots give them); the spoken positions are 1-based.
// Impersonal phrasing («Se tomó «Mapa»») so the catalogue's masculine and feminine names all agree.

/** Keyboard reorder: picked up. */
export const announcePick = (name: string): string => `Se tomó «${name}»`
/** Keyboard reorder: moved to `index` of `total` items. */
export const announceMove = (name: string, index: number, total: number): string =>
  `«${name}» en la posición ${index + 1} de ${total}`
/** Keyboard reorder: dropped. */
export const announceDrop = (name: string, index: number, total: number): string =>
  `Se soltó «${name}» en la posición ${index + 1} de ${total}`
export const announceCancel = (): string => 'Movimiento cancelado'
/** Library placement: card taken, or target changed (`total` = number of slots). */
export const announceLibTarget = (name: string, index: number, total: number): string =>
  `Se tomó «${name}». Posición ${index + 1} de ${total}`
/** Library placement: component added at `index`. */
export const announceLibAdded = (name: string, index: number): string =>
  `Se añadió «${name}» en la posición ${index + 1}`
