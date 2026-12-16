/**
 * The kinds of node a tree can hold.
 * - `center`: the person in the middle. Every tree has exactly one.
 * - `branch`: a topic that grows out of the center, like "Career".
 * - the rest are thoughts that hang off a branch or off another thought.
 */
export const NODE_KINDS = [
  'center',
  'branch',
  'question',
  'answer',
  'goal',
  'idea',
  'note',
  'unresolved',
] as const

export type NodeKind = (typeof NODE_KINDS)[number]

/** Every kind except `center`, which only the first node of a tree can be. */
export type ChildNodeKind = Exclude<NodeKind, 'center'>

export type TreeNode = {
  id: string
  /** The node this one grows from. It is null only for the center node. */
  parentId: string | null
  kind: NodeKind
  title: string
  /** Longer text about the thought. Empty when there is none. */
  description: string
  /** When true, the canvas hides this node's children. */
  isCollapsed: boolean
  /** Ids of this node's children, in display order. Any number is allowed. */
  childIds: string[]
  /** Short labels under the text, in the order they were added. */
  tags: NodeTag[]
  /** The title and description in Tamil. Not there when no Tamil was written. */
  tamil?: NodeTamil
}

/** What a thought says in Tamil. Either can be empty, but not both. */
export type NodeTamil = {
  title: string
  description: string
}

/** A short label on a thought, with an optional note, and an optional Tamil version. */
export type NodeTag = {
  /** The English name. It is also what tells one tag from another. */
  label: string
  /** More about the tag. Empty when there is nothing to say. */
  note: string
  /** The same tag in Tamil. Not there when no Tamil was written. */
  tamil?: TagVersion
}

/** The name and the note of a tag in one language. */
export type TagVersion = {
  label: string
  note: string
}

/** The longest a tag can be, and the most tags one thought can have. */
export const TAG_MAX_LENGTH = 30
export const MAX_TAGS_PER_NODE = 12
/** The longest the description of a thought can be. */
export const DESCRIPTION_MAX_LENGTH = 1000
/** The longest the note of a tag can be. */
export const TAG_NOTE_MAX_LENGTH = 600

/** The longest a tree name can be. The online table holds no more. */
export const TREE_NAME_MAX_LENGTH = 200

/**
 * A whole tree. Nodes are kept in one flat lookup table instead of being
 * nested, so a node can be found by its id at any depth, and the tree can
 * grow as deep and as wide as needed.
 */
export type Tree = {
  id: string
  name: string
  glowColorId: string
  centerNodeId: string
  nodesById: Record<string, TreeNode>
}
