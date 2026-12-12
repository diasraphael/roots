import { useMemo } from 'react'
import { getBranchColor } from '@/data/branchColors'
import { glowColors } from '@/data/newTree'
import type { Tree } from '@/models/tree'
import { layoutTree } from '@/models/treeLayout'

type TreePreviewProps = {
  tree: Tree
}

/** The size of the preview on screen, in pixels. */
const WIDTH = 112
const HEIGHT = 72
/** Empty space around the drawing, so dots at the edge are not cut off. */
const PADDING = 8
/** The size of the dots on screen, in pixels. */
const CENTER_DOT_SIZE = 4.5
const THOUGHT_DOT_SIZE = 2.2

/**
 * A small picture of a tree, to tell trees apart in a list. It is only a
 * picture: it cannot be clicked, and it is hidden from screen readers, who
 * get the tree's name and the number of thoughts instead.
 */
export default function TreePreview({ tree }: TreePreviewProps) {
  const { placedNodes } = useMemo(() => layoutTree(tree), [tree])
  const centerColor = (
    glowColors.find((color) => color.id === tree.glowColorId) ?? glowColors[0]
  ).hex

  // Shrinks the whole tree until it fits, and works out the picture's frame.
  const reach = {
    x: Math.max(1, ...placedNodes.map(({ x }) => Math.abs(x))),
    y: Math.max(1, ...placedNodes.map(({ y }) => Math.abs(y))),
  }
  const scale = Math.min(
    (WIDTH - PADDING * 2) / (reach.x * 2),
    (HEIGHT - PADDING * 2) / (reach.y * 2),
  )
  // Sizes are in the tree's own units, so they are divided by the scale.
  const unit = 1 / scale

  const placedNodesById = new Map(
    placedNodes.map((placedNode) => [placedNode.node.id, placedNode]),
  )

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={WIDTH}
      height={HEIGHT}
      viewBox={`${(-WIDTH / 2) * unit} ${(-HEIGHT / 2) * unit} ${WIDTH * unit} ${HEIGHT * unit}`}
      className="pointer-events-none block shrink-0 rounded-lg bg-night-950/70"
    >
      {placedNodes.map((child) => {
        const parent = placedNodesById.get(child.node.parentId ?? '')
        if (!parent || child.branchIndex === null) return null

        return (
          <line
            key={child.node.id}
            x1={parent.x}
            y1={parent.y}
            x2={child.x}
            y2={child.y}
            stroke={getBranchColor(child.branchIndex)}
            strokeOpacity={0.55}
            strokeWidth={unit}
          />
        )
      })}

      {placedNodes.map((placed) =>
        placed.branchIndex === null ? null : (
          <circle
            key={placed.node.id}
            cx={placed.x}
            cy={placed.y}
            r={THOUGHT_DOT_SIZE * unit}
            fill={getBranchColor(placed.branchIndex)}
          />
        ),
      )}

      <circle r={CENTER_DOT_SIZE * unit} fill={centerColor} />
    </svg>
  )
}
