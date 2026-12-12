import type { Tree, TreeNode } from './tree'
import {
  chooseBranchIndex,
  type BranchParent,
  type PlacedNode,
} from './treeLayout'
import { getNode } from './treeOperations'

/**
 * Works out where every node sits in the deep view, which follows one branch
 * of the tree from left to right.
 *
 * The center is on the left. To its right are the thoughts on the way to the
 * chosen branch (the first question, when there is one), then the branch,
 * then everything under it, one column for each step. Each parent sits
 * halfway up its children, so a branch reads like a tidy outline.
 *
 * The other top-level branches stay in sight, dimmed, above and below the
 * chosen one in the same column. They have nothing under them here, since
 * the point of the view is to look at one branch at a time.
 */

/** The ids of the branches that grow from the center or from the question. */
export function getTopLevelBranchIds(tree: Tree): string[] {
  const questionId = tree.firstQuestionNodeId
  const fromQuestion = questionId ? getNode(tree, questionId).childIds : []
  const fromCenter = getNode(tree, tree.centerNodeId).childIds.filter(
    (childId) => childId !== questionId,
  )
  return [...fromQuestion, ...fromCenter]
}

/**
 * The branch to look at: the one asked for if there is such a branch, and
 * the first one otherwise. Null when the tree has no branches yet.
 */
export function chooseFocusedBranchId(
  tree: Tree,
  requestedId: string | null,
): string | null {
  const branchIds = getTopLevelBranchIds(tree)
  if (requestedId !== null && branchIds.includes(requestedId)) {
    return requestedId
  }
  return branchIds[0] ?? null
}

/** The nodes from the center down to this one, including both. */
export function getPathFromCenter(tree: Tree, nodeId: string): TreeNode[] {
  const path: TreeNode[] = []
  let current: TreeNode | undefined = tree.nodesById[nodeId]
  // The loop is bounded by the number of nodes, in case a file was damaged.
  for (
    let steps = 0;
    current && steps <= Object.keys(tree.nodesById).length;
    steps++
  ) {
    path.unshift(current)
    current =
      current.parentId === null ? undefined : tree.nodesById[current.parentId]
  }
  return path
}

export type DeepLayout = {
  /** The center, the way to the branch, the branch and what is under it. */
  placedNodes: PlacedNode[]
  /** How big the canvas must be, at 100%, to hold all of it. */
  canvasSize: { width: number; height: number }
}

// Widths of the cards in each column, which set how far apart the columns are.
const CENTER_WIDTH = 208
const QUESTION_WIDTH = 224
const BRANCH_WIDTH = 192
const THOUGHT_WIDTH = 160
/** Room between two columns, for the buttons beside a card and the links. */
const COLUMN_GAP = 72
/** The height given to each thought in a column. */
const ROW_HEIGHT = 84
/** How far the nearest dimmed branch is from the chosen one, and then apart. */
const DIMMED_FIRST_OFFSET = 150
const DIMMED_STEP = 64
/** Room around everything, for half a card and the buttons beside it. */
const MARGIN_X = 170
const MARGIN_Y = 90
/** Even a lone center needs room for the figure, its name and the prompt. */
const MIN_HALF_HEIGHT = 240

function getCardWidth(tree: Tree, node: TreeNode): number {
  if (node.id === tree.centerNodeId) return CENTER_WIDTH
  if (node.id === tree.firstQuestionNodeId) return QUESTION_WIDTH
  return node.kind === 'branch' ? BRANCH_WIDTH : THOUGHT_WIDTH
}

type Entry = {
  node: TreeNode
  depth: number
  branchIndex: number | null
  y: number
  isDimmed: boolean
}

export function layoutDeepView(
  tree: Tree,
  focusedBranchId: string | null,
): DeepLayout {
  const entries = listEntries(tree, focusedBranchId)
  const columnX = chooseColumnXs(tree, entries)

  const placed = entries.map((entry) => ({
    node: entry.node,
    depth: entry.depth,
    branchIndex: entry.branchIndex,
    x: columnX[entry.depth],
    y: entry.y,
    ...(entry.isDimmed ? { isDimmed: true } : {}),
  }))

  // Moves everything so the middle of what is drawn is the middle of the
  // canvas, which is where the canvas measures every position from.
  const xRange = findRange(placed.map(({ x }) => x))
  const yRange = findRange(placed.map(({ y }) => y))
  const middleX = (xRange.min + xRange.max) / 2
  const middleY = (yRange.min + yRange.max) / 2
  const centered = placed.map((placedNode) => ({
    ...placedNode,
    x: placedNode.x - middleX,
    y: placedNode.y - middleY,
  }))

  const halfHeight = Math.max(
    (yRange.max - yRange.min) / 2 + MARGIN_Y,
    MIN_HALF_HEIGHT,
  )
  return {
    placedNodes: centered,
    canvasSize: {
      width: xRange.max - xRange.min + 2 * MARGIN_X,
      height: 2 * halfHeight,
    },
  }
}

/** The smallest and biggest of the numbers. A loop, since a tree can be big. */
function findRange(numbers: number[]): { min: number; max: number } {
  let min = Infinity
  let max = -Infinity
  for (const number of numbers) {
    min = Math.min(min, number)
    max = Math.max(max, number)
  }
  return { min, max }
}

/** Every node to draw, with its row, parents before their children. */
function listEntries(tree: Tree, focusedBranchId: string | null): Entry[] {
  const center = getNode(tree, tree.centerNodeId)
  // The way from the center down to the chosen branch. Without a chosen
  // branch it is the center and, if there is one, the first question.
  const chain: TreeNode[] = focusedBranchId
    ? getPathFromCenter(tree, focusedBranchId)
    : [
        center,
        ...(tree.firstQuestionNodeId
          ? [getNode(tree, tree.firstQuestionNodeId)]
          : []),
      ]

  const entries: Entry[] = []
  const branchIndexes = new Map<string, number | null>()
  chain.forEach((node, index) => {
    const parentEntry = entries[index - 1]
    const branchIndex = parentEntry
      ? chooseBranchIndex(
          tree,
          toParent(parentEntry),
          childPositionOf(parentEntry.node, node),
        )
      : null
    branchIndexes.set(node.id, branchIndex)
    // The way to the branch is a straight line across the middle.
    entries.push({ node, depth: index, branchIndex, y: 0, isDimmed: false })
  })

  // The chosen branch and everything under it.
  if (focusedBranchId) {
    entries.push(...layoutSubtreeBelow(tree, entries[entries.length - 1]))
  }

  // The other branches, dimmed, beside the chosen one.
  for (let index = 0; index < chain.length; index++) {
    const parentEntry = entries[index]
    const nextOnTheWay = chain[index + 1]
    entries.push(...layoutDimmedSiblings(tree, parentEntry, nextOnTheWay))
  }

  return entries
}

function toParent(entry: Entry): BranchParent {
  return {
    node: entry.node,
    depth: entry.depth,
    branchIndex: entry.branchIndex,
  }
}

function childPositionOf(parent: TreeNode, child: TreeNode): number {
  return parent.childIds.indexOf(child.id)
}

/**
 * The nodes under the chosen branch, in rows. Every thought with nothing
 * visible under it gets a row of its own, and a parent sits halfway up its
 * children. The chosen branch itself ends up at row 0.
 */
function layoutSubtreeBelow(tree: Tree, branchEntry: Entry): Entry[] {
  const visibleChildIds = (node: TreeNode) =>
    node.isCollapsed ? [] : node.childIds

  // Parents come before their children, and leaves come in drawing order.
  // A stack instead of recursion, so a very deep tree cannot overflow.
  const order: Entry[] = [{ ...branchEntry, y: 0 }]
  const toVisit: Entry[] = []
  const pushChildren = (entry: Entry) => {
    const childIds = visibleChildIds(entry.node)
    for (let index = childIds.length - 1; index >= 0; index--) {
      toVisit.push({
        node: getNode(tree, childIds[index]),
        depth: entry.depth + 1,
        branchIndex: chooseBranchIndex(tree, toParent(entry), index),
        y: 0,
        isDimmed: false,
      })
    }
  }
  pushChildren(order[0])
  while (toVisit.length > 0) {
    const entry = toVisit.pop() as Entry
    order.push(entry)
    pushChildren(entry)
  }

  const rowOf = new Map<string, number>()
  let nextRow = 0
  for (const entry of order) {
    if (visibleChildIds(entry.node).length === 0)
      rowOf.set(entry.node.id, nextRow++)
  }
  // Children come after their parents, so going backwards finds the rows of
  // the children first.
  for (let index = order.length - 1; index >= 0; index--) {
    const childIds = visibleChildIds(order[index].node)
    if (childIds.length === 0) continue
    const first = rowOf.get(childIds[0]) as number
    const last = rowOf.get(childIds[childIds.length - 1]) as number
    rowOf.set(order[index].node.id, (first + last) / 2)
  }

  const branchRow = rowOf.get(branchEntry.node.id) as number
  // The chosen branch itself is already in the list, so it is not repeated.
  return order.slice(1).map((entry) => ({
    ...entry,
    y: ((rowOf.get(entry.node.id) as number) - branchRow) * ROW_HEIGHT,
  }))
}

/**
 * The children of a node on the way that are not on the way themselves.
 * Those before the one on the way are drawn above it, and the rest below.
 */
function layoutDimmedSiblings(
  tree: Tree,
  parentEntry: Entry,
  nextOnTheWay: TreeNode | undefined,
): Entry[] {
  if (parentEntry.isDimmed) return []

  // The last node on the way has no one to be a sibling of.
  if (!nextOnTheWay) return []

  const entries: Entry[] = []
  const siblings = parentEntry.node.childIds

  const wayIndex = siblings.indexOf(nextOnTheWay.id)
  siblings.forEach((siblingId, index) => {
    if (siblingId === nextOnTheWay.id) return
    const isAbove = index < wayIndex
    // Counted outwards from the one on the way.
    const distance = isAbove ? wayIndex - index - 1 : index - wayIndex - 1
    const offset = DIMMED_FIRST_OFFSET + distance * DIMMED_STEP
    entries.push({
      node: getNode(tree, siblingId),
      depth: parentEntry.depth + 1,
      branchIndex: chooseBranchIndex(tree, toParent(parentEntry), index),
      y: isAbove ? -offset : offset,
      isDimmed: true,
    })
  })
  return entries
}

/** The x of each column. Columns are as far apart as their cards need. */
function chooseColumnXs(tree: Tree, entries: Entry[]): number[] {
  const widths: number[] = []
  for (const { node, depth } of entries) {
    widths[depth] = Math.max(widths[depth] ?? 0, getCardWidth(tree, node))
  }

  const xs = [0]
  for (let depth = 1; depth < widths.length; depth++) {
    xs.push(
      xs[depth - 1] + (widths[depth - 1] + widths[depth]) / 2 + COLUMN_GAP,
    )
  }
  return xs
}
