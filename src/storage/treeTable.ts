import type { SavedTree } from './savedTree'

/**
 * The online table of trees, for one account at a time. This is the thin
 * edge that talks to the database. `cloudTreeStorage` builds on it.
 */
export type TreeTable = {
  /** Every tree the account owns. Rows come back as they are, unchecked. */
  list(ownerId: string): Promise<unknown[]>
  /** Adds the tree, or replaces the one with the same id. */
  upsert(ownerId: string, savedTree: SavedTree): Promise<void>
  remove(ownerId: string, treeId: string): Promise<void>
}
