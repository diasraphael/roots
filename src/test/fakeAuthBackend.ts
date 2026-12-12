import type { AuthBackend, AuthUser } from '@/auth/authBackend'

/** A pretend account service. Tests decide who is signed in, and what happens. */
export type FakeAuthBackend = AuthBackend & {
  sentLinks: { email: string; redirectTo: string }[]
  /** What sending a link answers with. Null means it worked. */
  sendMagicLinkError: string | null
  /** Acts like someone opening the emailed link, or signing out elsewhere. */
  signInAs(user: AuthUser | null): void
}

export function createFakeAuthBackend(
  startingUser: AuthUser | null = null,
): FakeAuthBackend {
  let user = startingUser
  const listeners = new Set<(user: AuthUser | null) => void>()

  const backend: FakeAuthBackend = {
    sentLinks: [],
    sendMagicLinkError: null,
    async getUser() {
      return user
    },
    onUserChange(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async sendMagicLink(email, redirectTo) {
      backend.sentLinks.push({ email, redirectTo })
      return backend.sendMagicLinkError
    },
    async signOut() {
      backend.signInAs(null)
    },
    signInAs(newUser) {
      user = newUser
      listeners.forEach((listener) => listener(newUser))
    },
  }
  return backend
}
