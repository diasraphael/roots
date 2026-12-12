import type { SavedTree } from './savedTree'
import type { TreeStorage } from './TreeStorage'

export type MemoryTreeStorage = TreeStorage & {
  /** Acts like another tab changing the trees: tells everyone listening. */
  announceChangeFromElsewhere(): void
}

/**
 * Keeps trees only while the page is open. Tests use it so they never touch
 * the real browser storage, and can share one between two renders to act
 * like a reload.
 */
export function createMemoryTreeStorage(): MemoryTreeStorage {
  const recordsById = new Map<string, SavedTree>()
  const listeners = new Set<() => void>()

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
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    announceChangeFromElsewhere() {
      listeners.forEach((listener) => listener())
    },
  }
}
