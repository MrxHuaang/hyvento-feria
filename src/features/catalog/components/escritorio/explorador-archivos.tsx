import { FolderOpen, File, Folder } from '@phosphor-icons/react'
import { define } from '../../define'

const carpetas = ['Documentos', 'Imágenes', 'Facturas', 'Contratos']
const archivos = [
  { n: 'Propuesta comercial.pdf', t: 'PDF', m: '2,4 MB', f: '12 mar 2026', d: false },
  { n: 'Fotos del evento', t: 'Carpeta', m: '38 elementos', f: '10 mar 2026', d: true },
  { n: 'Presupuesto.xlsx', t: 'Hoja de cálculo', m: '184 KB', f: '08 mar 2026', d: false },
  { n: 'Logo definitivo.png', t: 'Imagen', m: '620 KB', f: '02 mar 2026', d: false },
  { n: 'Acta de reunión.docx', t: 'Documento', m: '96 KB', f: '27 feb 2026', d: false },
]
const fila = 'grid-cols-[minmax(0,1fr)_auto] @md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)_minmax(0,1fr)_minmax(0,2fr)]'

export default define({
  id: 'escritorio.explorador-archivos',
  platforms: ['escritorio'],
  category: 'datos',
  name: 'Explorador de archivos',
  hint: 'Carpetas y archivos con su ruta',
  icon: FolderOpen,
  fields: [
    { key: 'ruta', label: 'Ruta actual', kind: 'texto', max: 60 },
    { key: 'elegida', label: 'Carpeta activa', kind: 'opcion', options: carpetas.map((c) => [c, c] as const) },
  ],
  defaults: () => ({ ruta: 'Mi unidad / Documentos', elegida: 'Documentos' }),
  price: 400000,
  days: 4,
  Render: ({ props }) => (
    <div className="text-[12px] text-[var(--s-ink)] @md:text-[13px]">
      <p className="truncate border-b border-[var(--s-soft)] bg-[var(--s-soft)] px-4 py-2 font-semibold">{props.ruta}</p>
      <div className="grid @md:grid-cols-[10rem_minmax(0,1fr)]">
        <div className="hidden border-r border-[var(--s-soft)] py-2 @md:block">
          {carpetas.map((c) => (
            <p
              key={c}
              className={`flex items-center gap-2 px-4 py-1.5 ${c === props.elegida ? 'bg-[var(--s-brand)] text-[var(--s-on-brand)]' : ''}`}
            >
              <Folder aria-hidden="true" size={14} />
              <span className="truncate">{c}</span>
            </p>
          ))}
        </div>
        <div>
          <div className={`hidden border-b border-[var(--s-soft)] px-4 py-1.5 font-semibold opacity-70 @md:grid ${fila}`}>
            <span>Nombre</span>
            <span>Tipo</span>
            <span>Tamaño</span>
            <span>Modificado</span>
          </div>
          {archivos.map((a) => (
            <div key={a.n} className={`grid items-center gap-x-3 border-b border-[var(--s-soft)] px-4 py-2 @md:py-1.5 ${fila}`}>
              <span className="flex items-center gap-2 truncate">
                {a.d ? <Folder aria-hidden="true" size={16} className="shrink-0" /> : <File aria-hidden="true" size={16} className="shrink-0" />}
                <span className="truncate">{a.n}</span>
              </span>
              <span className="hidden truncate opacity-70 @md:block">{a.t}</span>
              <span className="truncate opacity-70">{a.m}</span>
              <span className="hidden truncate opacity-70 @md:block">{a.f}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  ),
})
