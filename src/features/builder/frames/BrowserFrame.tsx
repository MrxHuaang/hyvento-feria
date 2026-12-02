import type { ReactNode } from 'react'
import { Scratches } from '../../../components/Art'

/** Simple URL slug from a project name: lowercase ascii letters and digits only. */
const siteSlug = (name: string) =>
  name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '').slice(0, 22) || 'tunegocio'

/** Engraved browser window: bone border, charcoal fill, dots and a URL text (all decorative). */
export function BrowserFrame({ name, children, className = '' }: { name: string; children: ReactNode; className?: string }) {
  return (
    <div data-frame="browser" className={`flex h-full min-h-0 w-full min-w-0 flex-col ${className}`}>
      <Scratches className="h-4 w-full shrink-0 text-bone/80" />
      <div className="frame-edge flex min-h-0 flex-1 flex-col border-[4px] border-bone bg-coal">
        <div className="flex h-10 shrink-0 items-center gap-4 border-b border-line px-4" aria-hidden="true">
          <div className="flex gap-1.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-2.5 w-2.5 rounded-full border border-bone/50" />
            ))}
          </div>
          <span className="min-w-0 flex-1 truncate text-center text-[12px] text-mute">
            <span className="text-bone">{siteSlug(name)}</span>.com.co
          </span>
          <span className="w-12" />
        </div>
        <div className="@container flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
      </div>
    </div>
  )
}
