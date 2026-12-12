import { getBranchColor } from '@/data/branchColors'
import { getPointOnRing, type RadialPlacedNode } from '@/models/treeLayout'
import { getLinkWidth, toText } from './linkGeometry'
import LinkLayer, { type LinkShape } from './LinkLayer'

type CanvasLinksProps = {
  placedNodes: RadialPlacedNode[]
}

/**
 * How far from the center the links to the first ring begin. They start
 * inside the figure, which is drawn on top, so they seem to grow out of it.
 */
const CENTER_LINK_START_RADIUS = 30

/**
 * A smooth curve from a parent out to its child. It leaves the parent
 * heading away from the center, and arrives at the child the same way.
 */
function makeLinkPath(
  parent: RadialPlacedNode,
  child: RadialPlacedNode,
): string {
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
  const placedNodesById = new Map(
    placedNodes.map((placedNode) => [placedNode.node.id, placedNode]),
  )

  const links = placedNodes.flatMap((child): LinkShape[] => {
    const parent = placedNodesById.get(child.node.parentId ?? '')
    if (!parent || child.branchIndex === null) return []

    return [
      {
        id: child.node.id,
        path: makeLinkPath(parent, child),
        color: getBranchColor(child.branchIndex),
        width: getLinkWidth(child.depth),
      },
    ]
  })

  return <LinkLayer links={links} />
}
