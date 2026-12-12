import { describe, expect, it } from 'vitest'
import { addChildNode, createTree } from '@/models/treeOperations'
import { isSavedTree, restoreTree, toSavedTree } from './savedTree'

function makeTree() {
  const tree = createTree({
    id: 'tree-1',
    name: 'My Life Universe',
    centerLabel: 'Me',
    firstQuestion: 'Who am I?',
    glowColorId: 'gold',
  })
  return addChildNode(tree, tree.centerNodeId, {
    id: 'career',
    kind: 'branch',
    title: 'Career',
  })
}

describe('savedTree', () => {
  it('keeps the facts a list needs next to the tree', () => {
    const savedTree = toSavedTree(makeTree(), new Date('2026-12-11T20:00:00Z'))

    expect(savedTree).toMatchObject({
      id: 'tree-1',
      name: 'My Life Universe',
      isTemplate: false,
      // The first question and Career. The center is not counted.
      thoughtCount: 2,
      updatedAt: '2026-12-11T20:00:00.000Z',
    })
  })

  it('opens again as the same tree, with its own id', () => {
    const tree = makeTree()

    expect(restoreTree(toSavedTree(tree))).toEqual(tree)
  })

  it('cannot open a tree whose text is damaged', () => {
    const damaged = { ...toSavedTree(makeTree()), treeJson: '{"app":' }

    expect(restoreTree(damaged)).toBeNull()
  })

  it('recognizes a saved tree, and nothing else', () => {
    expect(isSavedTree(toSavedTree(makeTree()))).toBe(true)
    expect(isSavedTree(null)).toBe(false)
    expect(isSavedTree('text')).toBe(false)
    expect(isSavedTree({ ...toSavedTree(makeTree()), id: '' })).toBe(false)
    expect(isSavedTree({ ...toSavedTree(makeTree()), isTemplate: 'no' })).toBe(
      false,
    )
  })
})
