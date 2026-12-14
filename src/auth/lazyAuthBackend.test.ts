import { describe, expect, it, vi } from 'vitest'
import { createFakeAuthBackend } from '@/test/fakeAuthBackend'
import { createLazyAuthBackend } from './lazyAuthBackend'

const ada = { id: 'ada-id', email: 'ada@example.com' }

function setUp({ mightBeSignedIn = false } = {}) {
  const real = createFakeAuthBackend(ada)
  const load = vi.fn(async () => real)
  const lazy = createLazyAuthBackend({
    load,
    mightBeSignedIn: () => mightBeSignedIn,
  })
  return { real, load, lazy }
}

describe('lazy auth backend', () => {
  it('does not fetch the real service for someone who cannot be signed in', async () => {
    const { load, lazy } = setUp()
    lazy.onUserChange(() => {})

    expect(await lazy.getUser()).toBeNull()
    await lazy.signOut()

    expect(load).not.toHaveBeenCalled()
  })

  it('fetches it to find out who is signed in when a session may exist', async () => {
    const { load, lazy } = setUp({ mightBeSignedIn: true })

    expect(await lazy.getUser()).toEqual(ada)
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('fetches it when asked to send a link, and only once', async () => {
    const { real, load, lazy } = setUp()

    await lazy.sendMagicLink('ada@example.com', 'https://x.test/trees')
    await lazy.sendMagicLink('ada@example.com', 'https://x.test/trees')

    expect(load).toHaveBeenCalledTimes(1)
    expect(real.sentLinks).toHaveLength(2)
  })

  it('fetches it to sign in with a password', async () => {
    const { real, load, lazy } = setUp()
    real.accounts.set('ada@example.com', 'correct horse')

    expect(
      await lazy.signInWithPassword('ada@example.com', 'correct horse'),
    ).toBeNull()
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('fetches it to make an account and to set a password', async () => {
    const { real, load, lazy } = setUp()

    const result = await lazy.signUp(
      'bo@example.com',
      'long enough',
      'https://x.test/',
    )
    expect(result.error).toBeNull()
    expect(await lazy.setPassword('another long one')).toBeNull()

    expect(load).toHaveBeenCalledTimes(1)
    // Making the account signed Bo in, so the new password is Bo's.
    expect(real.accounts.get('bo@example.com')).toBe('another long one')
  })

  it('passes on sign-ins that happen after it was fetched', async () => {
    const { real, lazy } = setUp()
    const listener = vi.fn()
    lazy.onUserChange(listener)
    await lazy.sendMagicLink('ada@example.com', 'https://x.test/trees')

    real.signInAs(ada)

    expect(listener).toHaveBeenCalledWith(ada)
  })

  it('stops passing things on to a listener that left', async () => {
    const { real, lazy } = setUp()
    const listener = vi.fn()
    const stop = lazy.onUserChange(listener)
    await lazy.sendMagicLink('ada@example.com', 'https://x.test/trees')

    stop()
    real.signInAs(ada)

    expect(listener).not.toHaveBeenCalled()
  })

  it('tries again to fetch it after a failure, such as being offline', async () => {
    const real = createFakeAuthBackend()
    const load = vi
      .fn<() => Promise<typeof real>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(real)
    const lazy = createLazyAuthBackend({ load, mightBeSignedIn: () => false })

    await expect(lazy.sendMagicLink('a@b.c', 'x')).rejects.toThrow('offline')
    await expect(lazy.sendMagicLink('a@b.c', 'x')).resolves.toBeNull()

    expect(load).toHaveBeenCalledTimes(2)
  })
})
