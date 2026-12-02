// Paint-only view of a screen: platform frame + theme + zones (plan.md §4.5). No selection, no drag, no data.
import type { ReactNode } from 'react'
import { REGISTRY } from '../catalog/registry'
import { themeVars } from '../catalog/theme'
import type { ComponentDef } from '../catalog/types'
import type { Block, ProjectDoc, Screen } from '../projects/domain/project'
import { layout, type Zone } from '../projects/domain/zones'
import { BrowserFrame } from './frames/BrowserFrame'
import { PhoneFrame } from './frames/PhoneFrame'
import { WindowFrame } from './frames/WindowFrame'

export type Resolve = (type: string) => ComponentDef | undefined

const defaultResolve: Resolve = (t) => REGISTRY.get(t)

/** The frame of the document's platform; children live in a container-query context. */
export function FrameFor({ doc, children }: { doc: ProjectDoc; children: ReactNode }) {
  if (doc.platform === 'movil') return <PhoneFrame>{children}</PhoneFrame>
  if (doc.platform === 'escritorio') return <WindowFrame name={doc.name}>{children}</WindowFrame>
  return <BrowserFrame name={doc.name}>{children}</BrowserFrame>
}

export function ScreenView({
  doc,
  screen,
  resolve = defaultResolve,
  renderBlock,
  className = '',
}: {
  doc: ProjectDoc
  screen: Screen
  resolve?: Resolve
  renderBlock?: (block: Block, content: ReactNode, zone: Zone) => ReactNode
  className?: string
}) {
  const zones = layout(screen, resolve)
  const paint = (zone: Zone) =>
    zones[zone]
      .filter((b) => !b.hidden)
      .map((b) => {
        const def = resolve(b.type)
        const content = (
          <div data-block-id={b.id} inert>
            {def ? (
              <def.Render props={b.props} projectName={doc.name} />
            ) : (
              <div className="m-2 border border-dashed border-current/30 p-3 text-center text-xs opacity-60">Componente no disponible</div>
            )}
          </div>
        )
        return <div key={b.id} className="contents">{renderBlock ? renderBlock(b, content, zone) : content}</div>
      })

  const top = paint('superior')
  const side = paint('lateral')
  const main = paint('contenido')
  const bottom = paint('inferior')
  const float = paint('flotante')
  const empty = !top.length && !side.length && !main.length && !bottom.length && !float.length

  return (
    <FrameFor doc={doc}>
      <div
        style={{ ...themeVars(doc), background: 'var(--s-bg)', color: 'var(--s-ink)', fontFamily: 'var(--s-body)' }}
        className={`flex h-full min-h-0 min-w-0 flex-col ${className}`}
      >
        {/* Stacked over the content row: a transparent top bar lies over the cover and must take the click there. */}
        {top.length > 0 && <div data-zone="superior" className="relative z-10 shrink-0">{top}</div>}
        {/* Side panel on the left only when the frame fits both (42rem, frame container query); below, a top
            strip. The content zone is its own container: its blocks pick their wide variants by the room they
            actually get, not by the frame's width (B1: 14 rem of side panel left them ~230 px). */}
        <div className="relative flex min-h-0 min-w-0 flex-1 @max-2xl:flex-col">
          {side.length > 0 && (
            <aside data-zone="lateral" className="w-56 shrink-0 overflow-y-auto @max-2xl:max-h-[40%] @max-2xl:w-full">{side}</aside>
          )}
          <main data-zone="contenido" className="@container min-h-0 min-w-0 flex-1 overflow-y-auto">
            {empty ? (
              <p className="grid h-full min-h-40 place-items-center p-6 text-center text-sm opacity-50">Arrastra o toca un componente para empezar</p>
            ) : (
              main
            )}
          </main>
          {/* Floating layer (an assistant button): over the content, above the bottom bar. The outer layer spans
              the row and is a size container that lets clicks through: its blocks size themselves with cqw/cqh so
              they never leave the frame, however short the row is. */}
          {float.length > 0 && (
            <div className="pointer-events-none absolute inset-3 z-10 flex flex-col items-end justify-end [container-type:size]">
              <div data-zone="flotante" className="pointer-events-auto flex max-w-full flex-col items-end gap-2">{float}</div>
            </div>
          )}
        </div>
        {bottom.length > 0 && <div data-zone="inferior" className="shrink-0">{bottom}</div>}
      </div>
    </FrameFor>
  )
}
