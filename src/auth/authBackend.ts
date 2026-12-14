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
  /** Signs in with an email and password. Resolves to an error message, or null. */
  signInWithPassword(email: string, password: string): Promise<string | null>
  /** Makes an account. It may need the email confirmed before it can sign in. */
  signUp(
    email: string,
    password: string,
    redirectTo: string,
  ): Promise<SignUpResult>
  /** Sets or changes the password of whoever is signed in. Resolves to an error message, or null. */
  setPassword(password: string): Promise<string | null>
  /** Signs out of this browser only, not other devices. */
  signOut(): Promise<void>
}

export type SignUpResult = {
  /** What went wrong, or null when the account was made. */
  error: string | null
  /** True when the person must open an emailed link before they are signed in. */
  needsEmailConfirmation: boolean
}

function toAuthUser(user: User | null | undefined): AuthUser | null {
  if (!user) return null
  return { id: user.id, email: user.email ?? '' }
}

const ALREADY_HAS_ACCOUNT =
  'There is already an account with that email. Sign in instead.'

/** What the account service says went wrong when signing in or making an account. */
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
  if (error.code === 'invalid_credentials') {
    return 'The email or password is not right.'
  }
  if (error.code === 'email_not_confirmed') {
    return 'Confirm your email first: open the link we sent you, then sign in.'
  }
  if (error.code === 'user_already_exists') {
    return ALREADY_HAS_ACCOUNT
  }
  if (error.code === 'weak_password') {
    return 'That password is too easy to guess. Try a longer one.'
  }
  if (error.code === 'same_password') {
    return 'Choose a password that is different from the one you have now.'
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

    async signInWithPassword(email, password) {
      const { error } = await client.auth.signInWithPassword({
        email,
        password,
      })
      return error ? describeSignInError(error) : null
    },

    async signUp(email, password, redirectTo) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: redirectTo },
      })
      if (error) {
        return {
          error: describeSignInError(error),
          needsEmailConfirmation: false,
        }
      }
      // With email confirmation on, an address that already has an account
      // is not an error. It comes back as a person with no identities.
      if (data.user?.identities?.length === 0) {
        return { error: ALREADY_HAS_ACCOUNT, needsEmailConfirmation: false }
      }
      return { error: null, needsEmailConfirmation: data.session === null }
    },

    async setPassword(password) {
      const { error } = await client.auth.updateUser({ password })
      return error ? describeSignInError(error) : null
    },

    async signOut() {
      await client.auth.signOut({ scope: 'local' })
    },
  }
}
