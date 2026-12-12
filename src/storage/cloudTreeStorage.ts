import { isSavedTree, type SavedTree } from './savedTree'
import type { StoredTrees, TreeStorage } from './TreeStorage'
import type { TreeTable } from './treeTable'

/**
 * Keeps an account's trees online, so they follow the person to any browser.
 * The last save wins, and saves of the same tree never overtake each other.
 */
export function createCloudTreeStorage(
  table: TreeTable,
  ownerId: string,
): TreeStorage {
  // Slow connections finish out of order, and an old version landing after a
  // new one would undo it. So each tree has a line, and its jobs go one by one.
  const lineByTreeId = new Map<string, Promise<void>>()

  function joinLine(treeId: string, job: () => Promise<void>): Promise<void> {
    const turn = (lineByTreeId.get(treeId) ?? Promise.resolve())
      // An earlier job failing is for its own caller to hear about.
      .catch(() => undefined)
      .then(job)
    lineByTreeId.set(treeId, turn)
    const leaveLine = () => {
      if (lineByTreeId.get(treeId) === turn) lineByTreeId.delete(treeId)
    }
    turn.then(leaveLine, leaveLine)
    return turn
  }

  return {
    async list(): Promise<StoredTrees> {
      const rows = await table.list(ownerId)
      const records = rows.filter(isSavedTree)
      return { records, unreadableCount: rows.length - records.length }
    },

    save(savedTree: SavedTree) {
      return joinLine(savedTree.id, () => table.upsert(ownerId, savedTree))
    },

    remove(treeId: string) {
      return joinLine(treeId, () => table.remove(ownerId, treeId))
    },

    // Nothing pushes changes to us. Coming back to this tab is when to look,
    // for example after editing from another device.
    subscribe(listener) {
      function listenToVisibility() {
        if (document.visibilityState === 'visible') listener()
      }

      document.addEventListener('visibilitychange', listenToVisibility)
      return () =>
        document.removeEventListener('visibilitychange', listenToVisibility)
    },
  }
}
