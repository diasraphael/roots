import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import Dropdown, { type DropdownOption } from './Dropdown'

const options: DropdownOption<string>[] = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
  { value: 'three', label: 'Three' },
]

/** A dropdown that remembers its choice, like a real form would. */
function Example({
  onChange = () => {},
}: {
  onChange?: (value: string) => void
}) {
  const [value, setValue] = useState('one')
  return (
    <Dropdown
      label="Number"
      value={value}
      options={options}
      onChange={(newValue) => {
        setValue(newValue)
        onChange(newValue)
      }}
    />
  )
}

function getButton() {
  return screen.getByRole('combobox', { name: 'Number' })
}

describe('Dropdown', () => {
  it('shows the chosen option and keeps the list closed', () => {
    render(<Example />)

    expect(getButton()).toHaveTextContent('One')
    expect(getButton()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('opens the list on click and marks the chosen option', async () => {
    const user = userEvent.setup()
    render(<Example />)

    await user.click(getButton())

    expect(getButton()).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('option')).toHaveLength(3)
    expect(screen.getByRole('option', { name: 'One' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('option', { name: 'Two' })).toHaveAttribute(
      'aria-selected',
      'false',
    )
  })

  it('chooses an option on click and closes the list', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Example onChange={onChange} />)

    await user.click(getButton())
    await user.click(screen.getByRole('option', { name: 'Three' }))

    expect(onChange).toHaveBeenCalledWith('three')
    expect(getButton()).toHaveTextContent('Three')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(getButton()).toHaveFocus()
  })

  it('works with the keyboard', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Example onChange={onChange} />)

    getButton().focus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('listbox')).toBeInTheDocument()

    await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
    // It stops at the last option instead of going round.
    expect(getButton()).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Three' }).id,
    )

    await user.keyboard('{Home}')
    expect(getButton()).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'One' }).id,
    )

    await user.keyboard('{End}{Enter}')
    expect(onChange).toHaveBeenCalledWith('three')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('closes with Escape without choosing, and tells nobody else about it', async () => {
    const user = userEvent.setup()
    const onOutsideEscape = vi.fn()
    const onChange = vi.fn()
    render(
      <div onKeyDown={(event) => event.key === 'Escape' && onOutsideEscape()}>
        <Example onChange={onChange} />
      </div>,
    )

    await user.click(getButton())
    await user.keyboard('{ArrowDown}{Escape}')

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
    expect(onOutsideEscape).not.toHaveBeenCalled()

    // With the list closed, Escape is left for whatever holds the dropdown.
    await user.keyboard('{Escape}')
    expect(onOutsideEscape).toHaveBeenCalledTimes(1)
  })

  it('closes when you click somewhere else', async () => {
    const user = userEvent.setup()
    render(
      <>
        <p>Elsewhere</p>
        <Example />
      </>,
    )

    await user.click(getButton())
    await user.click(screen.getByText('Elsewhere'))

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('opens on the chosen option, so Enter keeps it', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Example onChange={onChange} />)

    await user.click(getButton())
    await user.click(screen.getByRole('option', { name: 'Two' }))
    await user.keyboard('{Enter}')
    expect(getButton()).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Two' }).id,
    )
  })
})
