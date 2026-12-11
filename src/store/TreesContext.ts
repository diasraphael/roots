import { createContext, useContext, type ActionDispatch } from 'react'
import type { TreesAction, TreesState } from '@/store/treesReducer'

/** Whether the latest changes have reached storage. */
export type SaveStatus = 'saved' | 'saving' | 'failed'

type TreesContextValue = {
  state: TreesState
  dispatch: ActionDispatch<[action: TreesAction]>
  /** False until the saved trees have been read, so pages can wait. */
  isLoaded: boolean
  saveStatus: SaveStatus
  /** How many saved trees could not be read, and were left out. */
  unreadableTreeCount: number
}

export const TreesContext = createContext<TreesContextValue | null>(null)

/** Gives a component the trees and a way to change them. */
export function useTrees(): TreesContextValue {
  const context = useContext(TreesContext)
  if (!context) {
    throw new Error('useTrees must be used inside <TreesProvider>.')
  }
  return context
}
