import type { SavedTree } from './savedTree'
import type { TreeStorage } from './TreeStorage'

/**
 * Keeps trees only while the page is open. Tests use it so they never touch
 * the real browser storage, and can share one between two renders to act
 * like a reload.
 */
export function createMemoryTreeStorage(): TreeStorage {
  const recordsById = new Map<string, SavedTree>()

  return {
    async list() {
      return { records: [...recordsById.values()], unreadableCount: 0 }
    },
    async save(savedTree) {
      recordsById.set(savedTree.id, savedTree)
    },
    async remove(treeId) {
      recordsById.delete(treeId)
    },
  }
}
