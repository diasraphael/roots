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
  /** When true, the canvas hides this node's children. */
  isCollapsed: boolean
  /** Ids of this node's children, in display order. Any number is allowed. */
  childIds: string[]
}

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
  /**
   * The id of the first question, like "Who am I?". It is a child of the
   * center, and the branches grow out of it. It is null until a question
   * is asked.
   */
  firstQuestionNodeId: string | null
  centerNodeId: string
  nodesById: Record<string, TreeNode>
}
