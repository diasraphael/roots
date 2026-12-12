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
import TemplateCatalogProvider from '@/templates/TemplateCatalogProvider'
import type { TemplateCatalog } from '@/templates/templateCatalog'

/**
 * Renders the whole app at a path, once the saved trees have been read.
 * Trees are kept in memory, so tests never touch the real browser storage.
 * Pass the same storage to two renders to act like a reload. Nobody can sign
 * in or share templates unless an account service and a template catalog
 * are given.
 */
export async function renderRoute(
  path: string,
  storage: TreeStorage = createMemoryTreeStorage(),
  auth: AuthBackend | null = null,
  templates: TemplateCatalog | null = null,
) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  await act(async () => {
    render(
      <AuthProvider backend={auth}>
        <TreesProvider storage={storage}>
          <TemplateCatalogProvider catalog={templates}>
            <RouterProvider router={router} />
          </TemplateCatalogProvider>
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
  {
    auth,
    treeTable,
    templates = null,
  }: {
    auth: AuthBackend
    treeTable: TreeTable
    templates?: TemplateCatalog | null
  },
) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  await act(async () => {
    render(
      <AuthProvider backend={auth}>
        <UserTreesProvider treeTable={treeTable}>
          <TemplateCatalogProvider catalog={templates}>
            <RouterProvider router={router} />
          </TemplateCatalogProvider>
        </UserTreesProvider>
      </AuthProvider>,
    )
  })
  return router
}
