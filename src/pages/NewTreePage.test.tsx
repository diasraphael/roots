import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { routes } from '@/router'

function renderPage() {
  const router = createMemoryRouter(routes, {
    initialEntries: ['/trees/new'],
  })
  render(<RouterProvider router={router} />)
  return router
}

describe('NewTreePage', () => {
  it('renders the form with sensible defaults', () => {
    renderPage()
    expect(
      screen.getByRole('heading', { name: /plant a new tree/i }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/tree name/i)).toHaveValue('My Life Universe')
    expect(screen.getByLabelText(/center label/i)).toHaveValue('Me')
    expect(screen.getByRole('radio', { name: /blank tree/i })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Gold' })).toBeChecked()
  })

  it('lets the user choose a start option and glow', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('radio', { name: /from a template/i }))
    await user.click(screen.getByRole('radio', { name: 'Pink' }))
    expect(
      screen.getByRole('radio', { name: /from a template/i }),
    ).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Pink' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Gold' })).not.toBeChecked()
  })

  it('shows errors and blocks submit when required fields are empty', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.clear(screen.getByLabelText(/tree name/i))
    await user.clear(screen.getByLabelText(/center label/i))
    await user.click(screen.getByRole('button', { name: /create tree/i }))
    expect(screen.getByText(/give your tree a name/i)).toBeInTheDocument()
    expect(screen.getByText(/short label for the center/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/tree name/i)).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('confirms when the form is valid', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: /create tree/i }))
    expect(screen.getByRole('status')).toHaveTextContent(/my life universe/i)
  })

  it('closes and cancels back to the landing page', async () => {
    const user = userEvent.setup()
    const router = renderPage()
    expect(screen.getByRole('link', { name: 'Close' })).toHaveAttribute(
      'href',
      '/',
    )
    await user.click(screen.getByRole('link', { name: 'Cancel' }))
    expect(router.state.location.pathname).toBe('/')
  })
})
