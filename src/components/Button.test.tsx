import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import Button from '@/components/Button'

describe('Button', () => {
  it('renders a link when `to` is provided', () => {
    render(
      <MemoryRouter>
        <Button to="/somewhere">Go</Button>
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'Go' })).toHaveAttribute(
      'href',
      '/somewhere',
    )
  })

  it('renders a native button and handles clicks otherwise', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Click me</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Click me' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('applies the chosen variant', () => {
    render(<Button variant="secondary">Secondary</Button>)
    expect(screen.getByRole('button')).toHaveClass('bg-white/5')
  })
})
