import { useEffect, useState } from 'react'

/** How long the edit panel takes to leave. It matches `.pop-out` in the CSS. */
const PANEL_EXIT_MS = 160

/**
 * The id of the thought whose edit panel is on its way out, or undefined.
 * Give it the id of the thought whose panel is open now. When that goes away,
 * the thought it was is returned for a moment, so the panel can fade out
 * instead of vanishing. Moving to another thought gives nothing, since the
 * next panel takes its place at once. Where animation is not wanted, or
 * cannot be told, the panel goes at once.
 */
export function useLeavingPanelId(openId: string | undefined) {
  const [previousId, setPreviousId] = useState(openId)
  const [leavingId, setLeavingId] = useState<string | undefined>(undefined)

  // Set while drawing, since an effect would draw once more with no panel.
  if (openId !== previousId) {
    setPreviousId(openId)
    setLeavingId(openId === undefined && canAnimate() ? previousId : undefined)
  }

  useEffect(() => {
    if (leavingId === undefined) return
    const timer = window.setTimeout(
      () => setLeavingId(undefined),
      PANEL_EXIT_MS,
    )
    return () => window.clearTimeout(timer)
  }, [leavingId])

  return leavingId
}

function canAnimate(): boolean {
  if (typeof window.matchMedia !== 'function') return false
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
