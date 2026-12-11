import { isSavedTree, type SavedTree } from './savedTree'
import type { StoredTrees, TreeStorage } from './TreeStorage'

/** Every tree has its own entry, so saving one never rewrites the others. */
const KEY_PREFIX = 'roots.tree.'

/**
 * Keeps trees in this browser, so they are still there after a reload.
 * They are not shared with other browsers or devices.
 */
export const localTreeStorage: TreeStorage = {
  async list(): Promise<StoredTrees> {
    const storage = getBrowserStorage()
    const records: SavedTree[] = []
    let unreadableCount = 0

    // Read the keys first, since reading while removing would skip entries.
    const keys = Array.from({ length: storage.length }, (_, index) =>
      storage.key(index),
    ).filter((key): key is string => key?.startsWith(KEY_PREFIX) ?? false)

    for (const key of keys) {
      const record = readRecord(storage.getItem(key))
      if (record && KEY_PREFIX + record.id === key) records.push(record)
      else unreadableCount++
    }

    return { records, unreadableCount }
  },

  async save(savedTree: SavedTree): Promise<void> {
    // This throws when the browser has no room left, or does not allow it.
    getBrowserStorage().setItem(
      KEY_PREFIX + savedTree.id,
      JSON.stringify(savedTree),
    )
  },

  async remove(treeId: string): Promise<void> {
    getBrowserStorage().removeItem(KEY_PREFIX + treeId)
  },

  // The browser tells every other tab when `localStorage` changes, and never
  // the tab that changed it. A key of null means everything was cleared.
  subscribe(listener) {
    function listenToChange(event: StorageEvent) {
      if (event.key === null || event.key.startsWith(KEY_PREFIX)) listener()
    }

    window.addEventListener('storage', listenToChange)
    return () => window.removeEventListener('storage', listenToChange)
  },
}

/** Some browsers refuse even to look at `localStorage`, such as in private mode. */
function getBrowserStorage(): Storage {
  return window.localStorage
}

function readRecord(text: string | null): SavedTree | null {
  if (text === null) return null
  try {
    const value: unknown = JSON.parse(text)
    return isSavedTree(value) ? value : null
  } catch {
    return null
  }
}
