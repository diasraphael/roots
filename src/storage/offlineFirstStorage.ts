import { createId } from '@/utils/createId'
import {
  restoreTree,
  isSavedTree,
  toSavedTree,
  type SavedTree,
} from './savedTree'
import type { KeyValueStore } from './keyValueStore'
import type { StoredTrees, TreeStorage } from './TreeStorage'

/**
 * A change made on this device that the account has not heard about yet.
 * `base` is the version of the tree the account had when the change was
 * first made (its save time), or null for a tree that is new here. It is how
 * we tell, later, that the tree was also changed somewhere else meanwhile.
 */
type Change = { op: 'save' | 'remove'; base: string | null }

export type OfflineFirstStorage = TreeStorage & {
  /**
   * Calls the listener with how many changes have not reached the account
   * yet, now and whenever that changes. Watching also keeps trying to send
   * them, when the connection comes back and every so often. Returns a
   * function that stops.
   */
  watchWaiting(listener: (waitingCount: number) => void): () => void
}

type OfflineFirstOptions = {
  /** The account, which is the truth when there is a connection. */
  cloud: TreeStorage
  /** Where the copy kept on this device lives. */
  store: KeyValueStore
  ownerId: string
  /** How long to wait before sending waiting changes again. */
  retryDelayMs?: number
  /** How long a save waits for the account before carrying on without it. */
  pushWaitMs?: number
  /** How long a request to the account may take before it counts as failed. */
  requestTimeoutMs?: number
  newCopyId?: () => string
}

const keyPrefix = (ownerId: string) => `roots.account.${ownerId}.`

/**
 * Keeps an account's trees on this device as well as online, so they can be
 * opened and changed with no connection. Every change is written here first,
 * which is what makes a save succeed, and is sent to the account when it can
 * be. Waiting changes are remembered, so they survive closing the app.
 *
 * Changes made on two devices at once: the tree on the account is kept, and
 * the version from this device is saved next to it as a copy, so nothing is
 * lost.
 */
export function createOfflineFirstStorage({
  cloud: rawCloud,
  store,
  ownerId,
  retryDelayMs = 15_000,
  pushWaitMs = 4_000,
  requestTimeoutMs = 10_000,
  newCopyId = createId,
}: OfflineFirstOptions): OfflineFirstStorage {
  /** A request that hangs, as one can with no connection, is a failed one. */
  function limited<T>(request: Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = window.setTimeout(
        () => reject(new Error('The account did not answer.')),
        requestTimeoutMs,
      )
      request.then(
        (value) => {
          window.clearTimeout(timer)
          resolve(value)
        },
        (error: unknown) => {
          window.clearTimeout(timer)
          reject(error)
        },
      )
    })
  }
  const cloud: TreeStorage = {
    list: () => limited(rawCloud.list()),
    save: (savedTree) => limited(rawCloud.save(savedTree)),
    remove: (treeId) => limited(rawCloud.remove(treeId)),
    subscribe: rawCloud.subscribe?.bind(rawCloud),
  }
  const prefix = keyPrefix(ownerId)
  const treeKey = (treeId: string) => `${prefix}tree.${treeId}`
  const changesKey = `${prefix}changes`
  const syncedKey = `${prefix}synced`

  // Counts each tree's saves, to tell when a push is for the latest one.
  const revisions = new Map<string, number>()
  const waitingWatchers = new Set<(waitingCount: number) => void>()
  const changeListeners = new Set<() => void>()
  let retryTimer: number | undefined
  // Syncs run one at a time, so two of them never send the same change.
  let turn: Promise<unknown> = Promise.resolve()

  function readJson<T>(key: string, fallback: T): T {
    try {
      const text = store.get(key)
      return text === null ? fallback : (JSON.parse(text) as T)
    } catch {
      return fallback
    }
  }

  const readChanges = () => readJson<Record<string, Change>>(changesKey, {})
  const readSynced = () => readJson<Record<string, string>>(syncedKey, {})

  function writeChange(treeId: string, change: Change | null) {
    const changes = readChanges()
    if (change) changes[treeId] = change
    else delete changes[treeId]
    store.set(changesKey, JSON.stringify(changes))
    tellWatchers()
  }

  function writeSynced(treeId: string, savedAt: string | null) {
    const synced = readSynced()
    if (savedAt) synced[treeId] = savedAt
    else delete synced[treeId]
    store.set(syncedKey, JSON.stringify(synced))
  }

  function readLocal(treeId: string): SavedTree | null {
    const value = readJson<unknown>(treeKey(treeId), null)
    return isSavedTree(value) ? value : null
  }

  function readAllLocal(): SavedTree[] {
    return store
      .keys()
      .filter((key) => key.startsWith(`${prefix}tree.`))
      .map((key) => readJson<unknown>(key, null))
      .filter(isSavedTree)
  }

  const writeLocal = (record: SavedTree) =>
    store.set(treeKey(record.id), JSON.stringify(record))

  function tellWatchers() {
    const waitingCount = Object.keys(readChanges()).length
    waitingWatchers.forEach((watcher) => watcher(waitingCount))
  }

  function exclusively<T>(job: () => Promise<T>): Promise<T> {
    const next = turn.catch(() => undefined).then(job)
    turn = next
    return next
  }

  function scheduleRetry() {
    if (retryTimer !== undefined || waitingWatchers.size === 0) return
    retryTimer = window.setTimeout(() => {
      retryTimer = undefined
      void sync()
    }, retryDelayMs)
  }

  /** The copy of a tree that was changed on both sides: this device's version. */
  function makeCopy(local: SavedTree): SavedTree {
    const tree = restoreTree(local)
    if (!tree) return { ...local, id: newCopyId() }
    return toSavedTree({
      ...tree,
      id: newCopyId(),
      name: `${tree.name} (copy from this device)`,
    })
  }

  /**
   * Sends every waiting change, given what the account has now, and gives
   * back the trees as they stand afterwards. A change that cannot be sent
   * stays waiting, and so do the ones after it.
   */
  async function reconcile(
    cloudRecords: SavedTree[],
  ): Promise<{ records: SavedTree[]; hasChangedHere: boolean }> {
    const cloudById = new Map(cloudRecords.map((record) => [record.id, record]))
    let hasChangedHere = false
    let isStopped = false

    for (const treeId of Object.keys(readChanges())) {
      if (isStopped) break
      // Another tab may have sent it while this one was busy.
      const change = readChanges()[treeId]
      if (!change) continue

      const cloudRecord = cloudById.get(treeId)
      // The account has a version we did not start from: changed elsewhere.
      const movedOn =
        cloudRecord !== undefined && cloudRecord.updatedAt !== change.base

      try {
        if (change.op === 'save') {
          const local = readLocal(treeId)
          if (local && movedOn) {
            const copy = makeCopy(local)
            await cloud.save(copy)
            cloudById.set(copy.id, copy)
            writeLocal(cloudRecord)
            writeLocal(copy)
            hasChangedHere = true
          } else if (local) {
            await cloud.save(local)
            cloudById.set(treeId, local)
          }
        } else if (movedOn) {
          // Deleted here, but changed elsewhere since. The change is kept.
          writeLocal(cloudRecord)
          hasChangedHere = true
        } else if (cloudRecord) {
          await cloud.remove(treeId)
          cloudById.delete(treeId)
        }
        writeChange(treeId, null)
      } catch {
        isStopped = true
      }
    }

    // What is still waiting shows as it will be once sent.
    const records = new Map(cloudById)
    for (const [treeId, change] of Object.entries(readChanges())) {
      const local = readLocal(treeId)
      if (change.op === 'save' && local) records.set(treeId, local)
      else records.delete(treeId)
    }

    // Keeps the copy on this device the same as what is shown.
    for (const record of records.values()) writeLocal(record)
    for (const local of readAllLocal()) {
      if (!records.has(local.id)) store.remove(treeKey(local.id))
    }
    store.set(
      syncedKey,
      JSON.stringify(
        Object.fromEntries(
          [...cloudById.values()].map((record) => [
            record.id,
            record.updatedAt,
          ]),
        ),
      ),
    )

    if (isStopped) scheduleRetry()
    return { records: [...records.values()], hasChangedHere }
  }

  /** Sends what is waiting, on its own, when nobody asked for the list. */
  async function sync(): Promise<void> {
    try {
      const { records } = await cloud.list()
      const result = await exclusively(() => reconcile(records))
      if (result.hasChangedHere)
        changeListeners.forEach((listener) => listener())
    } catch {
      scheduleRetry()
    }
  }

  /** Sends one change straight away, or leaves it waiting. */
  async function push(
    treeId: string,
    revision: number,
    send: () => Promise<void>,
    savedAt: string | null,
  ) {
    try {
      await send()
      if (revisions.get(treeId) === revision) {
        writeChange(treeId, null)
        writeSynced(treeId, savedAt)
      }
    } catch {
      scheduleRetry()
    }
  }

  /** Waits for the account, but not for ever: the change is safe here already. */
  function waitALittle(job: Promise<void>): Promise<void> {
    return Promise.race([
      job,
      new Promise<void>((resolve) => window.setTimeout(resolve, pushWaitMs)),
    ])
  }

  function nextRevision(treeId: string): number {
    const revision = (revisions.get(treeId) ?? 0) + 1
    revisions.set(treeId, revision)
    return revision
  }

  return {
    async list(): Promise<StoredTrees> {
      let cloudRecords: StoredTrees
      try {
        cloudRecords = await cloud.list()
      } catch {
        // No connection: the copy on this device is what there is.
        scheduleRetry()
        return { records: readAllLocal(), unreadableCount: 0 }
      }

      const { records } = await exclusively(() =>
        reconcile(cloudRecords.records),
      )
      return { records, unreadableCount: cloudRecords.unreadableCount }
    },

    async save(savedTree: SavedTree): Promise<void> {
      const treeId = savedTree.id
      const revision = nextRevision(treeId)
      // This is what makes a save work with no connection. It throws, so the
      // save fails, when the device has no room.
      writeLocal(savedTree)
      const earlier = readChanges()[treeId]
      writeChange(treeId, {
        op: 'save',
        base: earlier ? earlier.base : (readSynced()[treeId] ?? null),
      })

      // After a stretch of waiting, the account must be checked for changes
      // from elsewhere before anything is sent over it.
      if (earlier) await waitALittle(sync())
      else {
        await waitALittle(
          push(
            treeId,
            revision,
            () => cloud.save(savedTree),
            savedTree.updatedAt,
          ),
        )
      }
    },

    async remove(treeId: string): Promise<void> {
      const revision = nextRevision(treeId)
      store.remove(treeKey(treeId))
      const earlier = readChanges()[treeId]

      // Made here and never sent: there is nothing to tell the account.
      if (earlier && earlier.op === 'save' && earlier.base === null) {
        writeChange(treeId, null)
        return
      }
      writeChange(treeId, {
        op: 'remove',
        base: earlier ? earlier.base : (readSynced()[treeId] ?? null),
      })

      if (earlier) await waitALittle(sync())
      else {
        await waitALittle(
          push(treeId, revision, () => cloud.remove(treeId), null),
        )
      }
    },

    subscribe(listener) {
      changeListeners.add(listener)
      const stopCloud = cloud.subscribe?.(listener)
      return () => {
        changeListeners.delete(listener)
        stopCloud?.()
      }
    },

    watchWaiting(listener) {
      waitingWatchers.add(listener)
      listener(Object.keys(readChanges()).length)

      const listenToOnline = () => void sync()
      window.addEventListener('online', listenToOnline)
      if (Object.keys(readChanges()).length > 0) scheduleRetry()

      return () => {
        waitingWatchers.delete(listener)
        window.removeEventListener('online', listenToOnline)
        if (waitingWatchers.size === 0) {
          window.clearTimeout(retryTimer)
          retryTimer = undefined
        }
      }
    },
  }
}

/**
 * Takes the copy of an account's trees off this device, such as after
 * signing out on a computer that is not yours. Changes that have not reached
 * the account yet are kept, since removing them would lose work: they are
 * sent the next time that account signs in here. Says whether it was removed.
 */
export function forgetAccountOnDevice(
  store: KeyValueStore,
  ownerId: string,
): boolean {
  const prefix = keyPrefix(ownerId)
  const keys = store.keys().filter((key) => key.startsWith(prefix))

  try {
    const changes: unknown = JSON.parse(store.get(`${prefix}changes`) ?? '{}')
    if (typeof changes === 'object' && changes !== null) {
      if (Object.keys(changes).length > 0) return false
    }
  } catch {
    // A damaged list of changes has nothing worth keeping.
  }

  for (const key of keys) store.remove(key)
  return true
}
