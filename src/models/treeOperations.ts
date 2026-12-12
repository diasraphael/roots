import {
  TREE_NAME_MAX_LENGTH,
  type ChildNodeKind,
  type Tree,
  type TreeNode,
} from '@/models/tree'

/*
 * Every function here is "pure": it never changes the tree you give it.
 * It returns a new tree instead, which is what makes undo and redo simple.
 *
 * If a function is asked to change a node that no longer exists (for example
 * a double click on "delete"), it returns the same tree unchanged instead of
 * failing.
 */

// ---------- Creating a tree ----------

export type NewTreeDetails = {
  id: string
  name: string
  centerLabel: string
  firstQuestion: string
  glowColorId: string
}

/**
 * Makes a new tree. It has the center node and, if there is a first
 * question, a question node under the center.
 */
export function createTree(details: NewTreeDetails): Tree {
  const centerNode: TreeNode = {
    id: `${details.id}-center`,
    parentId: null,
    kind: 'center',
    title: details.centerLabel,
    isCollapsed: false,
    childIds: [],
  }

  const tree: Tree = {
    id: details.id,
    name: details.name,
    glowColorId: details.glowColorId,
    firstQuestionNodeId: null,
    centerNodeId: centerNode.id,
    nodesById: { [centerNode.id]: centerNode },
  }

  return setFirstQuestion(tree, details.firstQuestion, `${details.id}-question`)
}

// ---------- Looking things up ----------

/** Finds a node by id, or returns undefined if there is no such node. */
export function findNode(tree: Tree, nodeId: string): TreeNode | undefined {
  // `hasOwn` stops ids like "constructor" from matching built-in properties.
  return Object.hasOwn(tree.nodesById, nodeId)
    ? tree.nodesById[nodeId]
    : undefined
}

/** Finds a node by id. Throws if the id is not in the tree. */
export function getNode(tree: Tree, nodeId: string): TreeNode {
  const node = findNode(tree, nodeId)
  if (!node) {
    throw new Error(`Node "${nodeId}" is not in tree "${tree.id}".`)
  }
  return node
}

/** How many thoughts a tree has: every node but the center. */
export function countThoughts(tree: Tree): number {
  return Object.keys(tree.nodesById).length - 1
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
  kind: ChildNodeKind
  title: string
}

/**
 * Adds a new node as the last child of `parentId`. Works at any depth.
 * Throws if the new node's id is already used, because ids must be unique.
 */
export function addChildNode(
  tree: Tree,
  parentId: string,
  newNode: NewNodeDetails,
): Tree {
  const parent = findNode(tree, parentId)
  if (!parent) return tree

  if (findNode(tree, newNode.id)) {
    throw new Error(`A node with id "${newNode.id}" already exists.`)
  }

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

/** The text of the first question, or an empty text if there is none yet. */
export function getFirstQuestionText(tree: Tree): string {
  const questionNode = findNode(tree, tree.firstQuestionNodeId ?? '')
  return questionNode ? questionNode.title : ''
}

/**
 * Sets the first question. The first time, this adds a question node under
 * the center, using `newNodeId`, and moves any branches the center already
 * has under that question. After that it changes the question's text.
 * An empty text changes nothing, because a question needs words.
 */
export function setFirstQuestion(
  tree: Tree,
  question: string,
  newNodeId: string,
): Tree {
  if (question === '' || question === getFirstQuestionText(tree)) return tree

  if (tree.firstQuestionNodeId !== null) {
    return renameNode(tree, tree.firstQuestionNodeId, question)
  }

  if (findNode(tree, newNodeId)) {
    throw new Error(`A node with id "${newNodeId}" already exists.`)
  }

  const centerNode = getNode(tree, tree.centerNodeId)
  const questionNode: TreeNode = {
    id: newNodeId,
    parentId: centerNode.id,
    kind: 'question',
    title: question,
    isCollapsed: false,
    childIds: centerNode.childIds,
  }

  const nodesById = { ...tree.nodesById }
  // The center's branches now grow out of the question instead.
  for (const branchId of centerNode.childIds) {
    nodesById[branchId] = { ...getNode(tree, branchId), parentId: newNodeId }
  }
  nodesById[newNodeId] = questionNode
  nodesById[centerNode.id] = { ...centerNode, childIds: [newNodeId] }

  return { ...tree, firstQuestionNodeId: newNodeId, nodesById }
}

/** Gives the tree a new name. A name that is too long is cut short. */
export function renameTree(tree: Tree, name: string): Tree {
  const newName = name.slice(0, TREE_NAME_MAX_LENGTH)
  return newName === tree.name ? tree : { ...tree, name: newName }
}

export function renameNode(tree: Tree, nodeId: string, title: string): Tree {
  return updateNode(tree, nodeId, { title })
}

/**
 * Changes what kind of node this is. The kind of the center and of the
 * first question never changes.
 */
export function changeNodeKind(
  tree: Tree,
  nodeId: string,
  kind: ChildNodeKind,
): Tree {
  const node = findNode(tree, nodeId)
  if (!node || node.kind === 'center') return tree
  if (nodeId === tree.firstQuestionNodeId) return tree

  return updateNode(tree, nodeId, { kind })
}

/** Shows the node's children if they are hidden, and hides them if shown. */
export function toggleNodeCollapsed(tree: Tree, nodeId: string): Tree {
  const node = findNode(tree, nodeId)
  if (!node) return tree

  return updateNode(tree, nodeId, { isCollapsed: !node.isCollapsed })
}

/**
 * Removes a node and everything below it.
 * The center and the first question cannot be deleted, so asking to do so
 * changes nothing.
 */
export function deleteNode(tree: Tree, nodeId: string): Tree {
  const node = findNode(tree, nodeId)
  if (!node || node.parentId === null) return tree
  if (nodeId === tree.firstQuestionNodeId) return tree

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

/**
 * Copies which nodes are collapsed from one tree onto another. Used after
 * undo and redo, because collapsing is about what you see on screen and is
 * not something undo should bring back.
 */
export function copyCollapsedStates(fromTree: Tree, ontoTree: Tree): Tree {
  const nodesById = { ...ontoTree.nodesById }

  for (const node of Object.values(ontoTree.nodesById)) {
    const nodeInFromTree = findNode(fromTree, node.id)
    if (nodeInFromTree && nodeInFromTree.isCollapsed !== node.isCollapsed) {
      nodesById[node.id] = { ...node, isCollapsed: nodeInFromTree.isCollapsed }
    }
  }

  return { ...ontoTree, nodesById }
}

/** Returns a copy of the tree where one node has the given changes. */
function updateNode(
  tree: Tree,
  nodeId: string,
  changes: Partial<TreeNode>,
): Tree {
  const node = findNode(tree, nodeId)
  if (!node) return tree

  return {
    ...tree,
    nodesById: { ...tree.nodesById, [nodeId]: { ...node, ...changes } },
  }
}
