import type { ReactNode } from 'react'

/** Engraved phone: rounded bone border, optional notch and a safe area at the top. */
export function PhoneFrame({ children, notch = true, className = '' }: { children: ReactNode; notch?: boolean; className?: string }) {
  return (
    <div data-frame="phone" className={`frame-edge mx-auto h-full min-h-0 w-full max-w-[420px] min-w-0 overflow-hidden rounded-[38px] border-[4px] border-bone bg-coal p-[5px] shadow-[0_40px_80px_rgb(0_0_0/0.6)] ${className}`}>
      <div className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-[29px]">
        {notch && <span aria-hidden="true" className="absolute top-1.5 left-1/2 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-coal" />}
        <div data-safe-area className={`@container flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden ${notch ? 'pt-6' : ''}`}>{children}</div>
      </div>
    </div>
  )
}
