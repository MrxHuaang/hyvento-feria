// Drag sensors of the editor (plan.md §9.3). Mouse after 6 px; touch after a 220 ms press that stays within
// 8 px, so a short swipe still scrolls; keyboard (Space picks, arrows move, Space or Enter drops, Escape
// cancels) for blocks and layer rows only: library cards have their own key handler (Editor.tsx).
import { KeyboardCode, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'

export function useEditorSensors() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      // Enter stays «choose this block»; only Space picks up.
      keyboardCodes: { start: [KeyboardCode.Space], cancel: [KeyboardCode.Esc], end: [KeyboardCode.Space, KeyboardCode.Enter] },
    }),
  )
}
