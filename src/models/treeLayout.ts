import type { Tree, TreeNode } from './tree'
import { findNode, getNode } from './treeOperations'

/**
 * Works out where every visible node sits on the canvas.
 *
 * The layout is radial: the center is at (0, 0), its children sit on a ring
 * around it, their children on the next ring, and so on. Each node gets a
 * slice of the circle that is as wide as the number of visible leaves below
 * it (a leaf is a node with no visible children), so a branch with many
 * thoughts gets more room than a branch with one.
 *
 * The first question is not on a ring: it is drawn at the center, under the
 * figure. What grows out of it goes on the first ring.
 */

/** A node together with where it sits. Distances are in pixels. */
export type PlacedNode = {
  node: TreeNode
  /** 0 for the center, 1 for its children, 2 for theirs, and so on. */
  depth: number
  /**
   * Which top-level branch this node belongs to: 0 for the first branch,
   * 1 for the second, and so on. The center belongs to none.
   */
  branchIndex: number | null
  /** How far the node is from the center, in pixels. */
  radius: number
  /** Which way the node is from the center, in radians (0 is to the right). */
  angle: number
  /** The same place as `radius` and `angle`, as a point with y growing down. */
  x: number
  y: number
}

export type TreeLayout = {
  /** Every visible node, with parents before their children. */
  placedNodes: PlacedNode[]
  /** How far the outermost ring is from the center. */
  outerRadius: number
}

/** The first ring is far enough out to clear the figure and its question. */
const FIRST_RING_RADIUS = 320
/** The gap between one ring and the next. */
const RING_GAP = 230
/** Nodes on the same ring are pushed apart until they are this far apart. */
const MIN_DISTANCE_BETWEEN_NODES = 150

const FULL_CIRCLE = Math.PI * 2
/** The first top-level branch points straight up (y grows downwards). */
const STRAIGHT_UP = -Math.PI / 2

type VisibleNode = {
  node: TreeNode
  depth: number
  branchIndex: number | null
}

type Slice = { startAngle: number; endAngle: number }

export function layoutTree(tree: Tree): TreeLayout {
  const visibleNodes = listVisibleNodes(tree)
  const leavesBelow = countLeavesBelow(tree, visibleNodes)
  const angles = chooseAngles(tree, visibleNodes, leavesBelow)
  const radii = chooseRadii(visibleNodes, angles)

  const placedNodes = visibleNodes.map(({ node, depth, branchIndex }) => ({
    node,
    depth,
    branchIndex,
    radius: radii[depth],
    angle: angles[node.id],
    x: radii[depth] * Math.cos(angles[node.id]),
    y: radii[depth] * Math.sin(angles[node.id]),
  }))

  return { placedNodes, outerRadius: radii[radii.length - 1] }
}

/**
 * The children the canvas shows: none when the node is collapsed.
 *
 * The first question is drawn at the center, not on a ring. So the first
 * ring holds what grows out of the question, plus anything else that is
 * attached straight to the center.
 */
function getVisibleChildIds(tree: Tree, node: TreeNode): string[] {
  if (node.isCollapsed) return []
  if (node.id !== tree.centerNodeId) return node.childIds

  const questionNode = findNode(tree, tree.firstQuestionNodeId ?? '')
  if (!questionNode) return node.childIds

  const otherChildIds = node.childIds.filter((id) => id !== questionNode.id)
  return [...questionNode.childIds, ...otherChildIds]
}

/** Lists the nodes the canvas shows, always putting parents before children. */
function listVisibleNodes(tree: Tree): VisibleNode[] {
  const visibleNodes: VisibleNode[] = []
  // A stack instead of recursion, so a very deep tree cannot overflow.
  const toVisit: VisibleNode[] = [
    { node: getNode(tree, tree.centerNodeId), depth: 0, branchIndex: null },
  ]

  while (toVisit.length > 0) {
    const visited = toVisit.pop() as VisibleNode
    visibleNodes.push(visited)

    const childIds = getVisibleChildIds(tree, visited.node)
    // Pushed backwards, so the first child is visited first.
    for (let index = childIds.length - 1; index >= 0; index--) {
      toVisit.push({
        node: getNode(tree, childIds[index]),
        depth: visited.depth + 1,
        // Children of the center start new branches. Deeper nodes join one.
        branchIndex: visited.depth === 0 ? index : visited.branchIndex,
      })
    }
  }

  return visibleNodes
}

/** For each node id, how many leaves are at or below it. A leaf counts as 1. */
function countLeavesBelow(
  tree: Tree,
  visibleNodes: VisibleNode[],
): Record<string, number> {
  const leavesBelow: Record<string, number> = {}

  // Children come after their parents in the list, so going backwards means
  // every child is counted before its parent needs the number.
  for (let index = visibleNodes.length - 1; index >= 0; index--) {
    const { node } = visibleNodes[index]
    const childIds = getVisibleChildIds(tree, node)

    leavesBelow[node.id] =
      childIds.length === 0
        ? 1
        : childIds.reduce((total, childId) => total + leavesBelow[childId], 0)
  }

  return leavesBelow
}

/** Gives every node a direction from the center, in radians. */
function chooseAngles(
  tree: Tree,
  visibleNodes: VisibleNode[],
  leavesBelow: Record<string, number>,
): Record<string, number> {
  const slices: Record<string, Slice> = {
    [tree.centerNodeId]: { startAngle: 0, endAngle: FULL_CIRCLE },
  }
  const angles: Record<string, number> = { [tree.centerNodeId]: 0 }

  for (const { node } of visibleNodes) {
    const { startAngle, endAngle } = slices[node.id]
    const childIds = getVisibleChildIds(tree, node)
    const widthPerLeaf = (endAngle - startAngle) / leavesBelow[node.id]

    // Hand each child a slice of its parent's slice, in order.
    let nextStartAngle = startAngle
    for (const childId of childIds) {
      const childEndAngle = nextStartAngle + widthPerLeaf * leavesBelow[childId]
      slices[childId] = { startAngle: nextStartAngle, endAngle: childEndAngle }
      angles[childId] = (nextStartAngle + childEndAngle) / 2
      nextStartAngle = childEndAngle
    }
  }

  return turnFirstBranchUpwards(tree, angles)
}

/**
 * Turns the whole layout so the first branch points up. Otherwise a tree with
 * one branch would point it straight down, over the center's question.
 */
function turnFirstBranchUpwards(
  tree: Tree,
  angles: Record<string, number>,
): Record<string, number> {
  const [firstBranchId] = getVisibleChildIds(
    tree,
    getNode(tree, tree.centerNodeId),
  )
  if (firstBranchId === undefined) return angles

  const turn = STRAIGHT_UP - angles[firstBranchId]
  return Object.fromEntries(
    Object.entries(angles).map(([nodeId, angle]) => [nodeId, angle + turn]),
  )
}

/**
 * Gives every ring a radius, indexed by depth. A ring is at least one step
 * past the previous ring, and wider still when its nodes would be crowded.
 */
function chooseRadii(
  visibleNodes: VisibleNode[],
  angles: Record<string, number>,
): number[] {
  const anglesByDepth: number[][] = []
  for (const { node, depth } of visibleNodes) {
    if (!anglesByDepth[depth]) anglesByDepth[depth] = []
    anglesByDepth[depth].push(angles[node.id])
  }

  const radii = [0]
  for (let depth = 1; depth < anglesByDepth.length; depth++) {
    const smallestRadius =
      depth === 1 ? FIRST_RING_RADIUS : radii[depth - 1] + RING_GAP

    // On a circle, an arc of `angle` radians is `radius * angle` long, so
    // this radius is the smallest that keeps neighbours far enough apart.
    const radiusToAvoidCrowding =
      MIN_DISTANCE_BETWEEN_NODES / getSmallestGap(anglesByDepth[depth])

    radii.push(Math.max(smallestRadius, radiusToAvoidCrowding))
  }

  return radii
}

/** The smallest angle between two neighbours around the circle. */
function getSmallestGap(angles: number[]): number {
  if (angles.length < 2) return Infinity

  const sortedAngles = [...angles].sort((a, b) => a - b)
  // The gap that wraps from the last angle round to the first one.
  let smallestGap =
    sortedAngles[0] + FULL_CIRCLE - sortedAngles[sortedAngles.length - 1]

  for (let index = 1; index < sortedAngles.length; index++) {
    smallestGap = Math.min(
      smallestGap,
      sortedAngles[index] - sortedAngles[index - 1],
    )
  }

  return smallestGap
}
