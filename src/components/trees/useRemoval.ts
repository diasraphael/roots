import { useEffect, useRef, useState } from 'react'

/**
 * Whether a question about removing something is showing. Cancelling removes
 * the button that had the focus, so the focus is given back to the button
 * that opened the question.
 */
export function useRemoval() {
  const [isAsking, setIsAsking] = useState(false)
  const askButtonRef = useRef<HTMLButtonElement>(null)
  const shouldRestoreFocusRef = useRef(false)

  useEffect(() => {
    if (isAsking || !shouldRestoreFocusRef.current) return
    shouldRestoreFocusRef.current = false
    askButtonRef.current?.focus()
  }, [isAsking])

  return {
    isAsking,
    askButtonRef,
    ask: () => setIsAsking(true),
    cancel: () => {
      shouldRestoreFocusRef.current = true
      setIsAsking(false)
    },
  }
}
