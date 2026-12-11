import { createBrowserRouter, type RouteObject } from 'react-router'
import Layout from '@/components/Layout'
import HomePage from '@/pages/HomePage'
import NewTreePage from '@/pages/NewTreePage'
import NotFoundPage from '@/pages/NotFoundPage'

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'trees/new', element: <NewTreePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes, {
  basename: import.meta.env.BASE_URL,
})
