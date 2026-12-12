import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createFakeAuthBackend } from '@/test/fakeAuthBackend'
import { createMemoryTreeStorage } from '@/storage/memoryTreeStorage'
import { renderRoute } from '@/test/renderRoute'

const aUser = { id: 'user-1', email: 'ada@example.com' }

describe('sign-in page', () => {
  it('says so when there is no account service', async () => {
    await renderRoute('/sign-in')

    expect(
      screen.getByRole('heading', { name: 'Sign-in is not available yet' }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
  })

  it('emails a link and tells you to check your email', async () => {
    const user = userEvent.setup()
    const auth = createFakeAuthBackend()
    await renderRoute('/sign-in', createMemoryTreeStorage(), auth)

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Email me a link' }))

    expect(
      await screen.findByRole('heading', { name: 'Check your email' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('ada@example.com')
    expect(auth.sentLinks).toHaveLength(1)
    expect(auth.sentLinks[0].email).toBe('ada@example.com')
    // The link brings you back to your trees on this site.
    expect(auth.sentLinks[0].redirectTo).toMatch(/\/trees$/)
  })

  it('asks for an email address before sending anything', async () => {
    const user = userEvent.setup()
    const auth = createFakeAuthBackend()
    await renderRoute('/sign-in', createMemoryTreeStorage(), auth)

    await user.type(screen.getByLabelText('Email'), 'not an email')
    await user.click(screen.getByRole('button', { name: 'Email me a link' }))

    expect(screen.getByRole('alert')).toHaveTextContent(/email address/i)
    expect(auth.sentLinks).toHaveLength(0)
  })

  it('shows why a link could not be sent, and lets you try again', async () => {
    const user = userEvent.setup()
    const auth = createFakeAuthBackend()
    auth.sendMagicLinkError = 'Too many emails. Try again later.'
    await renderRoute('/sign-in', createMemoryTreeStorage(), auth)

    await user.type(screen.getByLabelText('Email'), 'ada@example.com')
    await user.click(screen.getByRole('button', { name: 'Email me a link' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many emails. Try again later.',
    )
    expect(screen.getByLabelText('Email')).toHaveValue('ada@example.com')
    expect(
      screen.getByRole('button', { name: 'Email me a link' }),
    ).toBeEnabled()
  })

  it('shows who is signed in, and signs out', async () => {
    const user = userEvent.setup()
    const auth = createFakeAuthBackend(aUser)
    await renderRoute('/sign-in', createMemoryTreeStorage(), auth)

    expect(
      await screen.findByRole('heading', { name: 'You are signed in' }),
    ).toBeInTheDocument()
    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    // The header offers the account instead of signing in.
    expect(screen.getByRole('link', { name: 'Account' })).toHaveAttribute(
      'href',
      '/sign-in',
    )

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument()
  })

  it('notices when the emailed link signs you in', async () => {
    const auth = createFakeAuthBackend()
    await renderRoute('/sign-in', createMemoryTreeStorage(), auth)
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()

    await act(async () => auth.signInAs(aUser))

    expect(
      screen.getByRole('heading', { name: 'You are signed in' }),
    ).toBeInTheDocument()
  })
})
