import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { createSupabaseAuthBackend, describeSignInError } from './authBackend'

type AuthChangeListener = (event: string, session: unknown) => void

/** The few parts of the Supabase client the account service uses. */
function createFakeClient() {
  let authListener: AuthChangeListener = () => {}
  const unsubscribe = vi.fn()
  const auth = {
    getSession: vi.fn(async () => ({
      data: { session: { user: { id: 'ada-id', email: 'ada@example.com' } } },
    })),
    onAuthStateChange: vi.fn((listener: AuthChangeListener) => {
      authListener = listener
      return { data: { subscription: { unsubscribe } } }
    }),
    signInWithOtp: vi.fn(
      async (): Promise<{ error: { message: string } | null }> => ({
        error: null,
      }),
    ),
    signInWithPassword: vi.fn(
      async (): Promise<{
        error: { message: string; code?: string } | null
      }> => ({
        error: null,
      }),
    ),
    signUp: vi.fn(
      async (): Promise<{
        data: { user: unknown; session: unknown }
        error: { message: string; code?: string } | null
      }> => ({
        data: { user: { identities: [{}] }, session: { user: {} } },
        error: null,
      }),
    ),
    updateUser: vi.fn(
      async (): Promise<{
        error: { message: string; code?: string } | null
      }> => ({
        error: null,
      }),
    ),
    signOut: vi.fn(async () => ({ error: null })),
  }
  return {
    auth,
    unsubscribe,
    hear: (event: string, session: unknown) => authListener(event, session),
    client: { auth } as unknown as SupabaseClient,
  }
}

describe('Supabase auth backend', () => {
  it('knows who is signed in', async () => {
    const { client } = createFakeClient()

    expect(await createSupabaseAuthBackend(client).getUser()).toEqual({
      id: 'ada-id',
      email: 'ada@example.com',
    })
  })

  it('knows when nobody is signed in', async () => {
    const fake = createFakeClient()
    fake.auth.getSession.mockResolvedValue({ data: { session: null } } as never)

    expect(await createSupabaseAuthBackend(fake.client).getUser()).toBeNull()
  })

  it('tells listeners when someone signs in or out, until they stop', () => {
    const fake = createFakeClient()
    const listener = vi.fn()
    const stop = createSupabaseAuthBackend(fake.client).onUserChange(listener)

    fake.hear('SIGNED_IN', { user: { id: 'u', email: 'u@example.com' } })
    fake.hear('SIGNED_OUT', null)

    expect(listener).toHaveBeenNthCalledWith(1, {
      id: 'u',
      email: 'u@example.com',
    })
    expect(listener).toHaveBeenNthCalledWith(2, null)

    stop()
    expect(fake.unsubscribe).toHaveBeenCalled()
  })

  it('sends a link that brings you back to the given address', async () => {
    const fake = createFakeClient()

    const error = await createSupabaseAuthBackend(fake.client).sendMagicLink(
      'ada@example.com',
      'https://x.test/roots/trees',
    )

    expect(error).toBeNull()
    expect(fake.auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'ada@example.com',
      options: { emailRedirectTo: 'https://x.test/roots/trees' },
    })
  })

  it('turns a failure to send into words', async () => {
    const fake = createFakeClient()
    fake.auth.signInWithOtp.mockResolvedValue({
      error: { message: 'Failed to fetch' },
    })

    const error = await createSupabaseAuthBackend(fake.client).sendMagicLink(
      'ada@example.com',
      'https://x.test/',
    )

    expect(error).toMatch(/check your connection/i)
  })

  it('signs in with a password', async () => {
    const fake = createFakeClient()

    const error = await createSupabaseAuthBackend(
      fake.client,
    ).signInWithPassword('ada@example.com', 'correct horse')

    expect(error).toBeNull()
    expect(fake.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'correct horse',
    })
  })

  it('says so when the email or password is not right', async () => {
    const fake = createFakeClient()
    fake.auth.signInWithPassword.mockResolvedValue({
      error: {
        code: 'invalid_credentials',
        message: 'Invalid login credentials',
      },
    })

    const error = await createSupabaseAuthBackend(
      fake.client,
    ).signInWithPassword('ada@example.com', 'wrong')

    expect(error).toBe('The email or password is not right.')
  })

  it('makes an account that is signed in at once', async () => {
    const fake = createFakeClient()

    const result = await createSupabaseAuthBackend(fake.client).signUp(
      'ada@example.com',
      'correct horse',
      'https://x.test/roots/trees',
    )

    expect(result).toEqual({ error: null, needsEmailConfirmation: false })
    expect(fake.auth.signUp).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'correct horse',
      options: { emailRedirectTo: 'https://x.test/roots/trees' },
    })
  })

  it('knows when a new account must confirm its email first', async () => {
    const fake = createFakeClient()
    fake.auth.signUp.mockResolvedValue({
      data: { user: { identities: [{}] }, session: null },
      error: null,
    })

    const result = await createSupabaseAuthBackend(fake.client).signUp(
      'ada@example.com',
      'correct horse',
      'https://x.test/',
    )

    expect(result).toEqual({ error: null, needsEmailConfirmation: true })
  })

  it('says so when the email already has an account', async () => {
    const fake = createFakeClient()
    // With email confirmation on, the service answers with a person who has
    // no identities instead of an error.
    fake.auth.signUp.mockResolvedValue({
      data: { user: { identities: [] }, session: null },
      error: null,
    })

    const result = await createSupabaseAuthBackend(fake.client).signUp(
      'ada@example.com',
      'correct horse',
      'https://x.test/',
    )

    expect(result.error).toMatch(/already an account/i)
    expect(result.needsEmailConfirmation).toBe(false)
  })

  it('turns a failed sign-up into words', async () => {
    const fake = createFakeClient()
    fake.auth.signUp.mockResolvedValue({
      data: { user: null, session: null },
      error: { code: 'weak_password', message: 'x' },
    })

    const result = await createSupabaseAuthBackend(fake.client).signUp(
      'ada@example.com',
      'password',
      'https://x.test/',
    )

    expect(result.error).toMatch(/too easy to guess/i)
  })

  it('sets the password of whoever is signed in', async () => {
    const fake = createFakeClient()

    const error = await createSupabaseAuthBackend(fake.client).setPassword(
      'long enough now',
    )

    expect(error).toBeNull()
    expect(fake.auth.updateUser).toHaveBeenCalledWith({
      password: 'long enough now',
    })
  })

  it('signs out of this browser only', async () => {
    const fake = createFakeClient()

    await createSupabaseAuthBackend(fake.client).signOut()

    expect(fake.auth.signOut).toHaveBeenCalledWith({ scope: 'local' })
  })
})

describe('describeSignInError', () => {
  it('explains a lost connection', () => {
    expect(describeSignInError({ message: 'Failed to fetch' })).toMatch(
      /check your connection/i,
    )
    expect(
      describeSignInError({
        name: 'AuthRetryableFetchError',
        message: 'anything',
      }),
    ).toMatch(/check your connection/i)
  })

  it('explains too many emails', () => {
    expect(
      describeSignInError({
        code: 'over_email_send_rate_limit',
        message: 'email rate limit exceeded',
      }),
    ).toMatch(/too many/i)
    expect(describeSignInError({ status: 429, message: 'x' })).toMatch(
      /too many/i,
    )
  })

  it('explains a bad address', () => {
    expect(
      describeSignInError({ code: 'email_address_invalid', message: 'x' }),
    ).toMatch(/does not look right/i)
  })

  it('explains the sign-in problems that have their own words', () => {
    expect(
      describeSignInError({ code: 'invalid_credentials', message: 'x' }),
    ).toMatch(/not right/i)
    expect(
      describeSignInError({ code: 'email_not_confirmed', message: 'x' }),
    ).toMatch(/confirm your email/i)
    expect(
      describeSignInError({ code: 'user_already_exists', message: 'x' }),
    ).toMatch(/already an account/i)
    expect(
      describeSignInError({ code: 'same_password', message: 'x' }),
    ).toMatch(/different/i)
  })

  it('passes on anything else as it is', () => {
    expect(describeSignInError({ message: 'Something odd' })).toBe(
      'Something odd',
    )
  })
})
