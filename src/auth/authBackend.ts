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
      return error ? error.message : null
    },

    async signOut() {
      await client.auth.signOut({ scope: 'local' })
    },
  }
}
