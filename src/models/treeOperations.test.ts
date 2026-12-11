import { describe, expect, it } from 'vitest'
import type { Tree } from '@/models/tree'
import {
  addChildNode,
  changeNodeKind,
  createTree,
  deleteNode,
  getChildren,
  getDescendantIds,
  getNode,
  renameNode,
  toggleNodeCollapsed,
} from '@/models/treeOperations'

function makeTree(): Tree {
  return createTree({
    id: 'tree-1',
    name: 'My Life Universe',
    centerLabel: 'Me',
    firstQuestion: 'Who am I?',
    glowColorId: 'gold',
  })
}

/** Adds one child and returns the new tree, using the title as the id. */
function addChild(tree: Tree, parentId: string, title: string): Tree {
  return addChildNode(tree, parentId, { id: title, kind: 'idea', title })
}

describe('createTree', () => {
  it('starts with only the center node', () => {
    const tree = makeTree()
    const center = getNode(tree, tree.centerNodeId)

    expect(tree.name).toBe('My Life Universe')
    expect(tree.firstQuestion).toBe('Who am I?')
    expect(center).toMatchObject({
      kind: 'center',
      title: 'Me',
      parentId: null,
      childIds: [],
    })
    expect(Object.keys(tree.nodesById)).toHaveLength(1)
  })
})

describe('addChildNode', () => {
  it('adds a child under the parent, in order', () => {
    let tree = makeTree()
    tree = addChild(tree, tree.centerNodeId, 'Career')
    tree = addChild(tree, tree.centerNodeId, 'Health')

    const children = getChildren(tree, tree.centerNodeId)
    expect(children.map((child) => child.title)).toEqual(['Career', 'Health'])
    expect(getNode(tree, 'Career').parentId).toBe(tree.centerNodeId)
  })

  it('does not change the tree it was given', () => {
    const original = makeTree()
    addChild(original, original.centerNodeId, 'Career')

    expect(getNode(original, original.centerNodeId).childIds).toEqual([])
  })

  it('allows any number of children on one node', () => {
    let tree = makeTree()
    for (let number = 1; number <= 200; number++) {
      tree = addChild(tree, tree.centerNodeId, `Branch ${number}`)
    }

    expect(getChildren(tree, tree.centerNodeId)).toHaveLength(200)
  })

  it('allows a tree to grow as deep as needed', () => {
    let tree = makeTree()
    let parentId = tree.centerNodeId
    for (let depth = 1; depth <= 1000; depth++) {
      tree = addChild(tree, parentId, `Level ${depth}`)
      parentId = `Level ${depth}`
    }

    expect(getDescendantIds(tree, tree.centerNodeId)).toHaveLength(1000)
  })

  it('throws when the parent does not exist', () => {
    const tree = makeTree()
    expect(() => addChild(tree, 'missing', 'Career')).toThrow(/missing/)
  })
})

describe('getDescendantIds', () => {
  it('includes children, grandchildren and deeper levels', () => {
    let tree = makeTree()
    tree = addChild(tree, tree.centerNodeId, 'Career')
    tree = addChild(tree, 'Career', 'What do I want?')
    tree = addChild(tree, 'What do I want?', 'A new job')
    tree = addChild(tree, tree.centerNodeId, 'Health')

    expect(getDescendantIds(tree, 'Career').sort()).toEqual([
      'A new job',
      'What do I want?',
    ])
    expect(getDescendantIds(tree, 'Health')).toEqual([])
  })
})

describe('renameNode and changeNodeKind', () => {
  it('rename changes only the title', () => {
    let tree = addChild(makeTree(), makeTree().centerNodeId, 'Career')
    tree = renameNode(tree, 'Career', 'Work')

    expect(getNode(tree, 'Career')).toMatchObject({
      title: 'Work',
      kind: 'idea',
    })
  })

  it('changeNodeKind changes only the kind', () => {
    let tree = addChild(makeTree(), makeTree().centerNodeId, 'Career')
    tree = changeNodeKind(tree, 'Career', 'goal')

    expect(getNode(tree, 'Career')).toMatchObject({
      title: 'Career',
      kind: 'goal',
    })
  })
})

describe('toggleNodeCollapsed', () => {
  it('hides then shows the children again', () => {
    let tree = addChild(makeTree(), makeTree().centerNodeId, 'Career')

    tree = toggleNodeCollapsed(tree, 'Career')
    expect(getNode(tree, 'Career').isCollapsed).toBe(true)

    tree = toggleNodeCollapsed(tree, 'Career')
    expect(getNode(tree, 'Career').isCollapsed).toBe(false)
  })
})

describe('deleteNode', () => {
  it('removes the node and everything below it', () => {
    let tree = makeTree()
    tree = addChild(tree, tree.centerNodeId, 'Career')
    tree = addChild(tree, 'Career', 'What do I want?')
    tree = addChild(tree, 'What do I want?', 'A new job')
    tree = addChild(tree, tree.centerNodeId, 'Health')

    tree = deleteNode(tree, 'Career')

    expect(Object.keys(tree.nodesById).sort()).toEqual(
      [tree.centerNodeId, 'Health'].sort(),
    )
    expect(getNode(tree, tree.centerNodeId).childIds).toEqual(['Health'])
  })

  it('leaves the center node alone', () => {
    const tree = makeTree()
    expect(deleteNode(tree, tree.centerNodeId)).toBe(tree)
  })
})
