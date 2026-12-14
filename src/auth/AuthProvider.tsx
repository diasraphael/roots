import { useEffect, useState, type ReactNode } from 'react'
import { loadSupabaseClient } from '@/supabase/client'
import { isSupabaseConfigured, mightBeSignedIn } from '@/supabase/config'
import { AuthContext, type AuthStatus } from './AuthContext'
import {
  createSupabaseAuthBackend,
  type AuthBackend,
  type AuthUser,
} from './authBackend'
import { createLazyAuthBackend } from './lazyAuthBackend'

const supabaseAuthBackend = isSupabaseConfigured
  ? createLazyAuthBackend({
      load: async () => createSupabaseAuthBackend(await loadSupabaseClient()),
      mightBeSignedIn,
    })
  : null

type AuthProviderProps = {
  children: ReactNode
  /** The account service. Null means there is none, so nobody can sign in. */
  backend?: AuthBackend | null
}

/** Where a sign-in link brings you back to: your list of trees. */
function getReturnAddress(): string {
  return new URL(`${import.meta.env.BASE_URL}trees`, window.location.origin)
    .href
}

/** Knows who is signed in, and lets people sign in with a password or an emailed link. */
export default function AuthProvider({
  children,
  backend = supabaseAuthBackend,
}: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [hasFoundOut, setHasFoundOut] = useState(backend === null)

  useEffect(() => {
    if (!backend) return

    let isCancelled = false
    // A change that arrives first is newer than what we asked for.
    let hasHeardChange = false

    const stopListening = backend.onUserChange((changedUser) => {
      hasHeardChange = true
      setUser(changedUser)
      setHasFoundOut(true)
    })
    backend.getUser().then(
      (foundUser) => {
        if (isCancelled) return
        if (!hasHeardChange) setUser(foundUser)
        setHasFoundOut(true)
      },
      () => {
        // Not knowing who is signed in is the same as nobody being signed in.
        if (!isCancelled) setHasFoundOut(true)
      },
    )

    return () => {
      isCancelled = true
      stopListening()
    }
  }, [backend])

  const status: AuthStatus = !backend
    ? 'unavailable'
    : !hasFoundOut
      ? 'loading'
      : user
        ? 'signedIn'
        : 'signedOut'

  async function sendMagicLink(email: string): Promise<string | null> {
    if (!backend) return 'Signing in is not available yet.'
    try {
      return await backend.sendMagicLink(email, getReturnAddress())
    } catch {
      return 'Could not send the link. Check your connection and try again.'
    }
  }

  async function signInWithPassword(
    email: string,
    password: string,
  ): Promise<string | null> {
    if (!backend) return 'Signing in is not available yet.'
    try {
      return await backend.signInWithPassword(email, password)
    } catch {
      return 'Could not sign in. Check your connection and try again.'
    }
  }

  async function signUp(email: string, password: string) {
    if (!backend) {
      return {
        error: 'Signing in is not available yet.',
        needsEmailConfirmation: false,
      }
    }
    try {
      return await backend.signUp(email, password, getReturnAddress())
    } catch {
      return {
        error:
          'Could not make the account. Check your connection and try again.',
        needsEmailConfirmation: false,
      }
    }
  }

  async function setPassword(password: string): Promise<string | null> {
    if (!backend) return 'Signing in is not available yet.'
    try {
      return await backend.setPassword(password)
    } catch {
      return 'Could not save the password. Check your connection and try again.'
    }
  }

  async function signOut() {
    await backend?.signOut()
    setUser(null)
  }

  return (
    <AuthContext
      value={{
        status,
        user,
        sendMagicLink,
        signInWithPassword,
        signUp,
        setPassword,
        signOut,
      }}
    >
      {children}
    </AuthContext>
  )
}
