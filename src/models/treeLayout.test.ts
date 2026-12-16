import { describe, expect, it } from 'vitest'
import type { Tree } from '@/models/tree'
import {
  BRANCH_CARD_WIDTH,
  THOUGHT_CARD_WIDTH,
  estimateCardHeight,
} from '@/models/cardSize'
import { layoutTree, type RadialPlacedNode } from '@/models/treeLayout'
import {
  addChildNode,
  createTree,
  toggleNodeCollapsed,
} from '@/models/treeOperations'

function makeTree(): Tree {
  return createTree({
    id: 'tree-1',
    name: 'My Life Universe',
    centerLabel: 'Me',
    glowColorId: 'gold',
  })
}

/** Adds one child and returns the new tree, using the title as the id. */
function addChild(tree: Tree, parentId: string, title: string): Tree {
  return addChildNode(tree, parentId, { id: title, kind: 'idea', title })
}

function addChildren(tree: Tree, parentId: string, titles: string[]): Tree {
  return titles.reduce(
    (current, title) => addChild(current, parentId, title),
    tree,
  )
}

function findPlaced(
  placedNodes: RadialPlacedNode[],
  nodeId: string,
): RadialPlacedNode {
  const placed = placedNodes.find(({ node }) => node.id === nodeId)
  if (!placed) throw new Error(`"${nodeId}" is not on the canvas`)
  return placed
}

function distanceFromCenter({ x, y }: RadialPlacedNode): number {
  return Math.hypot(x, y)
}

describe('layoutTree', () => {
  it('draws a lone branch of the center straight up, with its thoughts further out', () => {
    let tree = makeTree()
    tree = addChild(tree, tree.centerNodeId, 'Career')
    tree = addChild(tree, 'Career', 'Pay')
    const { placedNodes } = layoutTree(tree)

    expect(placedNodes.map(({ node }) => node.id)).toEqual([
      'tree-1-center',
      'Career',
      'Pay',
    ])
    const career = findPlaced(placedNodes, 'Career')
    expect(career).toMatchObject({ depth: 1, branchIndex: 0 })
    expect(career.x).toBeCloseTo(0)
    expect(career.y).toBeLessThan(0)
    expect(findPlaced(placedNodes, 'Pay').depth).toBe(2)
  })

  it('gives each branch of the center its own branch number, shared with what is under it', () => {
    let tree = makeTree()
    tree = addChildren(tree, tree.centerNodeId, ['Career', 'Health'])
    tree = addChild(tree, 'Health', 'Sleep')
    const { placedNodes } = layoutTree(tree)

    expect(findPlaced(placedNodes, 'Career').branchIndex).toBe(0)
    expect(findPlaced(placedNodes, 'Health').branchIndex).toBe(1)
    expect(findPlaced(placedNodes, 'Sleep').branchIndex).toBe(1)
  })

  it('fans the children of a lone branch out on its own side of the center', () => {
    let tree = makeTree()
    tree = addChild(tree, tree.centerNodeId, 'Career')
    const titles = ['A', 'B', 'C', 'D', 'E', 'F']
    tree = addChildren(tree, 'Career', titles)
    const { placedNodes } = layoutTree(tree)

    for (const title of titles) {
      const { x, y } = findPlaced(placedNodes, title)
      // How far the child is from straight up, whichever way it leans.
      const angleFromUp = Math.abs(Math.atan2(x, -y))
      // The fan is 240 degrees, so at most 120 degrees to either side.
      expect(angleFromUp).toBeLessThanOrEqual((Math.PI * 2) / 3 + 0.001)
    }
  })

  it('places a tree with only a center at the middle', () => {
    const tree = makeTree()
    const layout = layoutTree(tree)

    expect(layout.placedNodes).toHaveLength(1)
    expect(layout.placedNodes[0]).toMatchObject({
      depth: 0,
      branchIndex: null,
      x: 0,
      y: 0,
    })
    expect(layout.outerRadius).toBe(0)
  })

  it('puts a single branch straight above the center', () => {
    const tree = addChild(makeTree(), 'tree-1-center', 'Career')
    const career = findPlaced(layoutTree(tree).placedNodes, 'Career')

    expect(career.x).toBeCloseTo(0)
    expect(career.y).toBeLessThan(0)
  })

  it('puts two branches on opposite sides', () => {
    const tree = addChildren(makeTree(), 'tree-1-center', ['Career', 'Health'])
    const { placedNodes } = layoutTree(tree)
    const career = findPlaced(placedNodes, 'Career')
    const health = findPlaced(placedNodes, 'Health')

    expect(career.x + health.x).toBeCloseTo(0)
    expect(career.y + health.y).toBeCloseTo(0)
  })

  it('lists parents before their children', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addChild(tree, 'Career', 'Why this job?')
    tree = addChild(tree, 'Why this job?', 'Money')

    const nodeIds = layoutTree(tree).placedNodes.map(({ node }) => node.id)

    expect(nodeIds).toEqual([
      'tree-1-center',
      'Career',
      'Why this job?',
      'Money',
    ])
  })

  it('puts each level on a ring further from the center', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addChild(tree, 'Career', 'Why this job?')
    tree = addChild(tree, 'Why this job?', 'Money')
    const { placedNodes, outerRadius } = layoutTree(tree)

    const distances = placedNodes.map(distanceFromCenter)

    expect(distances[1]).toBeGreaterThan(distances[0])
    expect(distances[2]).toBeGreaterThan(distances[1])
    expect(distances[3]).toBeGreaterThan(distances[2])
    expect(outerRadius).toBeCloseTo(distances[3])
  })

  it('records the depth and the top-level branch of every node', () => {
    let tree = addChildren(makeTree(), 'tree-1-center', ['Career', 'Health'])
    tree = addChild(tree, 'Health', 'Sleep')
    const { placedNodes } = layoutTree(tree)

    expect(findPlaced(placedNodes, 'Career')).toMatchObject({
      depth: 1,
      branchIndex: 0,
    })
    expect(findPlaced(placedNodes, 'Health')).toMatchObject({
      depth: 1,
      branchIndex: 1,
    })
    expect(findPlaced(placedNodes, 'Sleep')).toMatchObject({
      depth: 2,
      branchIndex: 1,
    })
  })

  it('keeps thoughts on the same side of the center as their branch', () => {
    let tree = addChildren(makeTree(), 'tree-1-center', ['Career', 'Health'])
    tree = addChildren(tree, 'Career', ['Pay', 'People'])
    const { placedNodes } = layoutTree(tree)
    const career = findPlaced(placedNodes, 'Career')
    const health = findPlaced(placedNodes, 'Health')

    for (const thoughtId of ['Pay', 'People']) {
      const thought = findPlaced(placedNodes, thoughtId)
      const distanceToCareer = Math.hypot(
        thought.x - career.x,
        thought.y - career.y,
      )
      const distanceToHealth = Math.hypot(
        thought.x - health.x,
        thought.y - health.y,
      )

      expect(distanceToCareer).toBeLessThan(distanceToHealth)
    }
  })

  it('leaves out everything below a collapsed node', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addChild(tree, 'Career', 'Why this job?')
    tree = toggleNodeCollapsed(tree, 'Career')

    const nodeIds = layoutTree(tree).placedNodes.map(({ node }) => node.id)

    expect(nodeIds).toEqual(['tree-1-center', 'Career'])
  })

  it('spreads out crowded nodes so they do not overlap', () => {
    const titles = Array.from({ length: 30 }, (_, index) => `Branch ${index}`)
    const tree = addChildren(makeTree(), 'tree-1-center', titles)
    const { placedNodes } = layoutTree(tree)

    let closestPair = Infinity
    for (const [index, first] of placedNodes.entries()) {
      for (const second of placedNodes.slice(index + 1)) {
        closestPair = Math.min(
          closestPair,
          Math.hypot(first.x - second.x, first.y - second.y),
        )
      }
    }

    // A little under the spacing, because the straight line between two
    // neighbours on a curve is shorter than the curve itself.
    expect(closestPair).toBeGreaterThan(90)
  })

  it('handles a very deep tree', () => {
    let tree = makeTree()
    let parentId = tree.centerNodeId
    for (let depth = 0; depth < 3000; depth++) {
      tree = addChild(tree, parentId, `Thought ${depth}`)
      parentId = `Thought ${depth}`
    }

    expect(layoutTree(tree).placedNodes).toHaveLength(3001)
  })
})

/**
 * The room a thought takes on the canvas: its card at the widest it can be,
 * the add button beside it, and the hide button under it.
 */
const ADD_BUTTON_ROOM = 36
const HIDE_BUTTON_ROOM = 12

function getRoomTaken({ node, x, y }: RadialPlacedNode) {
  const width = node.kind === 'branch' ? BRANCH_CARD_WIDTH : THOUGHT_CARD_WIDTH
  const height = estimateCardHeight(node)
  return {
    left: x - width / 2,
    right: x + width / 2 + ADD_BUTTON_ROOM,
    top: y - height / 2,
    bottom: y + height / 2 + HIDE_BUTTON_ROOM,
  }
}

describe('room between thoughts', () => {
  it('never lets a thought sit on its parent, or on the buttons beside it, whichever way it points', () => {
    // Several branches, so some point sideways, up and down. Each has a thought
    // under it, and that has one under it too.
    let tree = makeTree()
    for (const branch of ['A', 'B', 'C', 'D', 'E']) {
      tree = addChildNode(tree, tree.centerNodeId, {
        id: branch,
        kind: 'branch',
        title: branch,
      })
      tree = addChildNode(tree, branch, {
        id: `${branch}-q`,
        kind: 'question',
        title: 'A question',
      })
      tree = addChildNode(tree, `${branch}-q`, {
        id: `${branch}-a`,
        kind: 'answer',
        title: 'An answer',
      })
    }
    const { placedNodes } = layoutTree(tree)

    const overlaps: string[] = []
    for (const placed of placedNodes) {
      const parentId = placed.node.parentId
      if (parentId === null) continue
      const parent = findPlaced(placedNodes, parentId)
      const first = getRoomTaken(parent)
      const second = getRoomTaken(placed)
      const isApart =
        first.right <= second.left ||
        second.right <= first.left ||
        first.bottom <= second.top ||
        second.bottom <= first.top
      if (!isApart) overlaps.push(`${parentId} and ${placed.node.id}`)
    }

    expect(overlaps).toEqual([])
  })
})
