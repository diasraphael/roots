import { useMemo } from 'react'
import CanvasLinks from '@/components/canvas/CanvasLinks'
import CenterFigure from '@/components/canvas/CenterFigure'
import NodeCard from '@/components/canvas/NodeCard'
import { getCanvasSize } from '@/components/canvas/canvasSize'
import { glowColors } from '@/data/newTree'
import { useElementWidth } from '@/hooks/useElementWidth'
import type { Tree } from '@/models/tree'
import { layoutTree } from '@/models/treeLayout'
import { getDescendantIds } from '@/models/treeOperations'

type TreeReadOnlyMapProps = {
  tree: Tree
}

/** How tall the picture is, in pixels. It is as wide as the space it is in. */
const MAP_HEIGHT = 340
/** The width to draw for before the real one is known. */
const FALLBACK_WIDTH = 560
/** Half the height of the center's glow, which is the figure's reach. */
const CENTER_FIGURE_RADIUS = 104

const doNothing = () => {}

/**
 * The tree exactly as the canvas draws it, shrunk to fit, and only to look
 * at. Nothing in it can be clicked, focused or read out: the name, count and
 * outline next to it say the same in words.
 */
export default function TreeReadOnlyMap({ tree }: TreeReadOnlyMapProps) {
  const { elementRef, width } = useElementWidth<HTMLDivElement>(FALLBACK_WIDTH)
  const { placedNodes, outerRadius } = useMemo(() => layoutTree(tree), [tree])
  const canvasSize = getCanvasSize(outerRadius)
  const glowColor = (
    glowColors.find((color) => color.id === tree.glowColorId) ?? glowColors[0]
  ).hex
  const centerNode = tree.nodesById[tree.centerNodeId]

  // Shrinks the canvas until all of it fits, and never makes it bigger.
  const scale = Math.min(
    1,
    width / canvasSize.width,
    MAP_HEIGHT / canvasSize.height,
  )
  const left = (width - canvasSize.width * scale) / 2
  const top = (MAP_HEIGHT - canvasSize.height * scale) / 2

  return (
    <div
      ref={elementRef}
      aria-hidden="true"
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-night-900/60"
      style={{ height: MAP_HEIGHT }}
    >
      {/* `inert` also stops clicks, hover effects and tabbing. */}
      <div
        inert
        className="absolute top-0 left-0 origin-top-left"
        style={{
          width: canvasSize.width,
          height: canvasSize.height,
          transform: `translate(${left}px, ${top}px) scale(${scale})`,
        }}
      >
        <CanvasLinks placedNodes={placedNodes} />

        <div
          className="absolute left-1/2 z-10 flex w-72 -translate-x-1/2 flex-col items-center gap-3"
          style={{ top: `calc(50% - ${CENTER_FIGURE_RADIUS}px)` }}
        >
          <CenterFigure label={centerNode.title} glowColor={glowColor} />
        </div>

        <div className="absolute top-1/2 left-1/2">
          {placedNodes
            .filter(({ node }) => node.id !== tree.centerNodeId)
            .map((placedNode) => (
              <NodeCard
                key={placedNode.node.id}
                placedNode={placedNode}
                isFirstQuestion={
                  placedNode.node.id === tree.firstQuestionNodeId
                }
                hiddenCount={
                  placedNode.node.isCollapsed
                    ? getDescendantIds(tree, placedNode.node.id).length
                    : 0
                }
                onEdit={doNothing}
                onAddThought={doNothing}
                onToggleCollapsed={doNothing}
              />
            ))}
        </div>
      </div>
    </div>
  )
}
