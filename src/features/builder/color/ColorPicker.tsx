// Own colour picker (plan.md 3.4): a pointer/touch plane (decorative, aria-hidden) plus three native ranges
// and a hex field, which are the keyboard and screen reader path. No native colour input and no dependencies.
import { useId, useRef, useState, type PointerEvent } from 'react'
import { SWATCHES } from '../../../lib/config'
import { hexToHsv, hsvToHex, isHex, type Hsv } from '../../../shared/lib/color'

const clamp = (n: number) => Math.min(1, Math.max(0, n))
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7bff]'
const HUES = 'linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)'
const full = (h: number, s: number, v: number) => hsvToHex({ h, s, v })
const toHex = (raw: string) => {
  const t = raw.trim().toLowerCase()
  return t.startsWith('#') ? t : '#' + t
}

export function ColorPicker({ value, onChange, label }: { value: string; onChange: (hex: string) => void; label: string }) {
  const id = useId()
  // HSV is kept here so hue survives saturation 0 and brightness 0; it only resets on an outside change of `value`.
  const [hsv, setHsv] = useState(() => hexToHsv(value))
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value !== hsvToHex(hsv)) setHsv(hexToHsv(value))
  }
  const [draft, setDraft] = useState<string | null>(null)
  const dragging = useRef(false)

  const apply = (next: Hsv) => {
    setHsv(next)
    onChange(hsvToHex(next))
  }
  const fromPoint = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    if (!r.width || !r.height) return
    apply({ ...hsv, s: clamp((e.clientX - r.left) / r.width), v: 1 - clamp((e.clientY - r.top) / r.height) })
  }

  const shown = draft ?? value
  const invalid = draft !== null && !isHex(toHex(draft))

  const sliders = [
    { key: 'h', name: 'Tono', max: 360, val: hsv.h, track: HUES, set: (n: number) => apply({ ...hsv, h: n }) },
    { key: 's', name: 'Saturación', max: 100, val: hsv.s * 100, track: `linear-gradient(to right,${full(hsv.h, 0, hsv.v)},${full(hsv.h, 1, hsv.v)})`, set: (n: number) => apply({ ...hsv, s: n / 100 }) },
    { key: 'v', name: 'Brillo', max: 100, val: hsv.v * 100, track: `linear-gradient(to right,#000,${full(hsv.h, hsv.s, 1)})`, set: (n: number) => apply({ ...hsv, v: n / 100 }) },
  ]

  return (
    <div role="group" aria-label={label} className="grid gap-3">
      <div
        aria-hidden="true"
        data-testid="color-plane"
        className="relative h-32 w-full cursor-crosshair border border-line"
        style={{
          touchAction: 'none',
          background: `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),${full(hsv.h, 1, 1)}`,
        }}
        onPointerDown={(e) => {
          dragging.current = true
          e.currentTarget.setPointerCapture?.(e.pointerId)
          fromPoint(e)
        }}
        onPointerMove={(e) => dragging.current && fromPoint(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <i
          className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#000]"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }}
        />
      </div>

      {sliders.map((s) => (
        <div key={s.key}>
          <label htmlFor={`${id}-${s.key}`} className="label text-mute">{s.name}</label>
          <div className="relative">
            <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 border border-line" style={{ background: s.track }} />
            <input
              id={`${id}-${s.key}`}
              type="range"
              className={`range relative w-full ${focus}`}
              min={0}
              max={s.max}
              step={1}
              value={Math.round(s.val)}
              onChange={(e) => s.set(Number(e.target.value))}
            />
          </div>
        </div>
      ))}

      <div>
        <label htmlFor={`${id}-hex`} className="label text-mute">Hexadecimal</label>
        <input
          id={`${id}-hex`}
          value={shown}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-err` : undefined}
          onChange={(e) => {
            setDraft(e.target.value)
            const hex = toHex(e.target.value)
            if (isHex(hex)) {
              setHsv(hexToHsv(hex))
              onChange(hex)
            }
          }}
          onBlur={() => setDraft(null)}
          className={`mt-1 min-h-8 w-full border bg-transparent px-2.5 py-1.5 font-mono text-[13px] text-bone ${invalid ? 'border-[#ff6b6b]' : 'border-line'} focus:border-[#2f7bff] focus:outline-none`}
        />
        {invalid && (
          <p id={`${id}-err`} className="mt-1 text-[12px] text-[#ff8a8a]">Escribe un color como #1f4e3d (seis dígitos).</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {SWATCHES.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={c === value}
            onClick={() => {
              setDraft(null)
              onChange(c)
            }}
            className={`size-7 border border-line aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-bone ${focus}`}
            style={{ background: c }}
          />
        ))}
      </div>
    </div>
  )
}
