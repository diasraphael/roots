import type { Point, Topic } from '@/data/topics'
import type { MapLayout, Placement } from './layouts'

type Curve = { start: Point; c1: Point; c2: Point; end: Point }

/** Point on the pill edge where the branch attaches. */
function pillAnchor(
  { position: [x, y], side }: Placement,
  width: number,
  height: number,
): Point {
  switch (side) {
    case 'top':
      return [x, y - height / 2]
    case 'bottom':
      return [x, y + height / 2]
    case 'left':
      return [x - width / 2, y]
    case 'right':
      return [x + width / 2, y]
  }
}

/** Cubic bezier from the central figure to a topic pill. */
export function getBranchCurve(
  topic: Topic,
  placement: Placement,
  layout: MapLayout,
): Curve {
  const start: Point = [
    layout.center[0] + topic.origin[0],
    layout.center[1] + topic.origin[1],
  ]
  const end = pillAnchor(
    placement,
    layout.pill.width(topic.label),
    layout.pill.height,
  )
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]
  const wave = topic.wave ?? 0

  if (placement.side === 'top' || placement.side === 'bottom') {
    // Leave the body vertically and arrive at the pill vertically.
    return {
      start,
      end,
      c1: [start[0], start[1] + dy * 0.5],
      c2: [end[0], end[1] - dy * 0.35],
    }
  }

  // Leave the body gradually and arrive at the pill horizontally.
  return {
    start,
    end,
    c1: [start[0] + dx * 0.2, start[1] + dy * 0.55 + wave],
    c2: [end[0] - dx * 0.4, end[1] - wave],
  }
}

export function bezierPoint(
  { start: p0, c1: p1, c2: p2, end: p3 }: Curve,
  t: number,
): Point {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  ]
}

/** Unit tangent at `t`. */
export function bezierTangent(
  { start: p0, c1: p1, c2: p2, end: p3 }: Curve,
  t: number,
): Point {
  const u = 1 - t
  const a = 3 * u * u
  const b = 6 * u * t
  const c = 3 * t * t
  const x = a * (p1[0] - p0[0]) + b * (p2[0] - p1[0]) + c * (p3[0] - p2[0])
  const y = a * (p1[1] - p0[1]) + b * (p2[1] - p1[1]) + c * (p3[1] - p2[1])
  const length = Math.hypot(x, y) || 1
  return [x / length, y / length]
}
