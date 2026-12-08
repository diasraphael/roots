import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Hero from '@/components/Hero'

const required = {
  eyebrow: 'Small label',
  title: 'Big headline',
  description: 'Supporting copy.',
}

describe('Hero', () => {
  it('renders the required content', () => {
    render(<Hero {...required} />)
    expect(screen.getByText('Small label')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Big headline' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Supporting copy.')).toBeInTheDocument()
  })

  it('renders actions, footnote and visual when provided', () => {
    render(
      <Hero
        {...required}
        actions={<button type="button">Do it</button>}
        footnote="Fine print"
        visual={<div data-testid="visual" />}
      />,
    )
    expect(screen.getByRole('button', { name: 'Do it' })).toBeInTheDocument()
    expect(screen.getByText('Fine print')).toBeInTheDocument()
    expect(screen.getByTestId('visual')).toBeInTheDocument()
  })

  it('omits optional sections when they are not provided', () => {
    render(<Hero {...required} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByTestId('visual')).not.toBeInTheDocument()
    expect(screen.queryByText('Fine print')).not.toBeInTheDocument()
  })
})
