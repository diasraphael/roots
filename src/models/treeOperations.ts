import {
  DESCRIPTION_MAX_LENGTH,
  MAX_TAGS_PER_NODE,
  TAG_MAX_LENGTH,
  TAG_NOTE_MAX_LENGTH,
  TREE_NAME_MAX_LENGTH,
  type ChildNodeKind,
  type NodeTamil,
  type TagVersion,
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
  glowColorId: string
}

/** Makes a new tree. It starts with only the center node. */
export function createTree(details: NewTreeDetails): Tree {
  const centerNode: TreeNode = {
    id: `${details.id}-center`,
    parentId: null,
    kind: 'center',
    title: details.centerLabel,
    description: '',
    isCollapsed: false,
    childIds: [],
    tags: [],
  }

  return {
    id: details.id,
    name: details.name,
    glowColorId: details.glowColorId,
    centerNodeId: centerNode.id,
    nodesById: { [centerNode.id]: centerNode },
  }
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
    description: '',
    isCollapsed: false,
    childIds: [],
    tags: [],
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

/** Gives the tree a new name. A name that is too long is cut short. */
export function renameTree(tree: Tree, name: string): Tree {
  const newName = name.slice(0, TREE_NAME_MAX_LENGTH)
  return newName === tree.name ? tree : { ...tree, name: newName }
}

export function renameNode(tree: Tree, nodeId: string, title: string): Tree {
  return updateNode(tree, nodeId, { title })
}

/** Sets the longer text of a thought. It is trimmed, and cut if too long. */
export function changeNodeDescription(
  tree: Tree,
  nodeId: string,
  text: string,
): Tree {
  const node = findNode(tree, nodeId)
  const description = text.trim().slice(0, DESCRIPTION_MAX_LENGTH).trim()
  if (!node || node.description === description) return tree

  return updateNode(tree, nodeId, { description })
}

/**
 * Sets the Tamil version of a thought: a title and a description. Both are
 * trimmed, and the description is cut if too long. A version with neither
 * takes it away. Nothing changes if the version is the same.
 */
export function changeNodeTamil(
  tree: Tree,
  nodeId: string,
  version: NodeTamil,
): Tree {
  const node = findNode(tree, nodeId)
  if (!node) return tree

  const title = version.title.trim()
  const description = version.description
    .trim()
    .slice(0, DESCRIPTION_MAX_LENGTH)
    .trim()
  const tamil =
    title === '' && description === '' ? undefined : { title, description }
  if (
    tamil?.title === node.tamil?.title &&
    tamil?.description === node.tamil?.description
  ) {
    return tree
  }

  const { tamil: _old, ...rest } = node
  return {
    ...tree,
    nodesById: {
      ...tree.nodesById,
      [nodeId]: tamil ? { ...rest, tamil } : rest,
    },
  }
}

/** Changes what kind of node this is. The kind of the center never changes. */
export function changeNodeKind(
  tree: Tree,
  nodeId: string,
  kind: ChildNodeKind,
): Tree {
  const node = findNode(tree, nodeId)
  if (!node || node.kind === 'center') return tree

  return updateNode(tree, nodeId, { kind })
}

/**
 * Cleans up the text of a tag: no spaces at the ends or doubled inside, no
 * "#" in front, and not longer than a tag can be. Returns "" when nothing is
 * left.
 */
export function cleanTag(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^#+\s*/, '')
    .slice(0, TAG_MAX_LENGTH)
    .trim()
}

/** Cleans up the note of a tag: no spaces at the ends, and not too long. */
export function cleanTagNote(text: string): string {
  return text.trim().slice(0, TAG_NOTE_MAX_LENGTH).trim()
}

/**
 * Cleans up one version of a tag. Returns undefined when it has neither a name
 * nor a note, since there is then no version.
 */
export function cleanTagVersion(version: TagVersion): TagVersion | undefined {
  const label = cleanTag(version.label)
  const note = cleanTagNote(version.note)
  return label === '' && note === '' ? undefined : { label, note }
}

/** Whether two tags are the same tag, ignoring capital letters. */
export function isSameTag(first: string, second: string): boolean {
  return first.toLowerCase() === second.toLowerCase()
}

/**
 * Adds a tag, with a note if there is one, after the tags the node already
 * has. Nothing changes when the tag is empty, the node already has it, or the
 * node has the most it can.
 */
export function addNodeTag(
  tree: Tree,
  nodeId: string,
  text: string,
  noteText = '',
  tamilVersion?: TagVersion,
): Tree {
  const node = findNode(tree, nodeId)
  const tag = cleanTag(text)
  if (!node || tag === '') return tree
  if (node.tags.length >= MAX_TAGS_PER_NODE) return tree
  if (node.tags.some((existing) => isSameTag(existing.label, tag))) return tree

  return updateNode(tree, nodeId, {
    tags: [...node.tags, makeTag(tag, noteText, tamilVersion)],
  })
}

function makeTag(label: string, note: string, tamilVersion?: TagVersion) {
  const tamil = tamilVersion && cleanTagVersion(tamilVersion)
  return tamil
    ? { label, note: cleanTagNote(note), tamil }
    : { label, note: cleanTagNote(note) }
}

/**
 * Sets the Tamil version of a tag. A version with no name and no note takes
 * it away. Nothing changes if the node does not have the tag, or the version
 * is the same.
 */
export function changeNodeTagTamil(
  tree: Tree,
  nodeId: string,
  label: string,
  version: TagVersion,
): Tree {
  const node = findNode(tree, nodeId)
  const tag = node?.tags.find((existing) => existing.label === label)
  if (!node || !tag) return tree

  const tamil = cleanTagVersion(version)
  if (tamil?.label === tag.tamil?.label && tamil?.note === tag.tamil?.note) {
    return tree
  }

  return updateNode(tree, nodeId, {
    tags: node.tags.map((existing) => {
      if (existing !== tag) return existing
      const { tamil: _old, ...rest } = existing
      return tamil ? { ...rest, tamil } : rest
    }),
  })
}

/** Takes a tag off a node. Nothing changes if the node does not have it. */
export function removeNodeTag(tree: Tree, nodeId: string, label: string): Tree {
  const node = findNode(tree, nodeId)
  if (!node || !node.tags.some((tag) => tag.label === label)) return tree

  return updateNode(tree, nodeId, {
    tags: node.tags.filter((tag) => tag.label !== label),
  })
}

/**
 * Sets the note of a tag. An empty note takes it away.
 * Nothing changes if the node does not have the tag, or the note is the same.
 */
export function changeNodeTagNote(
  tree: Tree,
  nodeId: string,
  label: string,
  text: string,
): Tree {
  const node = findNode(tree, nodeId)
  const note = cleanTagNote(text)
  const tag = node?.tags.find((existing) => existing.label === label)
  if (!node || !tag || tag.note === note) return tree

  return updateNode(tree, nodeId, {
    tags: node.tags.map((existing) =>
      existing === tag ? { ...existing, note } : existing,
    ),
  })
}

/** Shows the node's children if they are hidden, and hides them if shown. */
export function toggleNodeCollapsed(tree: Tree, nodeId: string): Tree {
  const node = findNode(tree, nodeId)
  if (!node) return tree

  return updateNode(tree, nodeId, { isCollapsed: !node.isCollapsed })
}

/**
 * Removes a node and everything below it.
 * The center cannot be deleted, so asking to do so changes nothing.
 */
export function deleteNode(tree: Tree, nodeId: string): Tree {
  const node = findNode(tree, nodeId)
  if (!node || node.parentId === null) return tree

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
