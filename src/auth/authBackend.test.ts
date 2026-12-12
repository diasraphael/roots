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

  it('passes on anything else as it is', () => {
    expect(describeSignInError({ message: 'Something odd' })).toBe(
      'Something odd',
    )
  })
})
