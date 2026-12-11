import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { createTree } from '@/models/treeOperations'
import { useTrees } from '@/store/TreesContext'
import TreesProvider from '@/store/TreesProvider'
import { getAllTrees } from '@/store/treesReducer'

function wrapper({ children }: { children: ReactNode }) {
  return <TreesProvider>{children}</TreesProvider>
}

describe('TreesProvider', () => {
  it('starts empty and updates when an action is dispatched', () => {
    const { result } = renderHook(() => useTrees(), { wrapper })
    expect(getAllTrees(result.current.state)).toEqual([])

    act(() => {
      result.current.dispatch({
        type: 'treeCreated',
        tree: createTree({
          id: 'a',
          name: 'My Life Universe',
          centerLabel: 'Me',
          firstQuestion: '',
          glowColorId: 'gold',
        }),
      })
    })

    expect(getAllTrees(result.current.state)).toHaveLength(1)
  })

  it('throws a clear error when used outside the provider', () => {
    expect(() => renderHook(() => useTrees())).toThrow(/TreesProvider/)
  })
})
