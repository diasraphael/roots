import { describe, expect, it } from 'vitest'
import { TREE_NAME_MAX_LENGTH, type Tree } from '@/models/tree'
import {
  addChildNode,
  changeNodeKind,
  copyCollapsedStates,
  createTree,
  deleteNode,
  getChildren,
  getDescendantIds,
  findNode,
  getFirstQuestionText,
  getNode,
  renameNode,
  renameTree,
  setFirstQuestion,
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

function makeTreeWithQuestion(): Tree {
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
  it('starts with the center and the first question under it', () => {
    const tree = makeTreeWithQuestion()
    const center = getNode(tree, tree.centerNodeId)
    const question = getNode(tree, tree.firstQuestionNodeId!)

    expect(tree.name).toBe('My Life Universe')
    expect(center).toMatchObject({
      kind: 'center',
      title: 'Me',
      parentId: null,
      childIds: [question.id],
    })
    expect(question).toMatchObject({
      kind: 'question',
      title: 'Who am I?',
      parentId: center.id,
      childIds: [],
    })
    expect(getFirstQuestionText(tree)).toBe('Who am I?')
  })

  it('starts with only the center when there is no first question', () => {
    const tree = createTree({
      id: 'tree-2',
      name: 'Empty',
      centerLabel: 'Me',
      firstQuestion: '',
      glowColorId: 'gold',
    })

    expect(tree.firstQuestionNodeId).toBeNull()
    expect(Object.keys(tree.nodesById)).toHaveLength(1)
    expect(getFirstQuestionText(tree)).toBe('')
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

  it('leaves the tree unchanged when the parent does not exist', () => {
    const tree = makeTree()
    expect(addChild(tree, 'missing', 'Career')).toBe(tree)
  })

  it('throws when the new node id is already used', () => {
    const tree = addChild(makeTree(), makeTree().centerNodeId, 'Career')
    expect(() => addChild(tree, tree.centerNodeId, 'Career')).toThrow(
      /already exists/,
    )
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

describe('renameTree', () => {
  it('changes only the name', () => {
    const tree = makeTree()

    expect(renameTree(tree, 'My Roots')).toEqual({ ...tree, name: 'My Roots' })
  })

  it('gives back the same tree when the name is the same', () => {
    const tree = makeTree()

    expect(renameTree(tree, tree.name)).toBe(tree)
  })

  it('cuts a name that is too long', () => {
    const name = renameTree(makeTree(), 'x'.repeat(500)).name

    expect(name).toHaveLength(TREE_NAME_MAX_LENGTH)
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

describe('changing a node that is not there', () => {
  it('leaves the tree unchanged for every kind of change', () => {
    const tree = makeTree()

    expect(renameNode(tree, 'gone', 'x')).toBe(tree)
    expect(changeNodeKind(tree, 'gone', 'goal')).toBe(tree)
    expect(toggleNodeCollapsed(tree, 'gone')).toBe(tree)
    expect(deleteNode(tree, 'gone')).toBe(tree)
  })

  it('does not mistake built-in property names for nodes', () => {
    const tree = makeTree()

    expect(findNode(tree, 'constructor')).toBeUndefined()
    expect(deleteNode(tree, 'constructor')).toBe(tree)
  })
})

describe('the center node', () => {
  it('keeps its kind when asked to change', () => {
    const tree = makeTree()
    expect(changeNodeKind(tree, tree.centerNodeId, 'idea')).toBe(tree)
  })

  it('can be renamed', () => {
    const tree = renameNode(makeTree(), makeTree().centerNodeId, 'I')
    expect(getNode(tree, tree.centerNodeId).title).toBe('I')
  })
})

describe('copyCollapsedStates', () => {
  it('takes collapsed states from one tree and keeps everything else', () => {
    const base = addChild(makeTree(), makeTree().centerNodeId, 'Career')
    const collapsed = toggleNodeCollapsed(base, 'Career')
    const renamed = renameNode(base, 'Career', 'Work')

    const result = copyCollapsedStates(collapsed, renamed)

    expect(getNode(result, 'Career')).toMatchObject({
      title: 'Work',
      isCollapsed: true,
    })
  })
})

describe('setFirstQuestion', () => {
  const noQuestion = makeTree

  it('changes the text of an existing question', () => {
    const tree = setFirstQuestion(
      makeTreeWithQuestion(),
      'What do I want next year?',
      'x',
    )

    expect(getFirstQuestionText(tree)).toBe('What do I want next year?')
    expect(Object.keys(tree.nodesById)).toHaveLength(2)
  })

  it('returns the same tree when the question does not change', () => {
    const tree = makeTreeWithQuestion()
    expect(setFirstQuestion(tree, 'Who am I?', 'x')).toBe(tree)
  })

  it('ignores an empty question', () => {
    const tree = makeTreeWithQuestion()
    expect(setFirstQuestion(tree, '', 'x')).toBe(tree)
    const empty = noQuestion()
    expect(setFirstQuestion(empty, '', 'x')).toBe(empty)
  })

  it('adds the question node the first time', () => {
    const tree = setFirstQuestion(noQuestion(), 'Who am I?', 'question-1')

    expect(tree.firstQuestionNodeId).toBe('question-1')
    expect(getNode(tree, 'question-1')).toMatchObject({
      kind: 'question',
      parentId: tree.centerNodeId,
    })
    expect(getNode(tree, tree.centerNodeId).childIds).toEqual(['question-1'])
  })

  it('moves the branches the center already has under the new question', () => {
    let tree = noQuestion()
    tree = addChild(tree, tree.centerNodeId, 'Career')
    tree = addChild(tree, tree.centerNodeId, 'Health')

    tree = setFirstQuestion(tree, 'Who am I?', 'question-1')

    expect(getNode(tree, tree.centerNodeId).childIds).toEqual(['question-1'])
    expect(getNode(tree, 'question-1').childIds).toEqual(['Career', 'Health'])
    expect(getNode(tree, 'Career').parentId).toBe('question-1')
  })

  it('refuses an id that is already used', () => {
    const tree = addChild(noQuestion(), 'tree-1-center', 'Career')
    expect(() => setFirstQuestion(tree, 'Who am I?', 'Career')).toThrow(
      /already exists/,
    )
  })

  it('cannot be deleted or changed to another kind', () => {
    const tree = makeTreeWithQuestion()
    const questionId = tree.firstQuestionNodeId!

    expect(deleteNode(tree, questionId)).toBe(tree)
    expect(changeNodeKind(tree, questionId, 'goal')).toBe(tree)
  })
})
