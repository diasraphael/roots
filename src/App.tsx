import { RouterProvider } from 'react-router/dom'
import AuthProvider from '@/auth/AuthProvider'
import { router } from '@/router'
import UserTreesProvider from '@/store/UserTreesProvider'

export default function App() {
  return (
    <AuthProvider>
      <UserTreesProvider>
        <RouterProvider router={router} />
      </UserTreesProvider>
    </AuthProvider>
  )
}
