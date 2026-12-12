import { getBranchColor } from '@/data/branchColors'
import type { PlacedNode } from '@/models/treeLayout'
import { getLinkWidth, toText } from './linkGeometry'
import LinkLayer, { type LinkShape } from './LinkLayer'

type DeepLinksProps = {
  placedNodes: PlacedNode[]
}

/** The links to the first column begin inside the figure, which hides them. */
const CENTER_LINK_START_OFFSET = 30

/** A curve that leaves the parent sideways and arrives at the child sideways. */
function makeLinkPath(parent: PlacedNode, child: PlacedNode): string {
  const startX =
    parent.depth === 0 ? parent.x + CENTER_LINK_START_OFFSET : parent.x
  const halfwayX = (startX + child.x) / 2
  const start = { x: startX, y: parent.y }
  const end = { x: child.x, y: child.y }

  return `M${toText(start)} C${toText({ x: halfwayX, y: start.y })} ${toText({ x: halfwayX, y: end.y })} ${toText(end)}`
}

/**
 * The glowing lines of the deep view, from each thought to the ones under it,
 * going from left to right. Dimmed branches have no lines.
 */
export default function DeepLinks({ placedNodes }: DeepLinksProps) {
  const placedNodesById = new Map(
    placedNodes.map((placedNode) => [placedNode.node.id, placedNode]),
  )

  const links = placedNodes.flatMap((child): LinkShape[] => {
    const parent = placedNodesById.get(child.node.parentId ?? '')
    if (!parent || child.isDimmed || child.branchIndex === null) return []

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
