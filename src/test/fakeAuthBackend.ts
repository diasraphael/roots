import type { AuthBackend, AuthUser, SignUpResult } from '@/auth/authBackend'

/** A pretend account service. Tests decide who is signed in, and what happens. */
export type FakeAuthBackend = AuthBackend & {
  sentLinks: { email: string; redirectTo: string }[]
  /** What sending a link answers with. Null means it worked. */
  sendMagicLinkError: string | null
  /** The accounts that exist, by email, with their passwords. */
  accounts: Map<string, string>
  /** When true, a new account must confirm its email before signing in. */
  needsEmailConfirmation: boolean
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
    accounts: new Map(),
    needsEmailConfirmation: false,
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
    async signInWithPassword(email, password) {
      if (backend.accounts.get(email) !== password) {
        return 'The email or password is not right.'
      }
      backend.signInAs({ id: `id-${email}`, email })
      return null
    },
    async signUp(email, password): Promise<SignUpResult> {
      if (backend.accounts.has(email)) {
        return {
          error:
            'There is already an account with that email. Sign in instead.',
          needsEmailConfirmation: false,
        }
      }
      backend.accounts.set(email, password)
      if (backend.needsEmailConfirmation) {
        return { error: null, needsEmailConfirmation: true }
      }
      backend.signInAs({ id: `id-${email}`, email })
      return { error: null, needsEmailConfirmation: false }
    },
    async setPassword(password) {
      if (!user) return 'Nobody is signed in.'
      backend.accounts.set(user.email, password)
      return null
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
