import type { SupabaseClient, User } from '@supabase/supabase-js'

export type AuthUser = {
  id: string
  email: string
}

/**
 * What the app needs from an account service. The app only talks to this,
 * so Supabase can be swapped, and tests can use a pretend one.
 */
export type AuthBackend = {
  /** Who is signed in on this browser, if anyone. */
  getUser(): Promise<AuthUser | null>
  /** Calls the listener when someone signs in or out. Returns a stop function. */
  onUserChange(listener: (user: AuthUser | null) => void): () => void
  /** Emails a link that signs in whoever opens it. Resolves to an error message, or null. */
  sendMagicLink(email: string, redirectTo: string): Promise<string | null>
  /** Signs out of this browser only, not other devices. */
  signOut(): Promise<void>
}

function toAuthUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null
  return { id: user.id, email: user.email ?? '' }
}

/** What the account service says went wrong when sending a link. */
type SignInError = {
  name?: string
  code?: string
  status?: number
  message: string
}

/** Turns an error from the account service into words for the person. */
export function describeSignInError(error: SignInError): string {
  if (
    error.name === 'AuthRetryableFetchError' ||
    error.message === 'Failed to fetch'
  ) {
    return 'Could not reach the sign-in service. Check your connection and try again.'
  }
  if (
    error.status === 429 ||
    error.code === 'over_email_send_rate_limit' ||
    error.code === 'over_request_rate_limit'
  ) {
    return 'Too many sign-in emails were sent. Wait a little, then try again.'
  }
  if (error.code === 'email_address_invalid') {
    return 'That email address does not look right.'
  }
  return error.message
}

export function createSupabaseAuthBackend(client: SupabaseClient): AuthBackend {
  return {
    async getUser() {
      // This also finishes signing in from a link that was just opened.
      const { data } = await client.auth.getSession()
      return toAuthUser(data.session?.user)
    },

    onUserChange(listener) {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        listener(toAuthUser(session?.user))
      })
      return () => data.subscription.unsubscribe()
    },

    async sendMagicLink(email, redirectTo) {
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: redirectTo },
      })
      return error ? describeSignInError(error) : null
    },

    async signOut() {
      await client.auth.signOut({ scope: 'local' })
    },
  }
}
