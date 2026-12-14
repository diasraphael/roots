import { createContext, useContext, type ActionDispatch } from 'react'
import type { TreesAction, TreesState } from '@/store/treesReducer'

/** Whether the latest changes have reached storage. */
/**
 * `waiting` is for an account's trees: saved on this device, and not sent to
 * the account yet, for example with no connection.
 */
export type SaveStatus = 'saved' | 'saving' | 'waiting' | 'failed'

/** Where trees are kept: in this browser only, or in a signed-in account. */
export type SavesTo = 'browser' | 'account'

/** How moving the trees of this browser into an account went. */
export type AddTreesResult = { added: number; failed: number }

type TreesContextValue = {
  state: TreesState
  dispatch: ActionDispatch<[action: TreesAction]>
  /** False until the saved trees have been read, so pages can wait. */
  isLoaded: boolean
  saveStatus: SaveStatus
  /** How many saved trees could not be read, and were left out. */
  unreadableTreeCount: number
  savesTo: SavesTo
  /** Trees kept only in this browser, waiting to be added to the account. */
  treesInBrowserCount: number
  /** Moves them into the account. They are removed from the browser once safe. */
  addTreesFromBrowser(): Promise<AddTreesResult>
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
