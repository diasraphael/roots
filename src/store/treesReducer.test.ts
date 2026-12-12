import { describe, expect, it } from 'vitest'
import { createTree, getFirstQuestionText } from '@/models/treeOperations'
import {
  canRedoTree,
  canUndoTree,
  emptyTreesState,
  findTree,
  getAllTrees,
  treesReducer,
  type TreesAction,
  type TreesState,
} from '@/store/treesReducer'

function makeTree(id: string) {
  return createTree({
    id,
    name: `Tree ${id}`,
    centerLabel: 'Me',
    firstQuestion: '',
    glowColorId: 'gold',
  })
}

function applyActions(...actions: TreesAction[]): TreesState {
  return actions.reduce(treesReducer, emptyTreesState)
}

describe('treesReducer', () => {
  it('lists newest trees first', () => {
    const state = applyActions(
      { type: 'treeCreated', tree: makeTree('a') },
      { type: 'treeCreated', tree: makeTree('b') },
    )
    expect(getAllTrees(state).map((tree) => tree.id)).toEqual(['b', 'a'])
  })

  it('deletes a tree', () => {
    const state = applyActions(
      { type: 'treeCreated', tree: makeTree('a') },
      { type: 'treeDeleted', treeId: 'a' },
    )
    expect(getAllTrees(state)).toEqual([])
    expect(findTree(state, 'a')).toBeUndefined()
  })

  it('adds nodes at any depth and keeps trees separate', () => {
    const treeA = makeTree('a')
    const state = applyActions(
      { type: 'treeCreated', tree: treeA },
      { type: 'treeCreated', tree: makeTree('b') },
      {
        type: 'nodeAdded',
        treeId: 'a',
        parentId: treeA.centerNodeId,
        newNode: { id: 'career', kind: 'branch', title: 'Career' },
      },
      {
        type: 'nodeAdded',
        treeId: 'a',
        parentId: 'career',
        newNode: { id: 'q1', kind: 'question', title: 'What do I want?' },
      },
      {
        type: 'nodeAdded',
        treeId: 'a',
        parentId: 'q1',
        newNode: { id: 'ans1', kind: 'answer', title: 'A new job' },
      },
    )

    expect(Object.keys(findTree(state, 'a')!.nodesById)).toHaveLength(4)
    expect(Object.keys(findTree(state, 'b')!.nodesById)).toHaveLength(1)
  })

  it('undoes and redoes changes', () => {
    const tree = makeTree('a')
    let state = applyActions(
      { type: 'treeCreated', tree },
      {
        type: 'nodeRenamed',
        treeId: 'a',
        nodeId: tree.centerNodeId,
        title: 'I',
      },
    )
    expect(canUndoTree(state, 'a')).toBe(true)

    state = treesReducer(state, { type: 'undone', treeId: 'a' })
    expect(findTree(state, 'a')!.nodesById[tree.centerNodeId].title).toBe('Me')
    expect(canRedoTree(state, 'a')).toBe(true)

    state = treesReducer(state, { type: 'redone', treeId: 'a' })
    expect(findTree(state, 'a')!.nodesById[tree.centerNodeId].title).toBe('I')
  })

  it('renames a tree as a step that can be undone', () => {
    let state = applyActions(
      { type: 'treeCreated', tree: makeTree('a') },
      { type: 'treeRenamed', treeId: 'a', name: 'New name' },
    )
    expect(findTree(state, 'a')!.name).toBe('New name')

    state = treesReducer(state, { type: 'undone', treeId: 'a' })

    expect(findTree(state, 'a')!.name).toBe('Tree a')
  })

  it('does not count collapsing a node as an undo step', () => {
    const tree = makeTree('a')
    const state = applyActions(
      { type: 'treeCreated', tree },
      {
        type: 'nodeCollapseToggled',
        treeId: 'a',
        nodeId: tree.centerNodeId,
      },
    )

    expect(findTree(state, 'a')!.nodesById[tree.centerNodeId].isCollapsed).toBe(
      true,
    )
    expect(canUndoTree(state, 'a')).toBe(false)
  })

  it('ignores actions for a tree that does not exist', () => {
    const state = applyActions({ type: 'treeCreated', tree: makeTree('a') })
    const next = treesReducer(state, { type: 'undone', treeId: 'missing' })
    expect(next).toBe(state)
  })

  it('keeps the collapsed state when undoing an earlier change', () => {
    const tree = makeTree('a')
    const centerId = tree.centerNodeId
    const state = applyActions(
      { type: 'treeCreated', tree },
      {
        type: 'nodeAdded',
        treeId: 'a',
        parentId: centerId,
        newNode: { id: 'career', kind: 'branch', title: 'Career' },
      },
      {
        type: 'nodeAdded',
        treeId: 'a',
        parentId: 'career',
        newNode: { id: 'q1', kind: 'question', title: 'What do I want?' },
      },
      { type: 'nodeCollapseToggled', treeId: 'a', nodeId: 'career' },
      { type: 'undone', treeId: 'a' },
    )

    const careerNode = findTree(state, 'a')!.nodesById['career']
    expect(careerNode.isCollapsed).toBe(true)
    expect(findTree(state, 'a')!.nodesById['q1']).toBeUndefined()
  })

  it('ignores a second delete of the same node and adds no undo step', () => {
    const tree = makeTree('a')
    const deleteCareer: TreesAction = {
      type: 'nodeDeleted',
      treeId: 'a',
      nodeId: 'career',
    }
    const afterFirstDelete = applyActions(
      { type: 'treeCreated', tree },
      {
        type: 'nodeAdded',
        treeId: 'a',
        parentId: tree.centerNodeId,
        newNode: { id: 'career', kind: 'branch', title: 'Career' },
      },
      deleteCareer,
    )

    const afterSecondDelete = treesReducer(afterFirstDelete, deleteCareer)

    expect(afterSecondDelete).toBe(afterFirstDelete)
  })

  it('does not mistake built-in property names for trees', () => {
    const state = applyActions({ type: 'treeCreated', tree: makeTree('a') })

    expect(findTree(state, 'constructor')).toBeUndefined()
    expect(canUndoTree(state, 'constructor')).toBe(false)
    expect(canRedoTree(state, 'constructor')).toBe(false)
  })

  it('ignores creating a tree whose id is already used', () => {
    const tree = makeTree('a')
    const state = applyActions({ type: 'treeCreated', tree })
    const next = treesReducer(state, { type: 'treeCreated', tree })

    expect(next).toBe(state)
    expect(next.treeIds).toEqual(['a'])
  })

  it('sets the first question and lets it be undone', () => {
    let state = applyActions(
      { type: 'treeCreated', tree: makeTree('a') },
      {
        type: 'firstQuestionSet',
        treeId: 'a',
        question: 'Who am I?',
        newNodeId: 'question-1',
      },
    )
    expect(getFirstQuestionText(findTree(state, 'a')!)).toBe('Who am I?')

    state = treesReducer(state, { type: 'undone', treeId: 'a' })
    expect(getFirstQuestionText(findTree(state, 'a')!)).toBe('')
  })

  describe('trees read from storage', () => {
    it('adds saved trees after the ones already here', () => {
      const state = applyActions(
        { type: 'treeCreated', tree: makeTree('new') },
        {
          type: 'treesLoaded',
          trees: [makeTree('saved-1'), makeTree('saved-2')],
        },
      )

      expect(state.treeIds).toEqual(['new', 'saved-1', 'saved-2'])
    })

    it('keeps the tree already here when a saved one has the same id', () => {
      const current = makeTree('same')
      const state = applyActions(
        { type: 'treeCreated', tree: current },
        {
          type: 'nodeRenamed',
          treeId: 'same',
          nodeId: current.centerNodeId,
          title: 'Changed',
        },
        { type: 'treesLoaded', trees: [makeTree('same')] },
      )

      expect(state.treeIds).toEqual(['same'])
      expect(
        findTree(state, 'same')!.nodesById[current.centerNodeId].title,
      ).toBe('Changed')
    })
  })

  describe('trees changed in another tab', () => {
    it('adds new trees first, replaces changed ones and removes deleted ones', () => {
      const old = makeTree('changed')
      const replacement = { ...makeTree('changed'), name: 'Changed elsewhere' }
      let state = applyActions(
        { type: 'treeCreated', tree: old },
        { type: 'treeCreated', tree: makeTree('deleted') },
        { type: 'treeCreated', tree: makeTree('kept') },
      )

      state = treesReducer(state, {
        type: 'treesSynced',
        changedTrees: [replacement, makeTree('added')],
        removedTreeIds: ['deleted'],
      })

      expect(state.treeIds).toEqual(['added', 'kept', 'changed'])
      expect(findTree(state, 'changed')!.name).toBe('Changed elsewhere')
      expect(findTree(state, 'deleted')).toBeUndefined()
    })

    it('starts the undo history of a replaced tree again', () => {
      const tree = makeTree('a')
      let state = applyActions(
        { type: 'treeCreated', tree },
        {
          type: 'nodeRenamed',
          treeId: 'a',
          nodeId: tree.centerNodeId,
          title: 'Mine',
        },
      )
      expect(canUndoTree(state, 'a')).toBe(true)

      state = treesReducer(state, {
        type: 'treesSynced',
        changedTrees: [makeTree('a')],
        removedTreeIds: [],
      })

      expect(canUndoTree(state, 'a')).toBe(false)
    })
  })
})
