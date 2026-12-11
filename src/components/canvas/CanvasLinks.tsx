import { getBranchColor } from '@/data/branchColors'
import type { PlacedNode } from '@/models/treeLayout'

type CanvasLinksProps = {
  placedNodes: PlacedNode[]
}

/** How far from the center the links to the first ring begin, in pixels. */
const CENTER_LINK_START_RADIUS = 110

/** A point `radius` pixels from the center, in the direction `angle`. */
function pointOnCircle(radius: number, angle: number): string {
  return `${radius * Math.cos(angle)},${radius * Math.sin(angle)}`
}

/**
 * A smooth curve from a parent out to its child. It leaves the parent
 * heading away from the center, and arrives at the child the same way.
 */
function makeLinkPath(parent: PlacedNode, child: PlacedNode): string {
  const isFromCenter = parent.depth === 0
  const startRadius = isFromCenter ? CENTER_LINK_START_RADIUS : parent.radius
  const startAngle = isFromCenter ? child.angle : parent.angle
  const halfwayRadius = (startRadius + child.radius) / 2

  const start = pointOnCircle(startRadius, startAngle)
  const firstHandle = pointOnCircle(halfwayRadius, startAngle)
  const secondHandle = pointOnCircle(halfwayRadius, child.angle)
  const end = pointOnCircle(child.radius, child.angle)

  return `M${start} C${firstHandle} ${secondHandle} ${end}`
}

/** The lines that join every visible thought to the one it grew from. */
export default function CanvasLinks({ placedNodes }: CanvasLinksProps) {
  const placedNodesById = new Map(
    placedNodes.map((placedNode) => [placedNode.node.id, placedNode]),
  )

  return (
    // Drawn from the middle of the canvas, so (0, 0) is the center.
    <svg
      className="pointer-events-none absolute top-1/2 left-1/2 overflow-visible"
      width={1}
      height={1}
      aria-hidden="true"
    >
      {placedNodes.map((child) => {
        const parent = placedNodesById.get(child.node.parentId ?? '')
        if (!parent || child.branchIndex === null) return null

        return (
          <path
            key={child.node.id}
            d={makeLinkPath(parent, child)}
            fill="none"
            stroke={getBranchColor(child.branchIndex)}
            strokeWidth={2.5}
            strokeLinecap="round"
            opacity={0.75}
          />
        )
      })}
    </svg>
  )
}
