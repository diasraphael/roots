import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import InstallButton from '@/components/InstallButton'
import { listenForInstall } from '@/pwa/installApp'

let stopListening = () => {}
afterEach(() => stopListening())

describe('InstallButton', () => {
  it('is not shown where the browser cannot install the app', () => {
    stopListening = listenForInstall()
    render(<InstallButton />)
    expect(
      screen.queryByRole('button', { name: 'Install app' }),
    ).not.toBeInTheDocument()
  })

  it('opens the browser install dialog, then goes away', async () => {
    const user = userEvent.setup()
    stopListening = listenForInstall()
    render(<InstallButton />)
    const event = new Event('beforeinstallprompt', { cancelable: true })
    const prompt = vi.fn().mockResolvedValue(undefined)
    Object.assign(event, {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    })
    act(() => {
      window.dispatchEvent(event)
    })

    await user.click(await screen.findByRole('button', { name: 'Install app' }))

    expect(prompt).toHaveBeenCalledOnce()
    expect(
      screen.queryByRole('button', { name: 'Install app' }),
    ).not.toBeInTheDocument()
  })
})
