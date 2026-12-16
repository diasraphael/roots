import { useEffect, useState } from 'react'
import type { PlacedNode } from '@/models/treeLayout'

/** How long a thought stays to shrink away. It matches `.shrink-out` in the CSS. */
const NODE_EXIT_MS = 200

/**
 * The thoughts that were on the canvas a moment ago and have just left it,
 * hidden by a collapse, or deleted, or not part of the view now. They are
 * kept where they were so they can shrink away instead of vanishing. Where
 * animation is not wanted, or cannot be told, there are none.
 */
export function useLeavingNodes(placedNodes: PlacedNode[]): PlacedNode[] {
  const [previous, setPrevious] = useState(placedNodes)
  const [leaving, setLeaving] = useState<PlacedNode[]>([])

  // Set while drawing, since an effect would draw once more without them.
  if (placedNodes !== previous) {
    setPrevious(placedNodes)
    if (canAnimate()) {
      const nowIds = new Set(placedNodes.map(({ node }) => node.id))
      const stillLeaving = leaving.filter(({ node }) => !nowIds.has(node.id))
      const justLeft = previous.filter(({ node }) => !nowIds.has(node.id))
      setLeaving([
        ...stillLeaving,
        ...justLeft.filter(
          ({ node }) =>
            !stillLeaving.some((other) => other.node.id === node.id),
        ),
      ])
    }
  }

  useEffect(() => {
    if (leaving.length === 0) return
    const timer = window.setTimeout(() => setLeaving([]), NODE_EXIT_MS)
    return () => window.clearTimeout(timer)
  }, [leaving])

  return leaving
}

function canAnimate(): boolean {
  if (typeof window.matchMedia !== 'function') return false
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
