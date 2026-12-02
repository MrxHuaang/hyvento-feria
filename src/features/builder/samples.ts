// Sample projects the landing showcase paints (plan.md §9.7). Fixed ids keep the render deterministic.
// The phone sample also shows the large title bar and the floating assistant (samples.test checks every type exists).
import type { Block, ProjectDoc } from '../projects/domain/project'

// Constant UUID v4 shaped ids: the counter is the only variable part.
const id = (n: number) => `5a3c0de1-0000-4000-8000-${String(n).padStart(12, '0')}`
const block = (n: number, type: string, props: Record<string, string>): Block => ({ id: id(n), type, props })

const web: ProjectDoc = {
  version: 1,
  platform: 'web',
  name: 'Café La Molienda',
  palette: { primario: '#7a4a2b', acento: '#c8812f', fondo: '#f6efe4', texto: '#2a1a10' },
  font: 'elegante',
  radius: 'suave',
  screens: [
    {
      id: id(1),
      name: 'Inicio',
      blocks: [
        block(2, 'web.barra-navegacion', { marca: 'Café La Molienda', enlaces: 'Carta, Tostión, Visítanos', boton: 'Reservar mesa' }),
        block(3, 'web.hero', {
          titulo: 'Café de origen, tostado cada mañana',
          subtitulo: 'Granos de pequeños productores del Huila, molidos al momento y servidos con pan recién horneado.',
          boton: 'Ver la carta',
          disposicion: 'dividida',
        }),
        block(4, 'comun.personalizado', { titulo: 'Catas los sábados', descripcion: 'Prueba tres cafés de temporada con quien los tuesta.' }),
      ],
    },
  ],
}

const escritorio: ProjectDoc = {
  version: 1,
  platform: 'escritorio',
  name: 'Inventario Taller Ruiz',
  palette: { primario: '#2f6fed', acento: '#f0a63a', fondo: '#171b24', texto: '#e8ecf4' },
  font: 'tecnica',
  radius: 'recto',
  screens: [
    {
      id: id(11),
      name: 'Existencias',
      blocks: [
        block(12, 'escritorio.barra-menu', { menus: 'Archivo, Inventario, Proveedores, Informes, Ayuda' }),
        block(13, 'escritorio.barra-herramientas', { accion: 'Nuevo repuesto', busqueda: 'Buscar por referencia…' }),
        block(14, 'escritorio.tabla', { encabezados: 'Cliente, Ciudad, Total, Estado', elegida: '3' }),
      ],
    },
  ],
}

const movil: ProjectDoc = {
  version: 1,
  platform: 'movil',
  name: 'Turnos Barbería Norte',
  palette: { primario: '#0f766e', acento: '#e0a82e', fondo: '#f7f8f6', texto: '#14201f' },
  font: 'amable',
  radius: 'pildora',
  screens: [
    {
      id: id(21),
      name: 'Turnos',
      blocks: [
        block(22, 'movil.barra-superior', { titulo: 'Tus turnos', estilo: 'grande' }),
        block(23, 'movil.lista', { encabezado: 'Tus turnos y pedidos', detalle: 'Corte y barba, hoy 4:30 p. m.' }),
        block(24, 'movil.barra-pestanas', { cantidad: '4', activa: '2', estilo: 'clasica' }),
        block(25, 'comun.agente', { variante: 'saludo', nombre: 'Barbería Norte', saludo: '¿Agendamos tu próximo corte?' }),
      ],
    },
  ],
}

/** The three platforms, in the order the showcase rotates through them. */
export const SAMPLE_PROJECTS: ProjectDoc[] = [web, escritorio, movil]
