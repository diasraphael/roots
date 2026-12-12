import { createContext, useContext } from 'react'
import type { AuthUser } from './authBackend'

/**
 * `loading` while we find out who is signed in, and `unavailable` when this
 * copy of the site has no account service to sign in to.
 */
export type AuthStatus = 'loading' | 'signedOut' | 'signedIn' | 'unavailable'

type AuthContextValue = {
  status: AuthStatus
  user: AuthUser | null
  /** Emails a sign-in link. Resolves to an error message, or null when sent. */
  sendMagicLink(email: string): Promise<string | null>
  signOut(): Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.')
  return context
}
