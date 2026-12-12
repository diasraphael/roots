import { act, render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import type { AuthBackend } from '@/auth/authBackend'
import AuthProvider from '@/auth/AuthProvider'
import { routes } from '@/router'
import { createMemoryTreeStorage } from '@/storage/memoryTreeStorage'
import type { TreeStorage } from '@/storage/TreeStorage'
import type { TreeTable } from '@/storage/treeTable'
import TreesProvider from '@/store/TreesProvider'
import UserTreesProvider from '@/store/UserTreesProvider'

/**
 * Renders the whole app at a path, once the saved trees have been read.
 * Trees are kept in memory, so tests never touch the real browser storage.
 * Pass the same storage to two renders to act like a reload. Nobody can sign
 * in unless an account service is given.
 */
export async function renderRoute(
  path: string,
  storage: TreeStorage = createMemoryTreeStorage(),
  auth: AuthBackend | null = null,
) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  await act(async () => {
    render(
      <AuthProvider backend={auth}>
        <TreesProvider storage={storage}>
          <RouterProvider router={router} />
        </TreesProvider>
      </AuthProvider>,
    )
  })
  return router
}

/**
 * Renders the app the way it runs for real: trees live online for whoever is
 * signed in, and in this browser for everyone else.
 */
export async function renderRouteWithAccounts(
  path: string,
  { auth, treeTable }: { auth: AuthBackend; treeTable: TreeTable },
) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  await act(async () => {
    render(
      <AuthProvider backend={auth}>
        <UserTreesProvider treeTable={treeTable}>
          <RouterProvider router={router} />
        </UserTreesProvider>
      </AuthProvider>,
    )
  })
  return router
}
