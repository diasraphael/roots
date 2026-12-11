import { RouterProvider } from 'react-router/dom'
import { router } from '@/router'
import TreesProvider from '@/store/TreesProvider'

export default function App() {
  return (
    <TreesProvider>
      <RouterProvider router={router} />
    </TreesProvider>
  )
}
