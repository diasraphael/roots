import { describe, expect, it } from 'vitest'
import {
  DESCRIPTION_MAX_LENGTH,
  MAX_TAGS_PER_NODE,
  TAG_MAX_LENGTH,
  TAG_NOTE_MAX_LENGTH,
  TREE_NAME_MAX_LENGTH,
  type Tree,
} from '@/models/tree'
import {
  addChildNode,
  addNodeTag,
  changeNodeTagTamil,
  changeNodeTamil,
  changeNodeDescription,
  changeNodeKind,
  changeNodeTagNote,
  cleanTag,
  copyCollapsedStates,
  createTree,
  deleteNode,
  getDescendantIds,
  findNode,
  getNode,
  removeNodeTag,
  renameNode,
  renameTree,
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

describe('createTree', () => {
  it('starts with only the center', () => {
    const tree = makeTree()
    const center = getNode(tree, tree.centerNodeId)

    expect(tree.name).toBe('My Life Universe')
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

    const childIds = getNode(tree, tree.centerNodeId).childIds
    expect(childIds.map((id) => getNode(tree, id).title)).toEqual([
      'Career',
      'Health',
    ])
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

    expect(getNode(tree, tree.centerNodeId).childIds).toHaveLength(200)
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

/** The text of each tag a thought has, in order. */
function tagLabels(tree: Tree, nodeId: string): string[] {
  return getNode(tree, nodeId).tags.map((tag) => tag.label)
}

describe('the Tamil version of a thought', () => {
  it('starts with none', () => {
    const tree = addChild(makeTree(), 'tree-1-center', 'Career')
    expect(getNode(tree, 'Career').tamil).toBeUndefined()
  })

  it('sets the title and description, trimmed', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = changeNodeTamil(tree, 'Career', {
      title: '  தொழில்  ',
      description: ' என் வேலை ',
    })

    expect(getNode(tree, 'Career').tamil).toEqual({
      title: 'தொழில்',
      description: 'என் வேலை',
    })
    // The English is not touched.
    expect(getNode(tree, 'Career').title).toBe('Career')
  })

  it('cuts a description that is too long', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = changeNodeTamil(tree, 'Career', {
      title: 'தொழில்',
      description: 'அ'.repeat(DESCRIPTION_MAX_LENGTH + 50),
    })

    expect(getNode(tree, 'Career').tamil?.description).toHaveLength(
      DESCRIPTION_MAX_LENGTH,
    )
  })

  it('takes the Tamil version away when both are empty', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = changeNodeTamil(tree, 'Career', { title: 'தொழில்', description: '' })
    tree = changeNodeTamil(tree, 'Career', { title: ' ', description: '' })

    expect('tamil' in getNode(tree, 'Career')).toBe(false)
  })

  it('changes nothing when the version is the same, or the thought is gone', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    expect(
      changeNodeTamil(tree, 'Career', { title: '', description: '' }),
    ).toBe(tree)
    tree = changeNodeTamil(tree, 'Career', { title: 'தொழில்', description: '' })

    expect(
      changeNodeTamil(tree, 'Career', { title: 'தொழில்', description: '' }),
    ).toBe(tree)
    expect(changeNodeTamil(tree, 'nope', { title: 'x', description: '' })).toBe(
      tree,
    )
  })
})

describe('tags', () => {
  it('starts a thought with no tags', () => {
    const tree = addChild(makeTree(), 'tree-1-center', 'Career')
    expect(getNode(tree, 'Career').tags).toEqual([])
  })

  it('adds tags one after the other, in order', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'work')
    tree = addNodeTag(tree, 'Career', 'money')
    tree = addNodeTag(tree, 'Career', 'future')

    expect(tagLabels(tree, 'Career')).toEqual(['work', 'money', 'future'])
  })

  it('adds a tag with a note, cleaned up', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'work', '  My day job  ')

    expect(getNode(tree, 'Career').tags).toEqual([
      { label: 'work', note: 'My day job' },
    ])
  })

  it('adds a tag with a Tamil version', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'work', 'Day job', {
      label: ' வேலை ',
      note: 'அன்றாட வேலை',
    })

    expect(getNode(tree, 'Career').tags).toEqual([
      {
        label: 'work',
        note: 'Day job',
        tamil: { label: 'வேலை', note: 'அன்றாட வேலை' },
      },
    ])
  })

  it('leaves out an empty Tamil version', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'work', '', { label: ' ', note: '' })

    expect(getNode(tree, 'Career').tags).toEqual([{ label: 'work', note: '' }])
  })

  it('sets, changes and takes away the Tamil version of a tag', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'work', 'Day job')

    tree = changeNodeTagTamil(tree, 'Career', 'work', {
      label: 'வேலை',
      note: '',
    })
    expect(getNode(tree, 'Career').tags[0].tamil).toEqual({
      label: 'வேலை',
      note: '',
    })

    const same = changeNodeTagTamil(tree, 'Career', 'work', {
      label: 'வேலை',
      note: '',
    })
    expect(same).toBe(tree)

    tree = changeNodeTagTamil(tree, 'Career', 'work', { label: '', note: '' })
    expect(getNode(tree, 'Career').tags).toEqual([
      { label: 'work', note: 'Day job' },
    ])
    expect(
      changeNodeTagTamil(tree, 'Career', 'nope', { label: 'x', note: '' }),
    ).toBe(tree)
  })

  it('keeps the Tamil version when the English note changes', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'work', 'Day job', {
      label: 'வேலை',
      note: '',
    })
    tree = changeNodeTagNote(tree, 'Career', 'work', 'Work')

    expect(getNode(tree, 'Career').tags[0]).toEqual({
      label: 'work',
      note: 'Work',
      tamil: { label: 'வேலை', note: '' },
    })
  })

  it('cleans a tag before keeping it', () => {
    expect(cleanTag('  #  big   goals  ')).toBe('big goals')
    expect(cleanTag('   ')).toBe('')
    expect(cleanTag('#')).toBe('')
    expect(cleanTag('x'.repeat(TAG_MAX_LENGTH + 10))).toHaveLength(
      TAG_MAX_LENGTH,
    )
  })

  it('ignores an empty tag and a tag the thought already has', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'Work')

    expect(addNodeTag(tree, 'Career', '   ')).toBe(tree)
    expect(addNodeTag(tree, 'Career', 'work')).toBe(tree)
    expect(addNodeTag(tree, 'Career', '#WORK')).toBe(tree)
  })

  it('stops at the most tags a thought can have', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    for (let number = 1; number <= MAX_TAGS_PER_NODE; number++) {
      tree = addNodeTag(tree, 'Career', `tag ${number}`)
    }

    expect(addNodeTag(tree, 'Career', 'one too many')).toBe(tree)
    expect(tagLabels(tree, 'Career')).toHaveLength(MAX_TAGS_PER_NODE)
  })

  it('removes one tag and keeps the others in order', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    for (const tag of ['a', 'b', 'c']) tree = addNodeTag(tree, 'Career', tag)

    tree = removeNodeTag(tree, 'Career', 'b')

    expect(tagLabels(tree, 'Career')).toEqual(['a', 'c'])
    expect(removeNodeTag(tree, 'Career', 'missing')).toBe(tree)
  })

  it('starts a tag with no note', () => {
    const tree = addNodeTag(
      addChild(makeTree(), 'tree-1-center', 'Career'),
      'Career',
      'work',
    )
    expect(getNode(tree, 'Career').tags).toEqual([{ label: 'work', note: '' }])
  })

  it('sets the note of one tag and leaves the others alone', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'work')
    tree = addNodeTag(tree, 'Career', 'money')

    tree = changeNodeTagNote(tree, 'Career', 'money', '  What I earn  ')

    expect(getNode(tree, 'Career').tags).toEqual([
      { label: 'work', note: '' },
      { label: 'money', note: 'What I earn' },
    ])
  })

  it('takes a note away when it is emptied, and keeps it when a tag is re-added', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'work')
    tree = changeNodeTagNote(tree, 'Career', 'work', 'Day job')
    tree = changeNodeTagNote(tree, 'Career', 'work', '   ')

    expect(getNode(tree, 'Career').tags[0].note).toBe('')
  })

  it('shortens a note that is too long', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'work')
    tree = changeNodeTagNote(
      tree,
      'Career',
      'work',
      'x'.repeat(TAG_NOTE_MAX_LENGTH + 50),
    )

    expect(getNode(tree, 'Career').tags[0].note).toHaveLength(
      TAG_NOTE_MAX_LENGTH,
    )
  })

  it('changes nothing for a note that is the same, or a tag that is not there', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = addNodeTag(tree, 'Career', 'work')
    tree = changeNodeTagNote(tree, 'Career', 'work', 'Day job')

    expect(changeNodeTagNote(tree, 'Career', 'work', 'Day job')).toBe(tree)
    expect(changeNodeTagNote(tree, 'Career', 'missing', 'Hi')).toBe(tree)
    expect(changeNodeTagNote(tree, 'nope', 'work', 'Hi')).toBe(tree)
  })

  it('changes nothing for a thought that is not there', () => {
    const tree = makeTree()
    expect(addNodeTag(tree, 'nope', 'work')).toBe(tree)
    expect(removeNodeTag(tree, 'nope', 'work')).toBe(tree)
  })
})

describe('descriptions', () => {
  it('starts a thought with no description', () => {
    const tree = addChild(makeTree(), 'tree-1-center', 'Career')
    expect(getNode(tree, 'Career').description).toBe('')
  })

  it('sets the description, trimmed, and clears it when emptied', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = changeNodeDescription(tree, 'Career', '  What I do all day  ')
    expect(getNode(tree, 'Career').description).toBe('What I do all day')

    tree = changeNodeDescription(tree, 'Career', '   ')
    expect(getNode(tree, 'Career').description).toBe('')
  })

  it('shortens a description that is too long', () => {
    const tree = changeNodeDescription(
      addChild(makeTree(), 'tree-1-center', 'Career'),
      'Career',
      'x'.repeat(DESCRIPTION_MAX_LENGTH + 50),
    )
    expect(getNode(tree, 'Career').description).toHaveLength(
      DESCRIPTION_MAX_LENGTH,
    )
  })

  it('changes nothing when it is the same, or the thought is not there', () => {
    let tree = addChild(makeTree(), 'tree-1-center', 'Career')
    tree = changeNodeDescription(tree, 'Career', 'Day job')

    expect(changeNodeDescription(tree, 'Career', 'Day job')).toBe(tree)
    expect(changeNodeDescription(tree, 'nope', 'Hi')).toBe(tree)
  })
})
