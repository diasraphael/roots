import { RING_WIDTH_STRETCH } from '@/models/treeLayout'

/** Room beyond the outer ring, sideways, for half a card and its buttons. */
const SIDE_MARGIN = 150
/** Room beyond the outer ring, above and below, for half a card. */
const TOP_AND_BOTTOM_MARGIN = 60
/** Half the height of the center's glow, which is the figure's reach. */
export const CENTER_FIGURE_RADIUS = 104

/** Even an empty tree needs room for the figure, its name and the prompt. */
const MIN_HALF_HEIGHT = 240

/** How big the canvas must be, at 100%, to hold a tree with this outer ring. */
export function getCanvasSize(outerRadius: number): {
  width: number
  height: number
} {
  return {
    width: 2 * (outerRadius * RING_WIDTH_STRETCH + SIDE_MARGIN),
    height: 2 * Math.max(outerRadius + TOP_AND_BOTTOM_MARGIN, MIN_HALF_HEIGHT),
  }
}
