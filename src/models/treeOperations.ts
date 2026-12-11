import type { NodeKind, Tree, TreeNode } from '@/models/tree'

/*
 * Every function here is "pure": it never changes the tree you give it.
 * It returns a new tree instead, which is what makes undo and redo simple.
 */

// ---------- Creating a tree ----------

export type NewTreeDetails = {
  id: string
  name: string
  centerLabel: string
  firstQuestion: string
  glowColorId: string
}

/** Makes a tree that has only the center node in it. */
export function createTree(details: NewTreeDetails): Tree {
  const centerNode: TreeNode = {
    id: `${details.id}-center`,
    parentId: null,
    kind: 'center',
    title: details.centerLabel,
    isCollapsed: false,
    childIds: [],
  }

  return {
    id: details.id,
    name: details.name,
    glowColorId: details.glowColorId,
    firstQuestion: details.firstQuestion,
    centerNodeId: centerNode.id,
    nodesById: { [centerNode.id]: centerNode },
  }
}

// ---------- Looking things up ----------

/** Finds a node by id. Throws if the id is not in the tree. */
export function getNode(tree: Tree, nodeId: string): TreeNode {
  const node = tree.nodesById[nodeId]
  if (!node) {
    throw new Error(`Node "${nodeId}" is not in tree "${tree.id}".`)
  }
  return node
}

/** The direct children of a node, in display order. */
export function getChildren(tree: Tree, nodeId: string): TreeNode[] {
  return getNode(tree, nodeId).childIds.map((childId) => getNode(tree, childId))
}

/** The ids of every node below this one: children, grandchildren, and so on. */
export function getDescendantIds(tree: Tree, nodeId: string): string[] {
  const descendantIds = [...getNode(tree, nodeId).childIds]

  // Walk the list while adding to it. Each node's children join the end,
  // so we never stop until every level below has been visited.
  for (let index = 0; index < descendantIds.length; index++) {
    const descendantId = descendantIds[index]
    descendantIds.push(...getNode(tree, descendantId).childIds)
  }

  return descendantIds
}

// ---------- Changing a tree ----------

export type NewNodeDetails = {
  id: string
  kind: NodeKind
  title: string
}

/** Adds a new node as the last child of `parentId`. Works at any depth. */
export function addChildNode(
  tree: Tree,
  parentId: string,
  newNode: NewNodeDetails,
): Tree {
  const parent = getNode(tree, parentId)

  const node: TreeNode = {
    id: newNode.id,
    parentId,
    kind: newNode.kind,
    title: newNode.title,
    isCollapsed: false,
    childIds: [],
  }

  return {
    ...tree,
    nodesById: {
      ...tree.nodesById,
      [node.id]: node,
      [parentId]: { ...parent, childIds: [...parent.childIds, node.id] },
    },
  }
}

export function renameNode(tree: Tree, nodeId: string, title: string): Tree {
  return updateNode(tree, nodeId, { title })
}

export function changeNodeKind(
  tree: Tree,
  nodeId: string,
  kind: NodeKind,
): Tree {
  return updateNode(tree, nodeId, { kind })
}

/** Shows the node's children if they are hidden, and hides them if shown. */
export function toggleNodeCollapsed(tree: Tree, nodeId: string): Tree {
  const node = getNode(tree, nodeId)
  return updateNode(tree, nodeId, { isCollapsed: !node.isCollapsed })
}

/**
 * Removes a node and everything below it.
 * The center node cannot be deleted, so asking to do so changes nothing.
 */
export function deleteNode(tree: Tree, nodeId: string): Tree {
  const node = getNode(tree, nodeId)
  if (node.parentId === null) return tree

  const parent = getNode(tree, node.parentId)
  const idsToRemove = [nodeId, ...getDescendantIds(tree, nodeId)]

  const remainingNodes = { ...tree.nodesById }
  for (const idToRemove of idsToRemove) {
    delete remainingNodes[idToRemove]
  }
  remainingNodes[parent.id] = {
    ...parent,
    childIds: parent.childIds.filter((childId) => childId !== nodeId),
  }

  return { ...tree, nodesById: remainingNodes }
}

/** Returns a copy of the tree where one node has the given changes. */
function updateNode(
  tree: Tree,
  nodeId: string,
  changes: Partial<TreeNode>,
): Tree {
  const node = getNode(tree, nodeId)
  return {
    ...tree,
    nodesById: { ...tree.nodesById, [nodeId]: { ...node, ...changes } },
  }
}
