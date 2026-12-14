import { describe, expect, it, vi } from 'vitest'
import { createTree } from '@/models/treeOperations'
import { createMemoryTreeTable } from '@/test/memoryTreeTable'
import { createCloudTreeStorage } from './cloudTreeStorage'
import { createMemoryKeyValueStore } from './keyValueStore'
import {
  createOfflineFirstStorage,
  forgetAccountOnDevice,
} from './offlineFirstStorage'
import { toSavedTree, type SavedTree } from './savedTree'
import type { TreeStorage } from './TreeStorage'

const ada = 'ada-id'

function savedTree(id: string, name: string, savedAt: string): SavedTree {
  return toSavedTree(
    createTree({ id, name, centerLabel: 'Me', glowColorId: 'gold' }),
    new Date(savedAt),
  )
}

/** The account, which can be cut off to pretend there is no connection. */
function setUp() {
  const table = createMemoryTreeTable()
  const online = createCloudTreeStorage(table, ada)
  const connection = { isUp: true }
  function guard<A extends unknown[], R>(call: (...args: A) => Promise<R>) {
    return async (...args: A): Promise<R> => {
      if (!connection.isUp) throw new Error('Failed to fetch')
      return call(...args)
    }
  }
  const cloud: TreeStorage = {
    list: guard(online.list),
    save: guard(online.save),
    remove: guard(online.remove),
  }
  const store = createMemoryKeyValueStore()
  const storage = createOfflineFirstStorage({
    cloud,
    store,
    ownerId: ada,
    newCopyId: () => 'copy-id',
    pushWaitMs: 50,
    retryDelayMs: 1_000,
  })
  return { table, connection, store, storage }
}

const namesOf = async (storage: TreeStorage) =>
  (await storage.list()).records.map((record) => record.name).sort()

describe('offline-first storage', () => {
  it('saves to the account and to this device when there is a connection', async () => {
    const { table, storage } = setUp()

    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))

    expect(table.treesOf(ada).map((tree) => tree.name)).toEqual(['Career'])
    expect(await namesOf(storage)).toEqual(['Career'])
  })

  it('keeps a save that could not reach the account, and says it is waiting', async () => {
    const { table, connection, storage } = setUp()
    const waiting = vi.fn()
    storage.watchWaiting(waiting)
    expect(waiting).toHaveBeenLastCalledWith(0)

    connection.isUp = false
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))

    expect(table.treesOf(ada)).toEqual([])
    expect(waiting).toHaveBeenLastCalledWith(1)
    // With no connection, the trees are read from this device.
    expect(await namesOf(storage)).toEqual(['Career'])
  })

  it('sends what was kept when the connection comes back', async () => {
    const { table, connection, storage } = setUp()
    const waiting = vi.fn()
    const stop = storage.watchWaiting(waiting)

    connection.isUp = false
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))
    await storage.save(savedTree('t2', 'Health', '2026-01-01T10:05:00.000Z'))
    connection.isUp = true
    window.dispatchEvent(new Event('online'))

    await vi.waitFor(() => expect(waiting).toHaveBeenLastCalledWith(0))
    expect(
      table
        .treesOf(ada)
        .map((tree) => tree.name)
        .sort(),
    ).toEqual(['Career', 'Health'])
    stop()
  })

  it('sends what was kept the next time the trees are listed', async () => {
    const { table, connection, storage } = setUp()

    connection.isUp = false
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))
    connection.isUp = true

    expect(await namesOf(storage)).toEqual(['Career'])
    expect(table.treesOf(ada).map((tree) => tree.name)).toEqual(['Career'])
  })

  it('tries again by itself while it is being watched', async () => {
    vi.useFakeTimers()
    try {
      const { table, connection, storage } = setUp()
      const stop = storage.watchWaiting(() => {})

      connection.isUp = false
      await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))
      connection.isUp = true
      await vi.advanceTimersByTimeAsync(1_500)

      expect(table.treesOf(ada).map((tree) => tree.name)).toEqual(['Career'])
      stop()
    } finally {
      vi.useRealTimers()
    }
  })

  it('opens the trees it has read before, with no connection', async () => {
    const { table, connection, storage } = setUp()
    await table.upsert(
      ada,
      savedTree('t1', 'Seen before', '2026-01-01T10:00:00.000Z'),
    )
    expect(await namesOf(storage)).toEqual(['Seen before'])

    connection.isUp = false

    expect(await namesOf(storage)).toEqual(['Seen before'])
  })

  it('does not wait for the account for ever', async () => {
    const { storage } = setUp()
    const slow: TreeStorage = {
      list: async () => ({ records: [], unreadableCount: 0 }),
      save: () => new Promise<void>(() => {}),
      remove: async () => {},
    }
    const slowStorage = createOfflineFirstStorage({
      cloud: slow,
      store: createMemoryKeyValueStore(),
      ownerId: ada,
      pushWaitMs: 20,
      requestTimeoutMs: 20,
    })

    await slowStorage.save(
      savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'),
    )

    expect((await slowStorage.list()).records.map((r) => r.name)).toEqual([
      'Career',
    ])
    expect(storage).toBeDefined()
  })

  it('removes a tree online and on this device', async () => {
    const { table, storage } = setUp()
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))

    await storage.remove('t1')

    expect(table.treesOf(ada)).toEqual([])
    expect(await namesOf(storage)).toEqual([])
  })

  it('sends a removal that was made with no connection', async () => {
    const { table, connection, storage } = setUp()
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))

    connection.isUp = false
    await storage.remove('t1')
    expect(await namesOf(storage)).toEqual([])
    connection.isUp = true

    expect(await namesOf(storage)).toEqual([])
    expect(table.treesOf(ada)).toEqual([])
  })

  it('has nothing to send for a tree made and removed with no connection', async () => {
    const { connection, storage } = setUp()
    const waiting = vi.fn()
    storage.watchWaiting(waiting)

    connection.isUp = false
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))
    await storage.remove('t1')

    expect(waiting).toHaveBeenLastCalledWith(0)
  })

  it('keeps both versions when a tree was changed on two devices', async () => {
    const { table, connection, storage } = setUp()
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))

    // Changed here with no connection...
    connection.isUp = false
    await storage.save(
      savedTree('t1', 'Career (from here)', '2026-01-02T09:00:00.000Z'),
    )
    // ...and, meanwhile, from another device.
    await table.upsert(
      ada,
      savedTree('t1', 'Career (from elsewhere)', '2026-01-02T08:00:00.000Z'),
    )
    connection.isUp = true

    const names = await namesOf(storage)

    // The account's version is kept, and this device's is saved next to it.
    expect(names).toEqual([
      'Career (from elsewhere)',
      'Career (from here) (copy from this device)',
    ])
    expect(
      table
        .treesOf(ada)
        .map((tree) => tree.id)
        .sort(),
    ).toEqual(['copy-id', 't1'])
  })

  it('keeps a tree that was removed here but changed elsewhere', async () => {
    const { table, connection, storage } = setUp()
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))

    connection.isUp = false
    await storage.remove('t1')
    await table.upsert(
      ada,
      savedTree('t1', 'Career, changed', '2026-01-02T08:00:00.000Z'),
    )
    connection.isUp = true

    expect(await namesOf(storage)).toEqual(['Career, changed'])
    expect(table.treesOf(ada)).toHaveLength(1)
  })

  it('tells listeners when a copy had to be made while syncing in the background', async () => {
    const { table, connection, storage } = setUp()
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))
    const changed = vi.fn()
    storage.subscribe?.(changed)
    const stop = storage.watchWaiting(() => {})

    connection.isUp = false
    await storage.save(savedTree('t1', 'Mine', '2026-01-02T09:00:00.000Z'))
    await table.upsert(
      ada,
      savedTree('t1', 'Theirs', '2026-01-02T08:00:00.000Z'),
    )
    connection.isUp = true
    window.dispatchEvent(new Event('online'))

    await vi.waitFor(() => expect(changed).toHaveBeenCalled())
    stop()
  })

  it('keeps the trees of different accounts apart on one device', async () => {
    const table = createMemoryTreeTable()
    const store = createMemoryKeyValueStore()
    const forAccount = (ownerId: string) =>
      createOfflineFirstStorage({
        cloud: createCloudTreeStorage(table, ownerId),
        store,
        ownerId,
      })
    await forAccount('ada-id').save(
      savedTree('t1', 'Ada tree', '2026-01-01T10:00:00.000Z'),
    )
    await forAccount('grace-id').save(
      savedTree('t2', 'Grace tree', '2026-01-01T10:00:00.000Z'),
    )

    expect(await namesOf(forAccount('ada-id'))).toEqual(['Ada tree'])
    expect(await namesOf(forAccount('grace-id'))).toEqual(['Grace tree'])
  })
})

describe('forgetAccountOnDevice', () => {
  it('takes the trees of an account off the device', async () => {
    const { store, storage } = setUp()
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))
    expect(store.keys().length).toBeGreaterThan(0)

    expect(forgetAccountOnDevice(store, ada)).toBe(true)

    expect(store.keys()).toEqual([])
  })

  it('keeps everything while changes have not reached the account', async () => {
    const { connection, store, storage } = setUp()
    connection.isUp = false
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))

    expect(forgetAccountOnDevice(store, ada)).toBe(false)

    expect(store.keys().length).toBeGreaterThan(0)
  })

  it('leaves other accounts alone', async () => {
    const { store, storage } = setUp()
    await storage.save(savedTree('t1', 'Career', '2026-01-01T10:00:00.000Z'))
    store.set('roots.account.grace-id.tree.t2', '{}')

    forgetAccountOnDevice(store, ada)

    expect(store.keys()).toEqual(['roots.account.grace-id.tree.t2'])
  })
})
