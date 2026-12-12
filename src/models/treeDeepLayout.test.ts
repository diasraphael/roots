import { describe, expect, it } from 'vitest'
import type { Tree } from '@/models/tree'
import {
  chooseFocusedBranchId,
  getPathFromCenter,
  getTopLevelBranchIds,
  layoutDeepView,
} from '@/models/treeDeepLayout'
import type { PlacedNode } from '@/models/treeLayout'
import {
  addChildNode,
  createTree,
  toggleNodeCollapsed,
} from '@/models/treeOperations'

/** A center, a question, three branches under it and one more at the center. */
function makeTree(): Tree {
  let tree = createTree({
    id: 't',
    name: 'Deep',
    centerLabel: 'Me',
    firstQuestion: 'Who am I?',
    glowColorId: 'gold',
  })
  const question = tree.firstQuestionNodeId!
  for (const title of ['Purpose', 'Happiness', 'Health']) {
    tree = addChildNode(tree, question, { id: title, kind: 'branch', title })
  }
  tree = addChildNode(tree, tree.centerNodeId, {
    id: 'Dreams',
    kind: 'branch',
    title: 'Dreams',
  })
  for (const title of ['Sleep', 'Food', 'Move']) {
    tree = addChildNode(tree, 'Health', { id: title, kind: 'idea', title })
  }
  tree = addChildNode(tree, 'Food', {
    id: 'Greens',
    kind: 'idea',
    title: 'Greens',
  })
  return tree
}

function find(placed: PlacedNode[], id: string): PlacedNode {
  const found = placed.find(({ node }) => node.id === id)
  if (!found) throw new Error(`"${id}" is not on the canvas`)
  return found
}

function ids(placed: PlacedNode[]): string[] {
  return placed.map(({ node }) => node.id)
}

describe('getTopLevelBranchIds', () => {
  it('lists the branches of the question, then those of the center', () => {
    expect(getTopLevelBranchIds(makeTree())).toEqual([
      'Purpose',
      'Happiness',
      'Health',
      'Dreams',
    ])
  })
})

describe('chooseFocusedBranchId', () => {
  it('keeps a branch that exists, and falls back to the first one', () => {
    const tree = makeTree()
    expect(chooseFocusedBranchId(tree, 'Health')).toBe('Health')
    expect(chooseFocusedBranchId(tree, 'gone')).toBe('Purpose')
    expect(chooseFocusedBranchId(tree, 'Sleep')).toBe('Purpose')
    expect(chooseFocusedBranchId(tree, null)).toBe('Purpose')
  })

  it('has nothing to choose in a tree without branches', () => {
    const empty = createTree({
      id: 'e',
      name: 'Empty',
      centerLabel: 'Me',
      firstQuestion: '',
      glowColorId: 'gold',
    })
    expect(chooseFocusedBranchId(empty, 'x')).toBeNull()
  })
})

describe('getPathFromCenter', () => {
  it('goes from the center down to the thought', () => {
    const path = getPathFromCenter(makeTree(), 'Greens')
    expect(path.map(({ title }) => title)).toEqual([
      'Me',
      'Who am I?',
      'Health',
      'Food',
      'Greens',
    ])
  })
})

describe('layoutDeepView', () => {
  it('lays the way to the branch left to right on one line', () => {
    const { placedNodes } = layoutDeepView(makeTree(), 'Health')
    const way = ['t-center', 't-question', 'Health'].map((id) =>
      find(placedNodes, id),
    )

    expect(way.map(({ depth }) => depth)).toEqual([0, 1, 2])
    expect(way[0].x).toBeLessThan(way[1].x)
    expect(way[1].x).toBeLessThan(way[2].x)
    expect(new Set(way.map(({ y }) => y)).size).toBe(1)
  })

  it('puts what is under the branch in columns to its right, parents halfway up their children', () => {
    const { placedNodes } = layoutDeepView(makeTree(), 'Health')
    const health = find(placedNodes, 'Health')
    const [sleep, food, move] = ['Sleep', 'Food', 'Move'].map((id) =>
      find(placedNodes, id),
    )
    const greens = find(placedNodes, 'Greens')

    for (const child of [sleep, food, move]) {
      expect(child.x).toBeGreaterThan(health.x)
      expect(child.depth).toBe(3)
    }
    expect(sleep.y).toBeLessThan(food.y)
    expect(food.y).toBeLessThan(move.y)
    // The branch is halfway up its children, and Greens is level with Food.
    expect(health.y).toBeCloseTo((sleep.y + move.y) / 2)
    expect(greens.y).toBeCloseTo(food.y)
    expect(greens.x).toBeGreaterThan(food.x)
  })

  it('dims the other branches, above or below in the same column', () => {
    const { placedNodes } = layoutDeepView(makeTree(), 'Happiness')
    const happiness = find(placedNodes, 'Happiness')
    const purpose = find(placedNodes, 'Purpose')
    const health = find(placedNodes, 'Health')
    const dreams = find(placedNodes, 'Dreams')

    for (const dimmed of [purpose, health]) {
      expect(dimmed.isDimmed).toBe(true)
      expect(dimmed.x).toBe(happiness.x)
    }
    expect(purpose.y).toBeLessThan(happiness.y)
    expect(health.y).toBeGreaterThan(happiness.y)
    // A branch of the center is a sibling of the question, in its column.
    expect(dreams.isDimmed).toBe(true)
    expect(dreams.depth).toBe(1)
    expect(find(placedNodes, 'Happiness').isDimmed).toBeUndefined()
  })

  it('shows nothing under the dimmed branches', () => {
    const { placedNodes } = layoutDeepView(makeTree(), 'Purpose')
    expect(ids(placedNodes)).not.toContain('Sleep')
    expect(ids(placedNodes)).not.toContain('Greens')
  })

  it('lights only the chosen branch and what is under it', () => {
    const { placedNodes } = layoutDeepView(makeTree(), 'Health')
    const lit = placedNodes.filter(({ isDimmed }) => !isDimmed)
    expect(ids(lit).sort()).toEqual(
      [
        't-center',
        't-question',
        'Health',
        'Sleep',
        'Food',
        'Move',
        'Greens',
      ].sort(),
    )
  })

  it('looks at a branch of the center without the question', () => {
    const { placedNodes } = layoutDeepView(makeTree(), 'Dreams')
    const dreams = find(placedNodes, 'Dreams')
    const question = find(placedNodes, 't-question')

    expect(dreams.depth).toBe(1)
    expect(question.isDimmed).toBe(true)
    expect(question.x).toBe(dreams.x)
  })

  it('keeps the colour of a branch the same as in the universe', () => {
    const { placedNodes } = layoutDeepView(makeTree(), 'Health')
    const indexes = ['Health', 'Sleep', 'Greens'].map(
      (id) => find(placedNodes, id).branchIndex,
    )
    expect(new Set(indexes).size).toBe(1)
    expect(find(placedNodes, 'Purpose').branchIndex).not.toBe(indexes[0])
  })

  it('hides what is under a collapsed thought', () => {
    const tree = toggleNodeCollapsed(makeTree(), 'Food')
    const { placedNodes } = layoutDeepView(tree, 'Health')
    expect(ids(placedNodes)).toContain('Food')
    expect(ids(placedNodes)).not.toContain('Greens')
  })

  it('is centered on the middle of the canvas and holds everything', () => {
    const { placedNodes, canvasSize } = layoutDeepView(makeTree(), 'Health')
    const xs = placedNodes.map(({ x }) => x)
    const ys = placedNodes.map(({ y }) => y)

    expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(0)
    expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(0)
    expect(canvasSize.width / 2).toBeGreaterThan(Math.max(...xs))
    expect(canvasSize.height / 2).toBeGreaterThan(Math.max(...ys))
  })

  it('shows the center, and the question, when there are no branches', () => {
    const tree = createTree({
      id: 'e',
      name: 'Empty',
      centerLabel: 'Me',
      firstQuestion: 'Who?',
      glowColorId: 'gold',
    })
    const { placedNodes, canvasSize } = layoutDeepView(tree, null)

    expect(ids(placedNodes)).toEqual(['e-center', 'e-question'])
    expect(canvasSize.height).toBeGreaterThanOrEqual(480)
  })
})
