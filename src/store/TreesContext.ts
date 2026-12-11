import { createContext, useContext, type ActionDispatch } from 'react'
import type { TreesAction, TreesState } from '@/store/treesReducer'

type TreesContextValue = {
  state: TreesState
  dispatch: ActionDispatch<[action: TreesAction]>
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
