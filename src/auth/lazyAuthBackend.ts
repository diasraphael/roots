import type { AuthBackend, AuthUser } from './authBackend'

type LazyAuthBackendOptions = {
  /** Fetches the real account service. Called at most once when it works. */
  load: () => Promise<AuthBackend>
  /**
   * Whether this browser could already be signed in. When it is not, the
   * real service is left alone until someone asks to sign in.
   */
  mightBeSignedIn: () => boolean
}

/**
 * An account service that fetches the real one only when it is needed, so
 * people who are not signed in do not pay for its code on every visit.
 */
export function createLazyAuthBackend({
  load,
  mightBeSignedIn,
}: LazyAuthBackendOptions): AuthBackend {
  const listeners = new Set<(user: AuthUser | null) => void>()
  let loading: Promise<AuthBackend> | null = null

  /** Fetches the real service, and passes what it hears on to the listeners. */
  function loadBackend(): Promise<AuthBackend> {
    loading ??= load()
      .then((backend) => {
        backend.onUserChange((user) =>
          listeners.forEach((listener) => listener(user)),
        )
        return backend
      })
      .catch((error: unknown) => {
        // Try again next time, for example once back online.
        loading = null
        throw error
      })
    return loading
  }

  return {
    async getUser() {
      if (!loading && !mightBeSignedIn()) return null
      return (await loadBackend()).getUser()
    },

    onUserChange(listener) {
      listeners.add(listener)
      // Hearing about sign-ins needs the real service, but only once there
      // is something to hear about.
      if (loading || mightBeSignedIn()) loadBackend().catch(() => undefined)
      return () => listeners.delete(listener)
    },

    async sendMagicLink(email, redirectTo) {
      return (await loadBackend()).sendMagicLink(email, redirectTo)
    },

    async signInWithPassword(email, password) {
      return (await loadBackend()).signInWithPassword(email, password)
    },

    async signUp(email, password, redirectTo) {
      return (await loadBackend()).signUp(email, password, redirectTo)
    },

    async setPassword(password) {
      return (await loadBackend()).setPassword(password)
    },

    async signOut() {
      if (!loading && !mightBeSignedIn()) return
      await (await loadBackend()).signOut()
    },
  }
}
