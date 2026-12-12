import {
  NODE_KINDS,
  TREE_NAME_MAX_LENGTH,
  type NodeKind,
  type Tree,
  type TreeNode,
} from '@/models/tree'
import {
  findNode,
  getDescendantIds,
  setFirstQuestion,
} from '@/models/treeOperations'

/*
 * Saving a tree to a file, and loading one back.
 *
 * A file is untrusted: it may be old, edited by hand, or not ours at all.
 * So loading checks everything before it builds a tree, and says in plain
 * words what is wrong when a check fails.
 */

const FILE_APP_NAME = 'roots'
/**
 * Version 2 keeps the first question as a node of the tree. Version 1 kept it
 * as plain text next to the tree, and is still read, then converted.
 */
const FILE_FORMAT_VERSION = 2
const OLD_FILE_FORMAT_VERSION = 1

// ---------- Saving ----------

/**
 * Turns a tree into the text of a JSON file. The text is spread over lines
 * so a person can read it. Saving inside the browser asks for no indent,
 * to take less room.
 */
export function exportTreeToJson(tree: Tree, indent = 2): string {
  const file = {
    app: FILE_APP_NAME,
    formatVersion: FILE_FORMAT_VERSION,
    // The id is left out on purpose. Loading gives the tree a fresh id,
    // so the same file can be loaded many times without clashing.
    tree: {
      name: tree.name,
      glowColorId: tree.glowColorId,
      firstQuestionNodeId: tree.firstQuestionNodeId,
      centerNodeId: tree.centerNodeId,
      nodesById: tree.nodesById,
    },
  }

  return JSON.stringify(file, null, indent)
}

// ---------- Loading ----------

export type LoadTreeResult =
  { ok: true; tree: Tree } | { ok: false; errorMessage: string }

/**
 * Turns the text of a tree file back into a tree with the given id.
 * Never throws for a bad file. It returns an error message instead.
 */
export function loadTreeFromJson(
  fileText: string,
  newTreeId: string,
): LoadTreeResult {
  try {
    return { ok: true, tree: readTreeFile(fileText, newTreeId) }
  } catch (error) {
    if (error instanceof InvalidTreeFileError) {
      return { ok: false, errorMessage: error.message }
    }
    throw error
  }
}

/** Thrown inside this file when something in the file is wrong. */
class InvalidTreeFileError extends Error {}

function readTreeFile(fileText: string, newTreeId: string): Tree {
  let file: unknown
  try {
    file = JSON.parse(fileText)
  } catch {
    throw new InvalidTreeFileError('This file is not valid JSON.')
  }

  if (!isPlainObject(file) || file.app !== FILE_APP_NAME) {
    throw new InvalidTreeFileError('This is not a Roots tree file.')
  }
  const isOldFormat = file.formatVersion === OLD_FILE_FORMAT_VERSION
  if (file.formatVersion !== FILE_FORMAT_VERSION && !isOldFormat) {
    throw new InvalidTreeFileError(
      `This file uses format version ${String(file.formatVersion)}, which this app cannot read.`,
    )
  }
  if (!isPlainObject(file.tree)) {
    throw new InvalidTreeFileError('The file has no tree in it.')
  }

  const treeData = file.tree
  const tree: Tree = {
    id: newTreeId,
    // A name from a file can be any length, but a tree can only be saved
    // online with a name that is short enough.
    name: readText(treeData.name, 'the tree name').slice(
      0,
      TREE_NAME_MAX_LENGTH,
    ),
    glowColorId: readText(treeData.glowColorId, 'the glow color'),
    firstQuestionNodeId: isOldFormat
      ? null
      : readFirstQuestionNodeId(treeData.firstQuestionNodeId),
    centerNodeId: readText(treeData.centerNodeId, 'the center node id'),
    nodesById: readNodes(treeData.nodesById),
  }

  checkNodesFormOneTree(tree)

  if (!isOldFormat) return tree

  // An old file has the question as text, so turn it into a node.
  const oldQuestion = readText(treeData.firstQuestion, 'the first question')
  return setFirstQuestion(tree, oldQuestion, makeUnusedNodeId(tree, 'question'))
}

function readFirstQuestionNodeId(value: unknown): string | null {
  if (value === null) return null
  return readText(value, 'the first question id')
}

/** An id that no node in the tree uses yet. */
function makeUnusedNodeId(tree: Tree, wantedId: string): string {
  let id = wantedId
  while (findNode(tree, id)) id = `${id}-new`
  return id
}

/** Reads every node, keeping only the fields we know about. */
function readNodes(rawNodes: unknown): Record<string, TreeNode> {
  if (!isPlainObject(rawNodes)) {
    throw new InvalidTreeFileError('The tree has no nodes.')
  }

  // `fromEntries` makes plain own properties, even for odd ids like "__proto__".
  return Object.fromEntries(
    Object.entries(rawNodes).map(([nodeId, rawNode]) => [
      nodeId,
      readNode(nodeId, rawNode),
    ]),
  )
}

function readNode(nodeId: string, rawNode: unknown): TreeNode {
  if (!isPlainObject(rawNode)) {
    throw new InvalidTreeFileError(`Node "${nodeId}" is not an object.`)
  }
  if (rawNode.id !== nodeId) {
    throw new InvalidTreeFileError(
      `Node "${nodeId}" has a different id inside it.`,
    )
  }

  const { parentId, kind, isCollapsed, childIds } = rawNode
  if (parentId !== null && typeof parentId !== 'string') {
    throw new InvalidTreeFileError(`Node "${nodeId}" has an invalid parent.`)
  }
  if (!isNodeKind(kind)) {
    throw new InvalidTreeFileError(`Node "${nodeId}" has an unknown kind.`)
  }
  if (typeof isCollapsed !== 'boolean') {
    throw new InvalidTreeFileError(
      `Node "${nodeId}" has an invalid collapsed value.`,
    )
  }
  if (!Array.isArray(childIds) || !childIds.every(isString)) {
    throw new InvalidTreeFileError(
      `Node "${nodeId}" has an invalid list of children.`,
    )
  }

  return {
    id: nodeId,
    parentId,
    kind,
    title: readText(rawNode.title, `the title of node "${nodeId}"`),
    isCollapsed,
    childIds,
  }
}

/**
 * Checks that the nodes really make one tree: one center, every child
 * pointing back at its parent, and nothing left over or going in circles.
 */
function checkNodesFormOneTree(tree: Tree): void {
  const nodes = Object.values(tree.nodesById)

  const centerNode = findNode(tree, tree.centerNodeId)
  if (!centerNode) {
    throw new InvalidTreeFileError('The center node is missing.')
  }
  if (centerNode.kind !== 'center' || centerNode.parentId !== null) {
    throw new InvalidTreeFileError(
      'The center node is not set up as the center.',
    )
  }

  const otherCenters = nodes.filter(
    (node) => node.kind === 'center' && node.id !== centerNode.id,
  )
  if (otherCenters.length > 0) {
    throw new InvalidTreeFileError('The tree has more than one center node.')
  }

  checkFirstQuestion(tree, centerNode.id)

  const idsSeenAsChildren = new Set<string>()
  for (const node of nodes) {
    for (const childId of node.childIds) {
      const child = findNode(tree, childId)
      if (!child) {
        throw new InvalidTreeFileError(
          `Node "${node.id}" lists a child "${childId}" that does not exist.`,
        )
      }
      if (child.parentId !== node.id) {
        throw new InvalidTreeFileError(
          `Node "${childId}" is listed under "${node.id}" but names a different parent.`,
        )
      }
      if (idsSeenAsChildren.has(childId)) {
        throw new InvalidTreeFileError(
          `Node "${childId}" is listed as a child twice.`,
        )
      }
      idsSeenAsChildren.add(childId)
    }
  }

  // Every node except the center must be a child of something.
  const nodesReachableFromCenter =
    1 + getDescendantIds(tree, centerNode.id).length
  if (nodesReachableFromCenter !== nodes.length) {
    throw new InvalidTreeFileError(
      'Some nodes are not connected to the center.',
    )
  }
}

/** Checks that the first question, if there is one, hangs off the center. */
function checkFirstQuestion(tree: Tree, centerNodeId: string): void {
  if (tree.firstQuestionNodeId === null) return

  const questionNode = findNode(tree, tree.firstQuestionNodeId)
  if (!questionNode) {
    throw new InvalidTreeFileError('The first question is missing.')
  }
  if (
    questionNode.kind !== 'question' ||
    questionNode.parentId !== centerNodeId
  ) {
    throw new InvalidTreeFileError(
      'The first question is not set up as a question under the center.',
    )
  }
}

// ---------- Small checks ----------

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isString(value: unknown): value is string {
  return typeof value === 'string'
}

function isNodeKind(value: unknown): value is NodeKind {
  return NODE_KINDS.some((kind) => kind === value)
}

function readText(value: unknown, whatItIs: string): string {
  if (typeof value !== 'string') {
    throw new InvalidTreeFileError(
      `${capitalize(whatItIs)} is missing or not text.`,
    )
  }
  return value
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
