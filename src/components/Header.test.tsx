import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import AuthProvider from '@/auth/AuthProvider'
import Header from '@/components/Header'

function renderHeader() {
  render(
    <AuthProvider backend={null}>
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('Header', () => {
  it('links the logo to the home page', () => {
    renderHeader()
    expect(screen.getByRole('link', { name: /roots home/i })).toHaveAttribute(
      'href',
      '/',
    )
  })

  it('has a labelled main navigation with my trees, templates and sign in links', () => {
    renderHeader()
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toContainElement(
      screen.getByRole('link', { name: 'Templates' }),
    )
    expect(screen.getByRole('link', { name: 'My trees' })).toHaveAttribute(
      'href',
      '/trees',
    )
    expect(screen.getByRole('link', { name: 'Templates' })).toHaveAttribute(
      'href',
      '/templates',
    )
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/sign-in',
    )
  })
})
