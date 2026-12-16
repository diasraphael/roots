import {
  DESCRIPTION_MAX_LENGTH,
  MAX_TAGS_PER_NODE,
  NODE_KINDS,
  TREE_NAME_MAX_LENGTH,
  type NodeKind,
  type NodeTag,
  type NodeTamil,
  type TagVersion,
  type Tree,
  type TreeNode,
} from '@/models/tree'
import {
  cleanTag,
  cleanTagNote,
  cleanTagVersion,
  findNode,
  getDescendantIds,
  getNode,
  isSameTag,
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
 * Version 3 has only branches growing from the center. Versions 1 and 2 had a
 * "first question" between the center and its branches, as plain text next to
 * the tree in version 1, and as a node of the tree in version 2. They are
 * still read, and the question becomes a branch with the old branches in it.
 */
const FILE_FORMAT_VERSION = 3
const TEXT_QUESTION_FORMAT_VERSION = 1
const NODE_QUESTION_FORMAT_VERSION = 2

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
  const formatVersion = file.formatVersion
  if (
    formatVersion !== FILE_FORMAT_VERSION &&
    formatVersion !== TEXT_QUESTION_FORMAT_VERSION &&
    formatVersion !== NODE_QUESTION_FORMAT_VERSION
  ) {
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
    centerNodeId: readText(treeData.centerNodeId, 'the center node id'),
    nodesById: readNodes(treeData.nodesById),
  }

  if (formatVersion === TEXT_QUESTION_FORMAT_VERSION) {
    checkNodesFormOneTree(tree)
    const question = readText(treeData.firstQuestion, 'the first question')
    return makeBranchOfQuestion(
      tree,
      question,
      makeUnusedNodeId(tree, 'question'),
    )
  }

  if (formatVersion === NODE_QUESTION_FORMAT_VERSION) {
    const questionNodeId =
      treeData.firstQuestionNodeId === null
        ? null
        : readText(treeData.firstQuestionNodeId, 'the first question id')
    checkNodesFormOneTree(tree)
    return questionNodeId === null
      ? tree
      : turnQuestionNodeIntoBranch(tree, questionNodeId)
  }

  checkNodesFormOneTree(tree)
  return tree
}

/**
 * Version 1 kept the question as text. It becomes a branch of the center,
 * with the branches the center had under it. An empty question is dropped.
 */
function makeBranchOfQuestion(
  tree: Tree,
  question: string,
  newNodeId: string,
): Tree {
  if (question === '') return tree

  const center = getNode(tree, tree.centerNodeId)
  const nodesById = { ...tree.nodesById }
  for (const childId of center.childIds) {
    nodesById[childId] = { ...getNode(tree, childId), parentId: newNodeId }
  }
  nodesById[newNodeId] = {
    id: newNodeId,
    parentId: center.id,
    kind: 'branch',
    title: question,
    description: '',
    isCollapsed: false,
    childIds: center.childIds,
    tags: [],
  }
  nodesById[center.id] = { ...center, childIds: [newNodeId] }
  return { ...tree, nodesById }
}

/**
 * Version 2 had the question as a node under the center. Now only branches
 * grow from the center, so the question becomes a branch, and what was under
 * it stays under it.
 */
function turnQuestionNodeIntoBranch(tree: Tree, questionNodeId: string): Tree {
  const questionNode = findNode(tree, questionNodeId)
  if (
    !questionNode ||
    questionNode.kind !== 'question' ||
    questionNode.parentId !== tree.centerNodeId
  ) {
    throw new InvalidTreeFileError(
      'The first question is not set up as a question under the center.',
    )
  }

  return {
    ...tree,
    nodesById: {
      ...tree.nodesById,
      [questionNodeId]: { ...questionNode, kind: 'branch' },
    },
  }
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
    description: readDescription(rawNode.description, nodeId),
    isCollapsed,
    childIds,
    tags: readTags(rawNode.tags, nodeId),
    ...readNodeTamil(rawNode.tamil, nodeId),
  }
}

/** The Tamil version of a thought. Files from before Tamil have none. */
function readNodeTamil(
  rawTamil: unknown,
  nodeId: string,
): { tamil: NodeTamil } | undefined {
  if (rawTamil === undefined) return undefined

  if (
    isPlainObject(rawTamil) &&
    (rawTamil.title === undefined || isString(rawTamil.title)) &&
    (rawTamil.description === undefined || isString(rawTamil.description))
  ) {
    const title = (rawTamil.title ?? '').trim()
    const description = (rawTamil.description ?? '')
      .slice(0, DESCRIPTION_MAX_LENGTH)
      .trim()
    return title === '' && description === ''
      ? undefined
      : { tamil: { title, description } }
  }

  throw new InvalidTreeFileError(
    `Node "${nodeId}" has an invalid Tamil version.`,
  )
}

/** Files made before descriptions existed have none. */
function readDescription(rawDescription: unknown, nodeId: string): string {
  if (rawDescription === undefined) return ''
  if (!isString(rawDescription)) {
    throw new InvalidTreeFileError(
      `Node "${nodeId}" has a description that is not text.`,
    )
  }
  return rawDescription.slice(0, DESCRIPTION_MAX_LENGTH)
}

/**
 * Files made before tags existed have none, which is fine. A tag is its text,
 * or an object with the text and a note. Tags are cleaned the way new ones
 * are, and a repeated or surplus tag is left out.
 */
function readTags(rawTags: unknown, nodeId: string): NodeTag[] {
  if (rawTags === undefined) return []
  if (!Array.isArray(rawTags)) {
    throw new InvalidTreeFileError(
      `Node "${nodeId}" has an invalid list of tags.`,
    )
  }

  const tags: NodeTag[] = []
  for (const rawTag of rawTags) {
    const tag = readTag(rawTag, nodeId)
    const isRepeat = tags.some((existing) =>
      isSameTag(existing.label, tag.label),
    )
    if (tag.label !== '' && !isRepeat) tags.push(tag)
  }
  return tags.slice(0, MAX_TAGS_PER_NODE)
}

function readTag(rawTag: unknown, nodeId: string): NodeTag {
  if (isString(rawTag)) return { label: cleanTag(rawTag), note: '' }

  if (
    isPlainObject(rawTag) &&
    isString(rawTag.label) &&
    (rawTag.note === undefined || isString(rawTag.note))
  ) {
    const tag: NodeTag = {
      label: cleanTag(rawTag.label),
      note: cleanTagNote(rawTag.note ?? ''),
    }
    const tamil = readTamil(rawTag.tamil, nodeId)
    return tamil ? { ...tag, tamil } : tag
  }

  throw new InvalidTreeFileError(
    `Node "${nodeId}" has an invalid list of tags.`,
  )
}

/** The Tamil version of a tag. Tags from before Tamil have none. */
function readTamil(rawTamil: unknown, nodeId: string): TagVersion | undefined {
  if (rawTamil === undefined) return undefined

  if (
    isPlainObject(rawTamil) &&
    (rawTamil.label === undefined || isString(rawTamil.label)) &&
    (rawTamil.note === undefined || isString(rawTamil.note))
  ) {
    return cleanTagVersion({
      label: rawTamil.label ?? '',
      note: rawTamil.note ?? '',
    })
  }

  throw new InvalidTreeFileError(
    `Node "${nodeId}" has an invalid list of tags.`,
  )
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
