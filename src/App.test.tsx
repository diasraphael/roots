import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/renderRoute'

const renderAt = renderRoute

describe('routing', () => {
  it('renders the landing page at /', () => {
    renderAt('/')
    expect(
      screen.getByRole('heading', {
        name: /every thought has a place to grow/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /start your universe/i }),
    ).toHaveAttribute('href', '/trees/new')
    expect(screen.getByRole('link', { name: /sign in/i })).toBeInTheDocument()
  })

  it('renders the not found page for unknown routes', () => {
    renderAt('/does-not-exist')
    expect(
      screen.getByRole('heading', { name: /page not found/i }),
    ).toBeInTheDocument()
  })
})
