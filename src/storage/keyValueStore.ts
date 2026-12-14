/**
 * Small text storage on this device, which the saved copy of an account's
 * trees is kept in. A thing of its own so tests can use one in memory.
 */
export type KeyValueStore = {
  get(key: string): string | null
  /** Throws when the device has no room left, or does not allow it. */
  set(key: string, value: string): void
  remove(key: string): void
  keys(): string[]
}

export const browserKeyValueStore: KeyValueStore = {
  get: (key) => window.localStorage.getItem(key),
  set: (key, value) => window.localStorage.setItem(key, value),
  remove: (key) => window.localStorage.removeItem(key),
  keys() {
    const storage = window.localStorage
    // Read the keys first, since removing while reading would skip entries.
    return Array.from({ length: storage.length }, (_, index) =>
      storage.key(index),
    ).filter((key): key is string => key !== null)
  },
}

export function createMemoryKeyValueStore(): KeyValueStore {
  const entries = new Map<string, string>()
  return {
    get: (key) => entries.get(key) ?? null,
    set: (key, value) => void entries.set(key, value),
    remove: (key) => void entries.delete(key),
    keys: () => [...entries.keys()],
  }
}
