import { describe, expect, it } from 'vitest'
import type { Tree } from '@/models/tree'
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
    firstQuestion: '',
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
  it('draws the first question as the first branch of the center', () => {
    let tree = createTree({
      id: 'tree-2',
      name: 'Asking',
      centerLabel: 'Me',
      firstQuestion: 'Who am I?',
      glowColorId: 'gold',
    })
    tree = addChild(tree, tree.firstQuestionNodeId!, 'Career')
    tree = addChild(tree, 'Career', 'Pay')
    const { placedNodes } = layoutTree(tree)

    expect(placedNodes.map(({ node }) => node.id)).toEqual([
      'tree-2-center',
      'tree-2-question',
      'Career',
      'Pay',
    ])
    const question = findPlaced(placedNodes, 'tree-2-question')
    expect(question).toMatchObject({ depth: 1, branchIndex: 0 })
    // The only branch of the center points straight up.
    expect(question.x).toBeCloseTo(0)
    expect(question.y).toBeLessThan(0)
    expect(findPlaced(placedNodes, 'Career').depth).toBe(2)
    expect(findPlaced(placedNodes, 'Pay').depth).toBe(3)
  })

  it('gives each branch under the first question its own branch number', () => {
    let tree = createTree({
      id: 'tree-2',
      name: 'Asking',
      centerLabel: 'Me',
      firstQuestion: 'Who am I?',
      glowColorId: 'gold',
    })
    tree = addChildren(tree, tree.firstQuestionNodeId!, ['Career', 'Health'])
    tree = addChild(tree, 'Health', 'Sleep')
    const { placedNodes } = layoutTree(tree)

    expect(findPlaced(placedNodes, 'tree-2-question').branchIndex).toBe(0)
    expect(findPlaced(placedNodes, 'Career').branchIndex).toBe(1)
    expect(findPlaced(placedNodes, 'Health').branchIndex).toBe(2)
    expect(findPlaced(placedNodes, 'Sleep').branchIndex).toBe(2)
  })

  it('keeps branches from Me and branches from the question apart in color', () => {
    let tree = createTree({
      id: 'tree-2',
      name: 'Asking',
      centerLabel: 'Me',
      firstQuestion: 'Who am I?',
      glowColorId: 'gold',
    })
    tree = addChild(tree, tree.firstQuestionNodeId!, 'Career')
    tree = addChild(tree, tree.centerNodeId, 'Health')
    tree = addChild(tree, tree.centerNodeId, 'Family')
    tree = addChild(tree, 'Health', 'Sleep')
    const { placedNodes } = layoutTree(tree)

    // Next to the question on the first ring, so straight from Me.
    expect(findPlaced(placedNodes, 'Health').depth).toBe(1)
    expect(findPlaced(placedNodes, 'Career').depth).toBe(2)
    expect(findPlaced(placedNodes, 'Career').branchIndex).toBe(1)
    expect(findPlaced(placedNodes, 'Health').branchIndex).toBe(-1)
    expect(findPlaced(placedNodes, 'Family').branchIndex).toBe(-2)
    expect(findPlaced(placedNodes, 'Sleep').branchIndex).toBe(-1)
  })

  it('fans the children of a lone branch out on its own side of the center', () => {
    let tree = createTree({
      id: 'tree-2',
      name: 'Asking',
      centerLabel: 'Me',
      firstQuestion: 'Who am I?',
      glowColorId: 'gold',
    })
    const titles = ['A', 'B', 'C', 'D', 'E', 'F']
    tree = addChildren(tree, tree.firstQuestionNodeId!, titles)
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
