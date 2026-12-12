import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Starfield from '@/components/Starfield'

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

describe('Starfield', () => {
  beforeEach(() => setSystemScheme('dark'))
  afterEach(() => vi.unstubAllGlobals())

  it('is not drawn in the light theme', () => {
    setSystemScheme('light')
    const { container } = render(<Starfield />)
    expect(container).toBeEmptyDOMElement()
  })

  it('is hidden from assistive technology and ignores pointer events', () => {
    const { container } = render(<Starfield />)
    const root = container.firstElementChild
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root).toHaveClass('pointer-events-none')
  })

  it('renders twinkling stars, static stars and shooting stars', () => {
    const { container } = render(<Starfield />)
    const twinkling = container.querySelectorAll('.star-twinkle')
    const shooting = container.querySelectorAll('.shooting-star')
    const all = container.firstElementChild!.children

    expect(twinkling.length).toBeGreaterThan(0)
    // Some stars must stay static so the sky doesn't pulse uniformly.
    expect(all.length - shooting.length).toBeGreaterThan(twinkling.length)
    expect(shooting.length).toBeGreaterThan(0)
  })

  it('gives each twinkling star its own timing', () => {
    const { container } = render(<Starfield />)
    const durations = new Set(
      [...container.querySelectorAll<HTMLElement>('.star-twinkle')].map(
        (el) => el.style.animationDuration,
      ),
    )
    expect(durations.size).toBeGreaterThan(1)
  })

  it('keeps stars inside the viewport and at a gentle opacity', () => {
    const { container } = render(<Starfield />)
    for (const el of container.querySelectorAll<HTMLElement>('.star-twinkle')) {
      expect(parseFloat(el.style.left)).toBeGreaterThanOrEqual(0)
      expect(parseFloat(el.style.left)).toBeLessThanOrEqual(100)
      expect(parseFloat(el.style.top)).toBeGreaterThanOrEqual(0)
      expect(parseFloat(el.style.top)).toBeLessThanOrEqual(100)
      expect(parseFloat(el.style.opacity)).toBeLessThanOrEqual(0.5)
    }
  })

  it('renders the same sky on every render', () => {
    const first = render(<Starfield />).container.innerHTML
    const second = render(<Starfield />).container.innerHTML
    expect(second).toBe(first)
  })
})
