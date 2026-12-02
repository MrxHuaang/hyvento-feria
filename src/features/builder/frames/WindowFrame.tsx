import type { ReactNode } from 'react'

/** Engraved desktop window: title bar with the project name and three decorative controls. */
export function WindowFrame({ name, children, className = '' }: { name: string; children: ReactNode; className?: string }) {
  return (
    <div data-frame="window" className={`frame-edge flex h-full min-h-0 w-full min-w-0 flex-col border-[4px] border-bone bg-coal ${className}`}>
      <div className="flex h-9 shrink-0 items-center gap-3 border-b border-line pr-3 pl-4" aria-hidden="true">
        <span className="min-w-0 flex-1 truncate text-[12px] text-bone">{name}</span>
        <div className="flex gap-1.5">
          <span className="h-2.5 w-3 border border-bone/50" />
          <span className="h-2.5 w-3 border border-bone/50" />
          <span className="h-2.5 w-3 border border-bone/50 bg-bone/20" />
        </div>
      </div>
      <div className="@container flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  )
}
