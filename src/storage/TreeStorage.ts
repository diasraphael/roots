import type { SavedTree } from './savedTree'

/** What reading storage gives back. */
export type StoredTrees = {
  records: SavedTree[]
  /** How many things were in storage but could not be read, and were skipped. */
  unreadableCount: number
}

/**
 * Somewhere trees are kept between visits. The app only talks to this, so
 * the place can change, for example from this browser to an account online,
 * without anything else changing. Every method is async for that reason.
 */
export type TreeStorage = {
  list(): Promise<StoredTrees>
  /** Saves a tree, replacing the one with the same id. Rejects if it fails. */
  save(savedTree: SavedTree): Promise<void>
  remove(treeId: string): Promise<void>
}
