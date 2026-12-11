import { useState } from 'react'
import type { ChildNodeKind, Tree } from '@/models/tree'
import { findNode } from '@/models/treeOperations'
import { getChildKindDetails, getKindOfNewThought } from '@/data/nodeKinds'
import { useTrees } from '@/store/TreesContext'
import { createId } from '@/utils/createId'

/** The ways to change one tree from the canvas, and which thought is open. */
export function useTreeEditing(tree: Tree) {
  const { dispatch } = useTrees()
  const treeId = tree.id
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)

  /** Adds a thought under `parentId` and opens it so its text can be typed. */
  function addThought(parentId: string) {
    const parent = findNode(tree, parentId)
    if (!parent) return

    // What grows out of the center or the first question is a branch.
    const isTopLevel =
      parentId === tree.centerNodeId || parentId === tree.firstQuestionNodeId
    const kind = isTopLevel ? 'branch' : getKindOfNewThought(parent.kind)
    const newThought = {
      id: createId(),
      kind,
      title: getChildKindDetails(kind).newThoughtTitle,
    }

    // A collapsed node hides its children, so open it to show the new one.
    if (parent.isCollapsed) {
      dispatch({ type: 'nodeCollapseToggled', treeId, nodeId: parentId })
    }
    dispatch({ type: 'nodeAdded', treeId, parentId, newNode: newThought })
    setEditingNodeId(newThought.id)
  }

  /** Adds a branch under the first question, or under the center if none. */
  function addBranch() {
    addThought(tree.firstQuestionNodeId ?? tree.centerNodeId)
  }

  return {
    editingNodeId,
    startEditing: setEditingNodeId,
    stopEditing: () => setEditingNodeId(null),
    addThought,
    addBranch,
    renameNode: (nodeId: string, title: string) =>
      dispatch({ type: 'nodeRenamed', treeId, nodeId, title }),
    changeKind: (nodeId: string, kind: ChildNodeKind) =>
      dispatch({ type: 'nodeKindChanged', treeId, nodeId, kind }),
    toggleCollapsed: (nodeId: string) =>
      dispatch({ type: 'nodeCollapseToggled', treeId, nodeId }),
    deleteNode: (nodeId: string) => {
      dispatch({ type: 'nodeDeleted', treeId, nodeId })
      setEditingNodeId(null)
    },
    setFirstQuestion: (question: string) =>
      dispatch({
        type: 'firstQuestionSet',
        treeId,
        question,
        newNodeId: createId(),
      }),
  }
}
