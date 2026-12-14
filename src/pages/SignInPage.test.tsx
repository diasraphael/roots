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

    await user.click(screen.getByRole('button', { name: 'Email me a link' }))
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

    await user.click(screen.getByRole('button', { name: 'Email me a link' }))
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

    await user.click(screen.getByRole('button', { name: 'Email me a link' }))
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

  describe('with an email and a password', () => {
    async function open(auth = createFakeAuthBackend()) {
      const user = userEvent.setup()
      await renderRoute('/sign-in', createMemoryTreeStorage(), auth)
      return { user, auth }
    }

    it('asks for an email and a password, not a link, at first', async () => {
      await open()

      expect(screen.getByLabelText('Email')).toBeInTheDocument()
      expect(screen.getByLabelText('Password')).toHaveAttribute(
        'type',
        'password',
      )
      expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
      expect(
        screen.queryByRole('button', { name: 'Email me a link' }),
      ).toBeInTheDocument()
    })

    it('signs in with the right email and password', async () => {
      const auth = createFakeAuthBackend()
      auth.accounts.set('ada@example.com', 'correct horse')
      const { user } = await open(auth)

      await user.type(screen.getByLabelText('Email'), 'ada@example.com')
      await user.type(screen.getByLabelText('Password'), 'correct horse')
      await user.click(screen.getByRole('button', { name: 'Sign in' }))

      expect(
        await screen.findByRole('heading', { name: 'You are signed in' }),
      ).toBeInTheDocument()
      expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    })

    it('says so when the password is wrong, and keeps the email', async () => {
      const auth = createFakeAuthBackend()
      auth.accounts.set('ada@example.com', 'correct horse')
      const { user } = await open(auth)

      await user.type(screen.getByLabelText('Email'), 'ada@example.com')
      await user.type(screen.getByLabelText('Password'), 'wrong')
      await user.click(screen.getByRole('button', { name: 'Sign in' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'The email or password is not right.',
      )
      expect(screen.getByLabelText('Email')).toHaveValue('ada@example.com')
      expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
    })

    it('asks for what is missing before trying', async () => {
      const { user } = await open()

      await user.click(screen.getByRole('button', { name: 'Sign in' }))
      expect(screen.getByRole('alert')).toHaveTextContent(/email address/i)

      await user.type(screen.getByLabelText('Email'), 'ada@example.com')
      await user.click(screen.getByRole('button', { name: 'Sign in' }))
      expect(screen.getByRole('alert')).toHaveTextContent(
        /enter your password/i,
      )
    })

    it('makes an account and signs in', async () => {
      const { user, auth } = await open()

      await user.click(
        screen.getByRole('button', { name: 'Create an account' }),
      )
      expect(
        screen.getByRole('heading', { name: 'Create your account' }),
      ).toBeInTheDocument()
      await user.type(screen.getByLabelText('Email'), 'ada@example.com')
      await user.type(screen.getByLabelText('Password'), 'correct horse')
      await user.click(screen.getByRole('button', { name: 'Create account' }))

      expect(
        await screen.findByRole('heading', { name: 'You are signed in' }),
      ).toBeInTheDocument()
      expect(auth.accounts.get('ada@example.com')).toBe('correct horse')
    })

    it('wants a password of at least 8 characters for a new account', async () => {
      const { user, auth } = await open()

      await user.click(
        screen.getByRole('button', { name: 'Create an account' }),
      )
      await user.type(screen.getByLabelText('Email'), 'ada@example.com')
      await user.type(screen.getByLabelText('Password'), 'short')
      await user.click(screen.getByRole('button', { name: 'Create account' }))

      expect(screen.getByRole('alert')).toHaveTextContent(/at least 8/i)
      expect(auth.accounts.size).toBe(0)
    })

    it('says when the email already has an account', async () => {
      const auth = createFakeAuthBackend()
      auth.accounts.set('ada@example.com', 'correct horse')
      const { user } = await open(auth)

      await user.click(
        screen.getByRole('button', { name: 'Create an account' }),
      )
      await user.type(screen.getByLabelText('Email'), 'ada@example.com')
      await user.type(screen.getByLabelText('Password'), 'another one')
      await user.click(screen.getByRole('button', { name: 'Create account' }))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        /already an account/i,
      )
    })

    it('asks you to confirm the email when the service wants that', async () => {
      const auth = createFakeAuthBackend()
      auth.needsEmailConfirmation = true
      const { user } = await open(auth)

      await user.click(
        screen.getByRole('button', { name: 'Create an account' }),
      )
      await user.type(screen.getByLabelText('Email'), 'ada@example.com')
      await user.type(screen.getByLabelText('Password'), 'correct horse')
      await user.click(screen.getByRole('button', { name: 'Create account' }))

      expect(
        await screen.findByRole('heading', { name: 'Check your email' }),
      ).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent(
        /confirm your email/i,
      )

      await user.click(screen.getByRole('button', { name: 'Back to sign in' }))
      expect(
        screen.getByRole('heading', { name: 'Sign in' }),
      ).toBeInTheDocument()
    })

    it('does not carry a typed password from one form to another', async () => {
      const { user } = await open()

      await user.type(screen.getByLabelText('Password'), 'secret words')
      await user.click(
        screen.getByRole('button', { name: 'Create an account' }),
      )

      expect(screen.getByLabelText('Password')).toHaveValue('')
    })

    it('sets a password once signed in, for next time', async () => {
      const auth = createFakeAuthBackend(aUser)
      const { user } = await open(auth)

      await screen.findByRole('heading', { name: 'You are signed in' })
      await user.type(screen.getByLabelText('New password'), 'short')
      await user.click(screen.getByRole('button', { name: 'Save password' }))
      expect(screen.getByRole('alert')).toHaveTextContent(/at least 8/i)

      await user.clear(screen.getByLabelText('New password'))
      await user.type(screen.getByLabelText('New password'), 'long enough now')
      await user.click(screen.getByRole('button', { name: 'Save password' }))

      expect(await screen.findByRole('status')).toHaveTextContent(
        'Password saved.',
      )
      expect(auth.accounts.get('ada@example.com')).toBe('long enough now')
      expect(screen.getByLabelText('New password')).toHaveValue('')
    })
  })
})
