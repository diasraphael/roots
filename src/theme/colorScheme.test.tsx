import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ThemeToggle from '@/components/ThemeToggle'
import { getColorScheme } from './colorScheme'

function setSystemScheme(scheme: 'light' | 'dark') {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('dark') ? scheme === 'dark' : scheme === 'light',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  )
}

function getMeta() {
  return document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')!
}

describe('color scheme', () => {
  beforeEach(() => {
    localStorage.clear()
    const meta = document.createElement('meta')
    meta.name = 'color-scheme'
    meta.content = 'light dark'
    document.head.append(meta)
  })

  afterEach(() => {
    getMeta().remove()
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((tag) => tag.remove())
    vi.unstubAllGlobals()
    document.documentElement.classList.remove('theme-fading')
  })

  it('follows the system until a choice is made', () => {
    setSystemScheme('dark')
    expect(getColorScheme()).toBe('dark')
    setSystemScheme('light')
    expect(getColorScheme()).toBe('light')
  })

  it('switches to the other scheme and keeps the choice', async () => {
    setSystemScheme('dark')
    const user = userEvent.setup()
    render(<ThemeToggle />)

    await user.click(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    )

    expect(getMeta().content).toBe('light')
    expect(localStorage.getItem('color-scheme')).toBe('light')
    expect(
      screen.getByRole('button', { name: 'Switch to dark theme' }),
    ).toBeInTheDocument()
  })

  it('lets the colors fade to the other scheme, for someone who allows motion', async () => {
    // In this fake, "reduce" only matches while the system is light.
    setSystemScheme('dark')
    const user = userEvent.setup()
    render(<ThemeToggle />)

    await user.click(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    )

    const page = document.documentElement
    expect(page).toHaveClass('theme-fading')
    await waitFor(() => expect(page).not.toHaveClass('theme-fading'))
  })

  it('follows the system again when switching back to what it uses', async () => {
    setSystemScheme('dark')
    const user = userEvent.setup()
    render(<ThemeToggle />)

    await user.click(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Switch to dark theme' }),
    )

    expect(getMeta().content).toBe('light dark')
    expect(localStorage.getItem('color-scheme')).toBeNull()
  })

  it('colors the browser bars to match what is shown', async () => {
    setSystemScheme('dark')
    const user = userEvent.setup()
    render(<ThemeToggle />)
    const themeColors = () =>
      [...document.querySelectorAll('meta[name="theme-color"]')].map((tag) =>
        tag.getAttribute('content'),
      )

    expect(themeColors()).toEqual(['#070b1e'])
    await user.click(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    )
    expect(themeColors()).toEqual(['#fbfaf6'])
  })

  it('follows a choice made in another tab', () => {
    setSystemScheme('dark')
    render(<ThemeToggle />)
    expect(
      screen.getByRole('button', { name: 'Switch to light theme' }),
    ).toBeInTheDocument()

    act(() => {
      localStorage.setItem('color-scheme', 'light')
      window.dispatchEvent(new StorageEvent('storage', { key: 'color-scheme' }))
    })

    expect(
      screen.getByRole('button', { name: 'Switch to dark theme' }),
    ).toBeInTheDocument()
  })
})
