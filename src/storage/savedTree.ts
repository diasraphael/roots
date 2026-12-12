import type { Tree } from '@/models/tree'
import { exportTreeToJson, loadTreeFromJson } from '@/models/treeFile'
import { countThoughts } from '@/models/treeOperations'

/**
 * A tree as it is kept in storage: the tree itself as text, with the few
 * facts a list needs, so showing the list never means opening every tree.
 */
export type SavedTree = {
  id: string
  name: string
  /** Whether the tree is shared with everyone as a template. Not yet used. */
  isTemplate: boolean
  /** How many thoughts there are, not counting the center. */
  thoughtCount: number
  /** When it was saved, as text like "2026-12-11T20:00:00.000Z". */
  updatedAt: string
  /** The tree in the same format as a downloaded tree file. */
  treeJson: string
}

export function toSavedTree(tree: Tree, savedAt: Date = new Date()): SavedTree {
  return {
    id: tree.id,
    name: tree.name,
    isTemplate: false,
    thoughtCount: countThoughts(tree),
    updatedAt: savedAt.toISOString(),
    treeJson: exportTreeToJson(tree, 0),
  }
}

/** Checks that something read from storage has the shape of a saved tree. */
export function isSavedTree(value: unknown): value is SavedTree {
  if (typeof value !== 'object' || value === null) return false

  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    record.id !== '' &&
    typeof record.name === 'string' &&
    typeof record.isTemplate === 'boolean' &&
    typeof record.thoughtCount === 'number' &&
    typeof record.updatedAt === 'string' &&
    typeof record.treeJson === 'string'
  )
}

/**
 * Opens a saved tree. Returns null when the text inside is not a valid tree,
 * for example when it was damaged or written by a newer version of the app.
 */
export function restoreTree(savedTree: SavedTree): Tree | null {
  const result = loadTreeFromJson(savedTree.treeJson, savedTree.id)
  return result.ok ? result.tree : null
}
