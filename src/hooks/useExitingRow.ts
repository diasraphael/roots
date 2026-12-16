import { useState } from 'react'
import { canAnimate } from '@/utils/motion'

/** How long a row shrinks for. It matches `.shrink-out` in the CSS. */
const ROW_EXIT_MS = 200

/**
 * Lets a row of a list shrink away before it is taken off. Give `exit` the id
 * of the row and what takes it off, and the row with `exitingId` is the one
 * to draw shrinking. With less motion wanted, or where it cannot be told, the
 * row is taken off at once.
 */
export function useExitingRow() {
  const [exitingId, setExitingId] = useState<string | null>(null)

  function exit(id: string, remove: () => void) {
    if (!canAnimate()) {
      remove()
      return
    }
    setExitingId(id)
    window.setTimeout(() => {
      remove()
      setExitingId(null)
    }, ROW_EXIT_MS)
  }

  return { exitingId, exit }
}
