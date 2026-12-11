import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { routes } from '@/router'
import TreesProvider from '@/store/TreesProvider'

/** Renders the whole app at a path, with an empty in-memory trees store. */
export function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <TreesProvider>
      <RouterProvider router={router} />
    </TreesProvider>,
  )
  return router
}
