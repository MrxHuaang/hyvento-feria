import { useRef, useState, type InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onBlur'> & {
  value: string
  /** Called on every keystroke with non-blank text, so the document, its local draft and the leave guard always see it. */
  onCommit: (name: string) => void
  /** The field lost focus (Enter, Escape, Tab or a click elsewhere). */
  onDone?: () => void
}

/** A name field that writes through as you type. Escape restores the name it had on focus. Blank text is shown, never committed. */
export function LiveNameInput({ value, onCommit, onDone, onFocus, onKeyDown, ...rest }: Props) {
  const [draft, setDraft] = useState<string | null>(null)
  const start = useRef(value)
  return (
    <input
      {...rest}
      value={draft ?? value}
      onFocus={(e) => {
        start.current = value
        setDraft(value)
        onFocus?.(e)
      }}
      onChange={(e) => {
        setDraft(e.target.value)
        if (e.target.value.trim()) onCommit(e.target.value)
      }}
      onBlur={() => {
        setDraft(null)
        onDone?.()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') {
          if (value !== start.current) onCommit(start.current)
          setDraft(start.current)
          e.currentTarget.blur()
        }
        onKeyDown?.(e)
      }}
    />
  )
}
