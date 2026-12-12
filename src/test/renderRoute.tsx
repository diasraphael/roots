import { act, render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '@/router'
import { createMemoryTreeStorage } from '@/storage/memoryTreeStorage'
import type { TreeStorage } from '@/storage/TreeStorage'
import TreesProvider from '@/store/TreesProvider'

/**
 * Renders the whole app at a path, once the saved trees have been read.
 * Trees are kept in memory, so tests never touch the real browser storage.
 * Pass the same storage to two renders to act like a reload.
 */
export async function renderRoute(
  path: string,
  storage: TreeStorage = createMemoryTreeStorage(),
) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  await act(async () => {
    render(
      <TreesProvider storage={storage}>
        <RouterProvider router={router} />
      </TreesProvider>,
    )
  })
  return router
}
