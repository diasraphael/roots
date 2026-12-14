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
  /**
   * Calls the listener when the trees were changed by someone else, such as
   * this app open in another tab. Changes made through this storage do not
   * call it. Returns a function that stops listening.
   */
  subscribe?(listener: () => void): () => void
  /**
   * For storage that keeps changes on this device until they reach somewhere
   * else. Calls the listener with how many are still waiting, now and
   * whenever that changes. Returns a function that stops listening.
   */
  watchWaiting?(listener: (waitingCount: number) => void): () => void
}
