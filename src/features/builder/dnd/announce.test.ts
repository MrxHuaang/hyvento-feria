import { describe, expect, it } from 'vitest'
import {
  announceCancel, announceDrop, announceLibAdded, announceLibTarget, announceMove, announcePick,
} from './announce'

describe('announce', () => {
  it('speaks each event in Spanish with name and 1-based position', () => {
    expect(announcePick('Barra de pestañas')).toBe('Se tomó «Barra de pestañas»')
    expect(announceMove('Lista', 1, 5)).toBe('«Lista» en la posición 2 de 5')
    expect(announceDrop('Lista', 0, 5)).toBe('Se soltó «Lista» en la posición 1 de 5')
    expect(announceCancel()).toBe('Movimiento cancelado')
    expect(announceLibTarget('Lista', 2, 4)).toBe('Se tomó «Lista». Posición 3 de 4')
    expect(announceLibAdded('Lista', 2)).toBe('Se añadió «Lista» en la posición 3')
  })

  it('agrees with masculine names too (impersonal phrasing)', () => {
    expect(announcePick('Mapa')).toBe('Se tomó «Mapa»')
    expect(announceLibAdded('Personalizado', 0)).toBe('Se añadió «Personalizado» en la posición 1')
  })
})
