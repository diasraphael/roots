import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import type { Tree } from '@/models/tree'
import { localTreeStorage } from '@/storage/localTreeStorage'
import { restoreTree, toSavedTree } from '@/storage/savedTree'
import type { TreeStorage } from '@/storage/TreeStorage'
import { TreesContext, type SaveStatus } from '@/store/TreesContext'
import {
  emptyTreesState,
  getAllTrees,
  treesReducer,
} from '@/store/treesReducer'

type TreesProviderProps = {
  children: ReactNode
  /** Where trees are kept between visits. This browser, unless told otherwise. */
  storage?: TreeStorage
}

/**
 * Holds every tree. The saved ones are read when the app starts, and every
 * change is saved right after it is made.
 */
export default function TreesProvider({
  children,
  storage = localTreeStorage,
}: TreesProviderProps) {
  const [state, dispatch] = useReducer(treesReducer, emptyTreesState)
  const [isLoaded, setIsLoaded] = useState(false)
  const [unreadableTreeCount, setUnreadableTreeCount] = useState(0)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')

  // The version of each tree that storage has, or is being given. A tree is
  // saved when the one in the state is a different object.
  const savedTreesRef = useRef(new Map<string, Tree>())
  const unfinishedSavesRef = useRef(0)
  const hasFailedSaveRef = useRef(false)

  // Reads the saved trees once, when the app starts.
  useEffect(() => {
    let isCancelled = false

    storage.list().then(
      ({ records, unreadableCount }) => {
        if (isCancelled) return

        let unreadable = unreadableCount
        const restoredTrees: { tree: Tree; updatedAt: string }[] = []
        for (const record of records) {
          const tree = restoreTree(record)
          if (tree) restoredTrees.push({ tree, updatedAt: record.updatedAt })
          else unreadable++
        }

        // Newest first, like the trees made in this visit.
        const newestFirst = restoredTrees
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
          .map(({ tree }) => tree)

        for (const tree of newestFirst) savedTreesRef.current.set(tree.id, tree)
        dispatch({ type: 'treesLoaded', trees: newestFirst })
        setUnreadableTreeCount(unreadable)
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

  // Saves whatever changed, and forgets what was deleted.
  useEffect(() => {
    // Saving before the load would hide the saved trees behind new ones.
    if (!isLoaded) return

    const savedTrees = savedTreesRef.current
    const trees = getAllTrees(state)
    const treeIds = new Set(trees.map((tree) => tree.id))

    for (const savedId of [...savedTrees.keys()]) {
      if (treeIds.has(savedId)) continue
      savedTrees.delete(savedId)
      trackSave(storage.remove(savedId))
    }

    for (const tree of trees) {
      if (savedTrees.get(tree.id) === tree) continue
      savedTrees.set(tree.id, tree)
      trackSave(storage.save(toSavedTree(tree)))
    }

    /** Keeps the status right while several saves are on their way. */
    function trackSave(save: Promise<void>) {
      if (unfinishedSavesRef.current === 0) hasFailedSaveRef.current = false
      unfinishedSavesRef.current++
      setSaveStatus('saving')

      save
        .catch(() => {
          hasFailedSaveRef.current = true
        })
        .then(() => {
          unfinishedSavesRef.current--
          if (unfinishedSavesRef.current > 0) return
          setSaveStatus(hasFailedSaveRef.current ? 'failed' : 'saved')
        })
    }
  }, [state, isLoaded, storage])

  return (
    <TreesContext
      value={{ state, dispatch, isLoaded, saveStatus, unreadableTreeCount }}
    >
      {children}
    </TreesContext>
  )
}
