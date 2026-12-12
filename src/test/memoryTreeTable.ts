import type { SavedTree } from '@/storage/savedTree'
import type { TreeTable } from '@/storage/treeTable'

export type MemoryTreeTable = TreeTable & {
  /** The trees an account has, for checking what was saved. */
  treesOf(ownerId: string): SavedTree[]
}

/** A pretend online table that keeps rows in memory, for each account. */
export function createMemoryTreeTable(): MemoryTreeTable {
  const rowsByOwner = new Map<string, Map<string, SavedTree>>()
  const rowsOf = (ownerId: string) => {
    if (!rowsByOwner.has(ownerId)) rowsByOwner.set(ownerId, new Map())
    return rowsByOwner.get(ownerId)!
  }

  return {
    async list(ownerId) {
      return [...rowsOf(ownerId).values()]
    },
    async upsert(ownerId, savedTree) {
      rowsOf(ownerId).set(savedTree.id, savedTree)
    },
    async remove(ownerId, treeId) {
      rowsOf(ownerId).delete(treeId)
    },
    treesOf(ownerId) {
      return [...rowsOf(ownerId).values()]
    },
  }
}
