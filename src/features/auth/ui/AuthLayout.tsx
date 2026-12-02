import type { ReactNode } from 'react'
import { ArchFrame, Seal } from '../../../components/Art.tsx'

/** Common frame of the access screens: coal background, grain, seal and arch, one ~420px column. */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-coal text-bone">
      <div className="grain" aria-hidden="true" />
      <ArchFrame className="pointer-events-none absolute -right-24 top-10 hidden w-[28rem] text-bone/10 md:block" />
      <header className="relative z-10 flex items-center gap-3 px-6 py-5">
        <a href="/" className="flex items-center gap-3 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone">
          <Seal className="size-9 text-bone" />
          <span className="label">HYVENTO</span>
        </a>
      </header>
      <main className="relative z-10 mx-auto w-full max-w-[420px] px-6 pb-16 pt-6 sm:pt-12">
        <h1 className="deco text-4xl sm:text-5xl">{title}</h1>
        <div className="mt-8">{children}</div>
      </main>
    </div>
  )
}
