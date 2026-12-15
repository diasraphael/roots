import type { ChildNodeKind, NodeTamil, TagVersion, Tree } from '@/models/tree'
import {
  addChildNode,
  addNodeTag,
  changeNodeDescription,
  changeNodeTagNote,
  changeNodeTagTamil,
  changeNodeTamil,
  changeNodeKind,
  copyCollapsedStates,
  deleteNode,
  removeNodeTag,
  renameNode,
  renameTree,
  toggleNodeCollapsed,
  type NewNodeDetails,
} from '@/models/treeOperations'
import {
  canRedo,
  canUndo,
  createHistory,
  recordChange,
  redo,
  replacePresent,
  undo,
  type History,
} from '@/utils/history'

export type TreesState = {
  /** Ids of all trees, newest first. */
  treeIds: string[]
  /** Each tree together with its undo and redo history. */
  historiesByTreeId: Record<string, History<Tree>>
}

export const emptyTreesState: TreesState = {
  treeIds: [],
  historiesByTreeId: {},
}

export type TreesAction =
  | { type: 'treeCreated'; tree: Tree }
  | { type: 'treesLoaded'; trees: Tree[] }
  | {
      type: 'treesSynced'
      /** Trees another tab added or changed. */
      changedTrees: Tree[]
      /** Trees another tab deleted. */
      removedTreeIds: string[]
    }
  | { type: 'treeDeleted'; treeId: string }
  | {
      type: 'nodeAdded'
      treeId: string
      parentId: string
      newNode: NewNodeDetails
    }
  | { type: 'treeRenamed'; treeId: string; name: string }
  | { type: 'nodeRenamed'; treeId: string; nodeId: string; title: string }
  | {
      type: 'nodeKindChanged'
      treeId: string
      nodeId: string
      kind: ChildNodeKind
    }
  | {
      type: 'nodeDescriptionChanged'
      treeId: string
      nodeId: string
      description: string
    }
  | {
      type: 'nodeTamilChanged'
      treeId: string
      nodeId: string
      tamil: NodeTamil
    }
  | {
      type: 'nodeTagAdded'
      treeId: string
      nodeId: string
      tag: string
      note?: string
      tamil?: TagVersion
    }
  | {
      type: 'nodeTagTamilChanged'
      treeId: string
      nodeId: string
      tag: string
      tamil: TagVersion
    }
  | { type: 'nodeTagRemoved'; treeId: string; nodeId: string; tag: string }
  | {
      type: 'nodeTagNoteChanged'
      treeId: string
      nodeId: string
      tag: string
      note: string
    }
  | { type: 'nodeCollapseToggled'; treeId: string; nodeId: string }
  | { type: 'nodeDeleted'; treeId: string; nodeId: string }
  | { type: 'undone'; treeId: string }
  | { type: 'redone'; treeId: string }

export function treesReducer(
  state: TreesState,
  action: TreesAction,
): TreesState {
  switch (action.type) {
    case 'treeCreated':
      // A tree with this id is already stored, so there is nothing to add.
      if (findHistory(state, action.tree.id)) return state

      return {
        treeIds: [action.tree.id, ...state.treeIds],
        historiesByTreeId: {
          ...state.historiesByTreeId,
          [action.tree.id]: createHistory(action.tree),
        },
      }

    // Trees read back from storage. A tree already here is newer, so it stays.
    case 'treesLoaded': {
      const newTrees = action.trees.filter(
        (tree) => !findHistory(state, tree.id),
      )
      return {
        treeIds: [...state.treeIds, ...newTrees.map((tree) => tree.id)],
        historiesByTreeId: {
          ...state.historiesByTreeId,
          ...Object.fromEntries(
            newTrees.map((tree) => [tree.id, createHistory(tree)]),
          ),
        },
      }
    }

    // Another tab changed the saved trees. Their version replaces ours, and
    // the undo history of a replaced tree starts again from it.
    case 'treesSynced': {
      const addedTrees = action.changedTrees.filter(
        (tree) => !findHistory(state, tree.id),
      )
      const treeIds = [
        ...addedTrees.map((tree) => tree.id),
        ...state.treeIds,
      ].filter((treeId) => !action.removedTreeIds.includes(treeId))

      const historiesByTreeId = { ...state.historiesByTreeId }
      for (const treeId of action.removedTreeIds)
        delete historiesByTreeId[treeId]
      for (const tree of action.changedTrees) {
        historiesByTreeId[tree.id] = createHistory(tree)
      }
      return { treeIds, historiesByTreeId }
    }

    case 'treeDeleted': {
      const remainingHistories = { ...state.historiesByTreeId }
      delete remainingHistories[action.treeId]
      return {
        treeIds: state.treeIds.filter((treeId) => treeId !== action.treeId),
        historiesByTreeId: remainingHistories,
      }
    }

    case 'nodeAdded':
      return recordTreeChange(state, action.treeId, (tree) =>
        addChildNode(tree, action.parentId, action.newNode),
      )

    case 'treeRenamed':
      return recordTreeChange(state, action.treeId, (tree) =>
        renameTree(tree, action.name),
      )

    case 'nodeRenamed':
      return recordTreeChange(state, action.treeId, (tree) =>
        renameNode(tree, action.nodeId, action.title),
      )

    case 'nodeKindChanged':
      return recordTreeChange(state, action.treeId, (tree) =>
        changeNodeKind(tree, action.nodeId, action.kind),
      )

    case 'nodeDescriptionChanged':
      return recordTreeChange(state, action.treeId, (tree) =>
        changeNodeDescription(tree, action.nodeId, action.description),
      )

    case 'nodeTamilChanged':
      return recordTreeChange(state, action.treeId, (tree) =>
        changeNodeTamil(tree, action.nodeId, action.tamil),
      )

    case 'nodeTagAdded':
      return recordTreeChange(state, action.treeId, (tree) =>
        addNodeTag(tree, action.nodeId, action.tag, action.note, action.tamil),
      )

    case 'nodeTagTamilChanged':
      return recordTreeChange(state, action.treeId, (tree) =>
        changeNodeTagTamil(tree, action.nodeId, action.tag, action.tamil),
      )

    case 'nodeTagRemoved':
      return recordTreeChange(state, action.treeId, (tree) =>
        removeNodeTag(tree, action.nodeId, action.tag),
      )

    case 'nodeTagNoteChanged':
      return recordTreeChange(state, action.treeId, (tree) =>
        changeNodeTagNote(tree, action.nodeId, action.tag, action.note),
      )

    case 'nodeDeleted':
      return recordTreeChange(state, action.treeId, (tree) =>
        deleteNode(tree, action.nodeId),
      )

    // Opening or closing a node is about what you see, not about the
    // content, so it is not an undo step.
    case 'nodeCollapseToggled':
      return changeHistory(state, action.treeId, (history) =>
        replacePresent(
          history,
          toggleNodeCollapsed(history.present, action.nodeId),
        ),
      )

    case 'undone':
      return changeHistory(state, action.treeId, (history) =>
        stepThroughHistory(history, undo),
      )

    case 'redone':
      return changeHistory(state, action.treeId, (history) =>
        stepThroughHistory(history, redo),
      )
  }
}

/**
 * Applies a change to one tree and saves it as a step that can be undone.
 * If the change did nothing (for example, deleting a node that is already
 * gone), no undo step is added.
 */
function recordTreeChange(
  state: TreesState,
  treeId: string,
  change: (tree: Tree) => Tree,
): TreesState {
  return changeHistory(state, treeId, (history) => {
    const changedTree = change(history.present)
    if (changedTree === history.present) return history

    return recordChange(history, changedTree)
  })
}

/** Goes back or forward in a tree's history, keeping collapsed nodes as they are now. */
function stepThroughHistory(
  history: History<Tree>,
  step: (history: History<Tree>) => History<Tree>,
): History<Tree> {
  const steppedHistory = step(history)
  if (steppedHistory === history) return history

  return replacePresent(
    steppedHistory,
    copyCollapsedStates(history.present, steppedHistory.present),
  )
}

/** Updates one tree's history. Does nothing if that tree does not exist. */
function changeHistory(
  state: TreesState,
  treeId: string,
  update: (history: History<Tree>) => History<Tree>,
): TreesState {
  const history = findHistory(state, treeId)
  if (!history) return state

  const updatedHistory = update(history)
  if (updatedHistory === history) return state

  return {
    ...state,
    historiesByTreeId: {
      ...state.historiesByTreeId,
      [treeId]: updatedHistory,
    },
  }
}

/** Finds a tree's history, or undefined if there is no such tree. */
function findHistory(
  state: TreesState,
  treeId: string,
): History<Tree> | undefined {
  // `hasOwn` stops ids like "constructor" from matching built-in properties.
  return Object.hasOwn(state.historiesByTreeId, treeId)
    ? state.historiesByTreeId[treeId]
    : undefined
}

// ---------- Reading the state ----------

/** All trees, newest first. */
export function getAllTrees(state: TreesState): Tree[] {
  return state.treeIds.map((treeId) => state.historiesByTreeId[treeId].present)
}

export function findTree(state: TreesState, treeId: string): Tree | undefined {
  return findHistory(state, treeId)?.present
}

export function canUndoTree(state: TreesState, treeId: string): boolean {
  const history = findHistory(state, treeId)
  return history !== undefined && canUndo(history)
}

export function canRedoTree(state: TreesState, treeId: string): boolean {
  const history = findHistory(state, treeId)
  return history !== undefined && canRedo(history)
}
