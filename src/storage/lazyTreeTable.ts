import type { TreeTable } from './treeTable'

/**
 * A table of trees that fetches the real one when it is first used, so the
 * code for it is not part of the first page load.
 */
export function createLazyTreeTable(load: () => Promise<TreeTable>): TreeTable {
  return {
    async list(ownerId) {
      return (await load()).list(ownerId)
    },
    async upsert(ownerId, savedTree) {
      return (await load()).upsert(ownerId, savedTree)
    },
    async remove(ownerId, treeId) {
      return (await load()).remove(ownerId, treeId)
    },
  }
}
