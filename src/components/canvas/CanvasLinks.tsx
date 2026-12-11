import { useId, useState } from 'react'
import { getBranchColor } from '@/data/branchColors'
import { getPointOnRing, type PlacedNode } from '@/models/treeLayout'

type CanvasLinksProps = {
  placedNodes: PlacedNode[]
}

/**
 * How far from the center the links to the first ring begin. They start
 * inside the figure, which is drawn on top, so they seem to grow out of it.
 */
const CENTER_LINK_START_RADIUS = 30

/** Links get thinner the further they are from the center, like a tree. */
function getLinkWidth(depth: number): number {
  if (depth <= 1) return 7
  if (depth === 2) return 5
  return 3.5
}

/** Coordinates of a point as text, ready to go into an SVG path. */
function toText({ x, y }: { x: number; y: number }): string {
  return `${x},${y}`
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

  const start = getPointOnRing(startRadius, startAngle)
  const firstHandle = getPointOnRing(halfwayRadius, startAngle)
  const secondHandle = getPointOnRing(halfwayRadius, child.angle)
  const end = getPointOnRing(child.radius, child.angle)

  return `M${toText(start)} C${toText(firstHandle)} ${toText(secondHandle)} ${toText(end)}`
}

/** The glowing lines that join every visible thought to the one it grew from. */
export default function CanvasLinks({ placedNodes }: CanvasLinksProps) {
  const glowFilterId = useId()
  // Links draw themselves out as thoughts are added. The ones there when the
  // tree opens just appear, since drawing a big tree all at once is slow.
  const [openingIds] = useState(
    () => new Set(placedNodes.map(({ node }) => node.id)),
  )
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
      <defs>
        <filter id={glowFilterId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={6} />
        </filter>
      </defs>

      {placedNodes.map((child) => {
        const parent = placedNodesById.get(child.node.parentId ?? '')
        if (!parent || child.branchIndex === null) return null

        const path = makeLinkPath(parent, child)
        const color = getBranchColor(child.branchIndex)
        const width = getLinkWidth(child.depth)

        return (
          <g
            key={child.node.id}
            fill="none"
            stroke={color}
            strokeLinecap="round"
            className={openingIds.has(child.node.id) ? undefined : 'link-draw'}
          >
            {/* A wide blurred copy underneath makes the line glow. */}
            <path
              d={path}
              pathLength={1}
              strokeWidth={width + 8}
              opacity={0.4}
              filter={`url(#${glowFilterId})`}
            />
            <path d={path} pathLength={1} strokeWidth={width} opacity={0.95} />
          </g>
        )
      })}
    </svg>
  )
}
