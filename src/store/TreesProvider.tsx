import { useReducer, type ReactNode } from 'react'
import { TreesContext } from '@/store/TreesContext'
import { emptyTreesState, treesReducer } from '@/store/treesReducer'

/**
 * Holds every tree in memory, so trees are lost when the page reloads.
 * Saving them somewhere permanent would be added here later.
 */
export default function TreesProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(treesReducer, emptyTreesState)

  return <TreesContext value={{ state, dispatch }}>{children}</TreesContext>
}
