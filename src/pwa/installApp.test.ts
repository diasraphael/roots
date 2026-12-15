import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { installApp, listenForInstall, useCanInstallApp } from './installApp'

function installEvent(outcome: 'accepted' | 'dismissed') {
  const event = new Event('beforeinstallprompt', { cancelable: true })
  const prompt = vi.fn().mockResolvedValue(undefined)
  Object.assign(event, { prompt, userChoice: Promise.resolve({ outcome }) })
  return { event, prompt }
}

let stopListening = () => {}
afterEach(() => stopListening())

describe('installing the app', () => {
  it('cannot install until the browser says it can', () => {
    stopListening = listenForInstall()
    const { result } = renderHook(() => useCanInstallApp())
    expect(result.current).toBe(false)
  })

  it('can install once the browser says so, and keeps its own bar away', () => {
    stopListening = listenForInstall()
    const { result } = renderHook(() => useCanInstallApp())
    const { event } = installEvent('accepted')

    act(() => {
      window.dispatchEvent(event)
    })

    expect(result.current).toBe(true)
    expect(event.defaultPrevented).toBe(true)
  })

  it('opens the browser dialog and reports that the app was added', async () => {
    stopListening = listenForInstall()
    const { result } = renderHook(() => useCanInstallApp())
    const { event, prompt } = installEvent('accepted')
    act(() => {
      window.dispatchEvent(event)
    })

    let added = false
    await act(async () => {
      added = await installApp()
    })

    expect(prompt).toHaveBeenCalledOnce()
    expect(added).toBe(true)
    expect(result.current).toBe(false)
  })

  it('reports a declined install', async () => {
    stopListening = listenForInstall()
    const { event } = installEvent('dismissed')
    act(() => {
      window.dispatchEvent(event)
    })

    let added = true
    await act(async () => {
      added = await installApp()
    })

    expect(added).toBe(false)
  })

  it('does nothing when the browser has not offered an install', async () => {
    stopListening = listenForInstall()
    expect(await installApp()).toBe(false)
  })

  it('stops offering the install once the app is installed', () => {
    stopListening = listenForInstall()
    const { result } = renderHook(() => useCanInstallApp())
    act(() => {
      window.dispatchEvent(installEvent('accepted').event)
    })
    expect(result.current).toBe(true)

    act(() => {
      window.dispatchEvent(new Event('appinstalled'))
    })

    expect(result.current).toBe(false)
  })
})
