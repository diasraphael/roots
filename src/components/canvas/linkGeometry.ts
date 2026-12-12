/** Links get thinner the further they are from the center, like a tree. */
export function getLinkWidth(depth: number): number {
  if (depth <= 1) return 7
  if (depth === 2) return 5
  return 3.5
}

/** Coordinates of a point as text, ready to go into an SVG path. */
export function toText({ x, y }: { x: number; y: number }): string {
  return `${x},${y}`
}
