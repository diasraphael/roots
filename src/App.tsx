import { RouterProvider } from 'react-router/dom'
import AuthProvider from '@/auth/AuthProvider'
import { router } from '@/router'
import UserTreesProvider from '@/store/UserTreesProvider'
import TemplateCatalogProvider from '@/templates/TemplateCatalogProvider'

export default function App() {
  return (
    <AuthProvider>
      <UserTreesProvider>
        <TemplateCatalogProvider>
          <RouterProvider router={router} />
        </TemplateCatalogProvider>
      </UserTreesProvider>
    </AuthProvider>
  )
}
