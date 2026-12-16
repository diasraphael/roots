import { useState } from 'react'
import type { ChildNodeKind, NodeTamil, TagVersion, Tree } from '@/models/tree'
import { findNode } from '@/models/treeOperations'
import { getChildKindDetails, getKindOfNewThought } from '@/data/nodeKinds'
import { useTrees } from '@/store/TreesContext'
import { createId } from '@/utils/createId'

/** The ways to change one tree from the canvas, and which thought is open. */
export function useTreeEditing(tree: Tree) {
  const { dispatch } = useTrees()
  const treeId = tree.id
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)

  /**
   * Adds a thought under `parentId` and opens it so its text can be typed.
   * Gives back the id of the new thought, or nothing when there is no such parent.
   */
  function addThought(parentId: string): string | undefined {
    const parent = findNode(tree, parentId)
    if (!parent) return

    // What grows out of the center is a branch.
    const isTopLevel = parentId === tree.centerNodeId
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
    return newThought.id
  }

  return {
    editingNodeId,
    startEditing: setEditingNodeId,
    stopEditing: () => setEditingNodeId(null),
    addThought,
    renameTree: (name: string) =>
      dispatch({ type: 'treeRenamed', treeId, name }),
    renameNode: (nodeId: string, title: string) =>
      dispatch({ type: 'nodeRenamed', treeId, nodeId, title }),
    changeKind: (nodeId: string, kind: ChildNodeKind) =>
      dispatch({ type: 'nodeKindChanged', treeId, nodeId, kind }),
    changeDescription: (nodeId: string, description: string) =>
      dispatch({ type: 'nodeDescriptionChanged', treeId, nodeId, description }),
    changeTamil: (nodeId: string, tamil: NodeTamil) =>
      dispatch({ type: 'nodeTamilChanged', treeId, nodeId, tamil }),
    addTag: (nodeId: string, tag: string, note = '', tamil?: TagVersion) =>
      dispatch({ type: 'nodeTagAdded', treeId, nodeId, tag, note, tamil }),
    changeTagTamil: (nodeId: string, tag: string, tamil: TagVersion) =>
      dispatch({ type: 'nodeTagTamilChanged', treeId, nodeId, tag, tamil }),
    removeTag: (nodeId: string, tag: string) =>
      dispatch({ type: 'nodeTagRemoved', treeId, nodeId, tag }),
    changeTagNote: (nodeId: string, tag: string, note: string) =>
      dispatch({ type: 'nodeTagNoteChanged', treeId, nodeId, tag, note }),
    toggleCollapsed: (nodeId: string) =>
      dispatch({ type: 'nodeCollapseToggled', treeId, nodeId }),
    deleteNode: (nodeId: string) => {
      dispatch({ type: 'nodeDeleted', treeId, nodeId })
      setEditingNodeId(null)
    },
  }
}
