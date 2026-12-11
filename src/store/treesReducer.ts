import type { NodeKind, Tree } from '@/models/tree'
import {
  addChildNode,
  changeNodeKind,
  deleteNode,
  renameNode,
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
  | { type: 'treeDeleted'; treeId: string }
  | {
      type: 'nodeAdded'
      treeId: string
      parentId: string
      newNode: NewNodeDetails
    }
  | { type: 'nodeRenamed'; treeId: string; nodeId: string; title: string }
  | { type: 'nodeKindChanged'; treeId: string; nodeId: string; kind: NodeKind }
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
      return {
        treeIds: [action.tree.id, ...state.treeIds],
        historiesByTreeId: {
          ...state.historiesByTreeId,
          [action.tree.id]: createHistory(action.tree),
        },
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

    case 'nodeRenamed':
      return recordTreeChange(state, action.treeId, (tree) =>
        renameNode(tree, action.nodeId, action.title),
      )

    case 'nodeKindChanged':
      return recordTreeChange(state, action.treeId, (tree) =>
        changeNodeKind(tree, action.nodeId, action.kind),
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
      return changeHistory(state, action.treeId, undo)

    case 'redone':
      return changeHistory(state, action.treeId, redo)
  }
}

/** Applies a change to one tree and saves it as a step that can be undone. */
function recordTreeChange(
  state: TreesState,
  treeId: string,
  change: (tree: Tree) => Tree,
): TreesState {
  return changeHistory(state, treeId, (history) =>
    recordChange(history, change(history.present)),
  )
}

/** Updates one tree's history. Does nothing if that tree does not exist. */
function changeHistory(
  state: TreesState,
  treeId: string,
  update: (history: History<Tree>) => History<Tree>,
): TreesState {
  const history = state.historiesByTreeId[treeId]
  if (!history) return state

  return {
    ...state,
    historiesByTreeId: {
      ...state.historiesByTreeId,
      [treeId]: update(history),
    },
  }
}

// ---------- Reading the state ----------

/** All trees, newest first. */
export function getAllTrees(state: TreesState): Tree[] {
  return state.treeIds.map((treeId) => state.historiesByTreeId[treeId].present)
}

export function findTree(state: TreesState, treeId: string): Tree | undefined {
  return state.historiesByTreeId[treeId]?.present
}

export function canUndoTree(state: TreesState, treeId: string): boolean {
  const history = state.historiesByTreeId[treeId]
  return history !== undefined && canUndo(history)
}

export function canRedoTree(state: TreesState, treeId: string): boolean {
  const history = state.historiesByTreeId[treeId]
  return history !== undefined && canRedo(history)
}
