import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Tree } from '@/models/tree'
import { localTreeStorage } from '@/storage/localTreeStorage'
import { restoreTree, toSavedTree, type SavedTree } from '@/storage/savedTree'
import type { TreeStorage } from '@/storage/TreeStorage'
import {
  TreesContext,
  type AddTreesResult,
  type SaveStatus,
  type SavesTo,
} from '@/store/TreesContext'
import {
  emptyTreesState,
  getAllTrees,
  treesReducer,
} from '@/store/treesReducer'

/**
 * Changes are saved this long after the last one, so a burst of changes is
 * written once. Closing the page saves at once.
 */
const SAVE_DELAY_MS = 400

type TreesProviderProps = {
  children: ReactNode
  /** Where trees are kept between visits. This browser, unless told otherwise. */
  storage?: TreeStorage
  /** Said to people so they know where their trees are. */
  savesTo?: SavesTo
  /**
   * Trees kept in this browser that can be moved into `storage`, such as
   * after signing in. Leave it out when `storage` is this browser already.
   */
  browserStorage?: TreeStorage
}

/** The trees in some saved records, and how many records could not be opened. */
function openSavedTrees(records: SavedTree[]) {
  const openedTrees: { tree: Tree; updatedAt: string }[] = []
  let unreadableCount = 0

  for (const record of records) {
    const tree = restoreTree(record)
    if (tree) openedTrees.push({ tree, updatedAt: record.updatedAt })
    else unreadableCount++
  }

  return { openedTrees, unreadableCount }
}

/**
 * Holds every tree. The saved ones are read when the app starts, and every
 * change is saved shortly after it is made.
 */
export default function TreesProvider({
  children,
  storage = localTreeStorage,
  savesTo = 'browser',
  browserStorage,
}: TreesProviderProps) {
  const [state, dispatch] = useReducer(treesReducer, emptyTreesState)
  const [isLoaded, setIsLoaded] = useState(false)
  const [unreadableTreeCount, setUnreadableTreeCount] = useState(0)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [treesInBrowserCount, setTreesInBrowserCount] = useState(0)
  // Changes kept on this device that the account has not received yet.
  const [waitingCount, setWaitingCount] = useState(0)

  // The version of each tree that storage has, or will get. A tree needs
  // saving when the one in the state is a different object.
  const knownTreesRef = useRef(new Map<string, Tree>())
  // When storage says each tree was saved, to tell which ones another tab
  // changed. Kept for every tree we have read or written.
  const knownSaveTimesRef = useRef(new Map<string, string>())
  // Changes waiting to be written. A tree is there to save, null to remove.
  const waitingChangesRef = useRef(new Map<string, Tree | null>())
  const saveTimerRef = useRef<number | undefined>(undefined)
  const unfinishedWritesRef = useRef(0)
  const hasFailedWriteRef = useRef(false)

  // Reads the saved trees once, when the app starts.
  useEffect(() => {
    let isCancelled = false

    storage.list().then(
      ({ records, unreadableCount }) => {
        if (isCancelled) return

        const opened = openSavedTrees(records)
        // Newest first, like the trees made in this visit.
        const newestFirst = opened.openedTrees.sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt),
        )

        for (const { tree, updatedAt } of newestFirst) {
          knownTreesRef.current.set(tree.id, tree)
          knownSaveTimesRef.current.set(tree.id, updatedAt)
        }
        dispatch({
          type: 'treesLoaded',
          trees: newestFirst.map(({ tree }) => tree),
        })
        setUnreadableTreeCount(unreadableCount + opened.unreadableCount)
        setIsLoaded(true)
      },
      () => {
        // Storage cannot be read at all. Carry on, so the app still works.
        if (!isCancelled) setIsLoaded(true)
      },
    )

    return () => {
      isCancelled = true
    }
  }, [storage])

  /** Writes every waiting change now. */
  const writeWaitingChanges = useCallback(() => {
    window.clearTimeout(saveTimerRef.current)
    const changes = [...waitingChangesRef.current]
    waitingChangesRef.current.clear()

    for (const [treeId, tree] of changes) {
      if (tree) {
        const savedTree = toSavedTree(tree)
        knownSaveTimesRef.current.set(treeId, savedTree.updatedAt)
        trackWrite(storage.save(savedTree))
      } else {
        knownSaveTimesRef.current.delete(treeId)
        trackWrite(storage.remove(treeId))
      }
    }

    /** Keeps the status right while several writes are on their way. */
    function trackWrite(write: Promise<void>) {
      if (unfinishedWritesRef.current === 0) hasFailedWriteRef.current = false
      unfinishedWritesRef.current++

      write
        .catch(() => {
          hasFailedWriteRef.current = true
        })
        .then(() => {
          unfinishedWritesRef.current--
          if (unfinishedWritesRef.current > 0) return
          if (waitingChangesRef.current.size > 0) return
          setSaveStatus(hasFailedWriteRef.current ? 'failed' : 'saved')
        })
    }
  }, [storage])

  // Notices what changed, and writes it after a short wait.
  useEffect(() => {
    // Saving before the load would hide the saved trees behind new ones.
    if (!isLoaded) return

    const knownTrees = knownTreesRef.current
    const waitingChanges = waitingChangesRef.current
    const trees = getAllTrees(state)
    const treeIds = new Set(trees.map((tree) => tree.id))

    for (const knownId of [...knownTrees.keys()]) {
      if (treeIds.has(knownId)) continue
      knownTrees.delete(knownId)
      waitingChanges.set(knownId, null)
    }
    for (const tree of trees) {
      if (knownTrees.get(tree.id) === tree) continue
      knownTrees.set(tree.id, tree)
      waitingChanges.set(tree.id, tree)
    }

    if (waitingChanges.size === 0) return
    setSaveStatus('saving')
    window.clearTimeout(saveTimerRef.current)
    saveTimerRef.current = window.setTimeout(writeWaitingChanges, SAVE_DELAY_MS)
  }, [state, isLoaded, writeWaitingChanges])

  // Nothing waits when the page is closed or hidden, or when this goes away.
  useEffect(() => {
    function writeWhenHidden() {
      if (document.visibilityState === 'hidden') writeWaitingChanges()
    }

    window.addEventListener('pagehide', writeWaitingChanges)
    document.addEventListener('visibilitychange', writeWhenHidden)
    return () => {
      window.removeEventListener('pagehide', writeWaitingChanges)
      document.removeEventListener('visibilitychange', writeWhenHidden)
      writeWaitingChanges()
    }
  }, [writeWaitingChanges])

  // Takes in what another tab changed, so the two do not overwrite each other.
  useEffect(() => {
    if (!isLoaded || !storage.subscribe) return

    let isCancelled = false
    const stopListening = storage.subscribe(() => {
      storage.list().then(({ records }) => {
        if (isCancelled) return
        // Our own write is on its way. What was just read may be from before
        // it, and taking it in would undo our change.
        if (unfinishedWritesRef.current > 0) return

        const knownTrees = knownTreesRef.current
        const knownSaveTimes = knownSaveTimesRef.current
        const { openedTrees } = openSavedTrees(records)

        const changedTrees = openedTrees
          .filter(({ tree, updatedAt }) => {
            // Only a save newer than the one we know about is a change. The
            // same save, or an older one read late, is not.
            const knownSaveTime = knownSaveTimes.get(tree.id)
            return knownSaveTime === undefined || updatedAt > knownSaveTime
          })
          .map(({ tree }) => tree)
        const storedIds = new Set(records.map((record) => record.id))
        // Only a tree that was saved can have been deleted by the other tab.
        // One made or changed here, and not written yet, is still wanted.
        const removedTreeIds = [...knownSaveTimes.keys()].filter(
          (treeId) =>
            !storedIds.has(treeId) && !waitingChangesRef.current.has(treeId),
        )
        if (changedTrees.length === 0 && removedTreeIds.length === 0) return

        // Their version wins, so ours is not written over it.
        for (const tree of changedTrees) {
          knownTrees.set(tree.id, tree)
          waitingChangesRef.current.delete(tree.id)
        }
        for (const treeId of removedTreeIds) {
          knownTrees.delete(treeId)
          knownSaveTimes.delete(treeId)
          waitingChangesRef.current.delete(treeId)
        }
        for (const { tree, updatedAt } of openedTrees) {
          if (changedTrees.includes(tree))
            knownSaveTimes.set(tree.id, updatedAt)
        }

        dispatch({ type: 'treesSynced', changedTrees, removedTreeIds })
      })
    })

    return () => {
      isCancelled = true
      stopListening()
    }
  }, [isLoaded, storage])

  useEffect(() => {
    if (!storage.watchWaiting) return
    return storage.watchWaiting(setWaitingCount)
  }, [storage])

  // Counts the trees in this browser that could join the account.
  useEffect(() => {
    if (!isLoaded || !browserStorage) return

    let isCancelled = false
    browserStorage.list().then(
      ({ records }) => {
        if (!isCancelled) setTreesInBrowserCount(records.length)
      },
      () => undefined,
    )
    return () => {
      isCancelled = true
    }
  }, [isLoaded, browserStorage])

  /** Moves the trees of this browser into the account, one by one. */
  const addTreesFromBrowser = useCallback(async (): Promise<AddTreesResult> => {
    if (!browserStorage) return { added: 0, failed: 0 }

    const { records } = await browserStorage.list()
    const addedTrees: Tree[] = []
    let failed = 0

    for (const record of records) {
      const tree = restoreTree(record)
      if (!tree) {
        failed++
        continue
      }

      const knownSaveTime = knownSaveTimesRef.current.get(record.id)
      try {
        // A tree with this id is already in the account. Keep the newer one,
        // and let the copy in this browser go either way.
        if (knownSaveTime === undefined || knownSaveTime < record.updatedAt) {
          await storage.save(record)
          addedTrees.push(tree)
          knownTreesRef.current.set(tree.id, tree)
          knownSaveTimesRef.current.set(tree.id, record.updatedAt)
        }
        // Only now that the account has it is the browser's copy let go.
        await browserStorage.remove(record.id)
      } catch {
        failed++
      }
    }

    if (addedTrees.length > 0) {
      dispatch({
        type: 'treesSynced',
        changedTrees: addedTrees,
        removedTreeIds: [],
      })
    }
    setTreesInBrowserCount(failed)
    return { added: addedTrees.length, failed }
  }, [browserStorage, storage])

  return (
    <TreesContext
      value={{
        state,
        dispatch,
        isLoaded,
        saveStatus:
          saveStatus === 'saved' && waitingCount > 0 ? 'waiting' : saveStatus,
        unreadableTreeCount,
        savesTo,
        treesInBrowserCount,
        addTreesFromBrowser,
      }}
    >
      {children}
    </TreesContext>
  )
}
