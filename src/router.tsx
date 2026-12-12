import { createBrowserRouter, type RouteObject } from 'react-router'
import CanvasLayout from '@/components/CanvasLayout'
import Layout from '@/components/Layout'
import HomePage from '@/pages/HomePage'
import NewTreePage from '@/pages/NewTreePage'
import NotFoundPage from '@/pages/NotFoundPage'
import SignInPage from '@/pages/SignInPage'
import TemplatesPage from '@/pages/TemplatesPage'
import TreePage from '@/pages/TreePage'
import TreesPage from '@/pages/TreesPage'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'sign-in', element: <SignInPage /> },
      { path: 'templates', element: <TemplatesPage /> },
      { path: 'trees', element: <TreesPage /> },
      { path: 'trees/new', element: <NewTreePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    element: <CanvasLayout />,
    children: [{ path: 'trees/:treeId', element: <TreePage /> }],
  },
]

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
})
