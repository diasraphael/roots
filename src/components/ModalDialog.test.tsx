import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ModalDialog from './ModalDialog'

afterEach(() => vi.unstubAllGlobals())

function allowMotion(isAllowed: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce') ? !isAllowed : false,
    media: query,
  }))
}

function renderDialog(onClose: () => void) {
  render(
    <ModalDialog labelledBy="title" onClose={onClose}>
      {(close) => (
        <>
          <h2 id="title">Hello</h2>
          <button onClick={close}>Done</button>
        </>
      )}
    </ModalDialog>,
  )
}

describe('ModalDialog', () => {
  it('fades out before it closes, for someone who allows motion', async () => {
    allowMotion(true)
    const onClose = vi.fn()
    renderDialog(onClose)

    await userEvent.click(screen.getByRole('button', { name: 'Done' }))

    expect(screen.getByRole('dialog', { hidden: true })).toHaveAttribute(
      'data-closing',
    )
    expect(onClose).not.toHaveBeenCalled()
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })

  it('closes at once for someone who wants less motion', async () => {
    allowMotion(false)
    const onClose = vi.fn()
    renderDialog(onClose)

    await userEvent.click(screen.getByRole('button', { name: 'Done' }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('fades out on Escape too', async () => {
    allowMotion(true)
    const onClose = vi.fn()
    renderDialog(onClose)

    fireEvent(
      screen.getByRole('dialog', { hidden: true }),
      new Event('cancel', { cancelable: true }),
    )

    expect(screen.getByRole('dialog', { hidden: true })).toHaveAttribute(
      'data-closing',
    )
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })
})
