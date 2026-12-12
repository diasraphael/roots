import { afterEach, describe, expect, it } from 'vitest'
import { AUTH_STORAGE_KEY, mightBeSignedIn } from './config'

afterEach(() => {
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

describe('mightBeSignedIn', () => {
  it('is false for a browser with no session', () => {
    expect(mightBeSignedIn()).toBe(false)
  })

  it('is true when a session is kept in this browser', () => {
    localStorage.setItem(AUTH_STORAGE_KEY, '{}')

    expect(mightBeSignedIn()).toBe(true)
  })

  it('is true when the page was just opened from an emailed link', () => {
    window.history.replaceState(null, '', '/#access_token=abc&type=magiclink')

    expect(mightBeSignedIn()).toBe(true)
  })
})
