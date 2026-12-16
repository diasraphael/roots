import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/auth/AuthContext'
import { MIN_PASSWORD_LENGTH } from '@/auth/password'
import Button from '@/components/Button'
import Eyebrow from '@/components/Eyebrow'
import TextField from '@/components/forms/TextField'

/** An error to show under one of the boxes. */
type Problem = { field: 'email' | 'password'; message: string }

/** Which form is showing: the usual one, making an account, or an emailed link. */
type View = 'signIn' | 'create' | 'link'

const EMAIL_PROBLEM = 'Enter the email address you want to sign in with.'
const PASSWORD_TOO_SHORT = `Choose a password of at least ${MIN_PASSWORD_LENGTH} characters.`

export default function SignInPage() {
  const { status, user } = useAuth()

  return (
    <section className="mx-auto w-full max-w-md flex-1 px-6 py-10">
      <Eyebrow>Account</Eyebrow>

      {status === 'unavailable' ? (
        <>
          <h1 className={headingClasses}>Sign-in is not available yet</h1>
          <p className={introClasses}>
            Your trees are saved in this browser for now.
          </p>
          <Button to="/trees" className="mt-8">
            My trees
          </Button>
        </>
      ) : status === 'signedIn' && user ? (
        <SignedIn email={user.email} />
      ) : (
        <SignedOut />
      )}
    </section>
  )
}

const headingClasses = 'mt-3 font-serif text-3xl font-semibold text-ink'
const introClasses = 'mt-2 text-sm text-slate-300/80'
const textButtonClasses =
  'underline hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

/** A small button that reads as text, for the ways to change form. */
function TextButton({
  onClick,
  children,
}: {
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" onClick={onClick} className={textButtonClasses}>
      {children}
    </button>
  )
}

function SignedOut() {
  const { sendMagicLink, signInWithPassword, signUp } = useAuth()
  const [view, setView] = useState<View>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // What went wrong, and which box it is about.
  const [problem, setProblem] = useState<Problem | undefined>()
  const [isBusy, setIsBusy] = useState(false)
  // Set once an email has been sent, and what it was for.
  const [sent, setSent] = useState<{
    to: string
    reason: 'link' | 'confirm'
  } | null>(null)

  function showView(newView: View) {
    setView(newView)
    setProblem(undefined)
    setPassword('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isBusy) return

    const address = email.trim()
    if (!address.includes('@')) {
      setProblem({ field: 'email', message: EMAIL_PROBLEM })
      return
    }
    if (view === 'signIn' && password === '') {
      setProblem({ field: 'password', message: 'Enter your password.' })
      return
    }
    if (view === 'create' && password.length < MIN_PASSWORD_LENGTH) {
      setProblem({ field: 'password', message: PASSWORD_TOO_SHORT })
      return
    }

    setProblem(undefined)
    setIsBusy(true)
    if (view === 'signIn') {
      // Signing in changes the page by itself, so only a failure shows.
      const errorMessage = await signInWithPassword(address, password)
      if (errorMessage) setProblem({ field: 'password', message: errorMessage })
    } else if (view === 'create') {
      const result = await signUp(address, password)
      if (result.error) setProblem({ field: 'email', message: result.error })
      else if (result.needsEmailConfirmation) {
        setSent({ to: address, reason: 'confirm' })
      }
    } else {
      const errorMessage = await sendMagicLink(address)
      if (errorMessage) setProblem({ field: 'email', message: errorMessage })
      else setSent({ to: address, reason: 'link' })
    }
    setIsBusy(false)
  }

  if (sent) {
    return (
      <div className="fade-in-quick">
        <h1 className={headingClasses}>Check your email</h1>
        <p role="status" className={introClasses}>
          {sent.reason === 'confirm' ? (
            <>
              We sent a link to <strong className="text-ink">{sent.to}</strong>{' '}
              to confirm your email. Open it, then sign in with your password.
            </>
          ) : (
            <>
              We sent a sign-in link to{' '}
              <strong className="text-ink">{sent.to}</strong>. Open it in the
              browser you want to sign in on. You can close this page.
            </>
          )}
        </p>
        <Button
          variant="secondary"
          className="mt-8"
          onClick={() => {
            setSent(null)
            showView('signIn')
          }}
        >
          Back to sign in
        </Button>
      </div>
    )
  }

  const heading = {
    signIn: 'Sign in',
    create: 'Create your account',
    link: 'Sign in with a link',
  }[view]
  const intro = {
    signIn:
      'Sign in to keep your trees in your account and open them from any browser.',
    create: 'An account keeps your trees safe and opens them on any browser.',
    link: 'We email you a link that signs you in, so there is no password to remember.',
  }[view]
  const submitLabel = {
    signIn: 'Sign in',
    create: 'Create account',
    link: 'Email me a link',
  }[view]
  const busyLabel = view === 'link' ? 'Sending…' : 'Please wait…'

  return (
    // Keyed by the form, so each one fades in as it is switched to.
    <div key={view} className="fade-in-quick">
      <h1 className={headingClasses}>{heading}</h1>
      <p className={introClasses}>{intro}</p>
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          error={problem?.field === 'email' ? problem.message : undefined}
          onChange={(event) => setEmail(event.target.value)}
        />
        {view !== 'link' && (
          <TextField
            label="Password"
            type="password"
            autoComplete={
              view === 'create' ? 'new-password' : 'current-password'
            }
            hint={
              view === 'create'
                ? `At least ${MIN_PASSWORD_LENGTH} characters.`
                : undefined
            }
            value={password}
            error={problem?.field === 'password' ? problem.message : undefined}
            onChange={(event) => setPassword(event.target.value)}
          />
        )}
        <Button type="submit" disabled={isBusy}>
          {isBusy ? busyLabel : submitLabel}
        </Button>
      </form>

      <p className="mt-6 text-xs text-slate-400">
        {view === 'signIn' && (
          <>
            New here?{' '}
            <TextButton onClick={() => showView('create')}>
              Create an account
            </TextButton>
            . Forgot your password?{' '}
            <TextButton onClick={() => showView('link')}>
              Email me a link
            </TextButton>{' '}
            to sign in, then set a new password.
          </>
        )}
        {view === 'create' && (
          <>
            Already have an account?{' '}
            <TextButton onClick={() => showView('signIn')}>Sign in</TextButton>
          </>
        )}
        {view === 'link' && (
          <>
            Remember your password?{' '}
            <TextButton onClick={() => showView('signIn')}>Sign in</TextButton>
          </>
        )}
      </p>
      <p className="mt-3 text-xs text-slate-400">
        Without an account, trees stay in this browser.{' '}
        <Link to="/trees" className="underline hover:text-ink">
          Go to my trees
        </Link>
      </p>
    </div>
  )
}

function SignedIn({ email }: { email: string }) {
  const { signOut, setPassword } = useAuth()
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [isSaved, setIsSaved] = useState(false)
  const [isBusy, setIsBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isBusy) return

    setIsSaved(false)
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(PASSWORD_TOO_SHORT)
      return
    }

    setError(undefined)
    setIsBusy(true)
    const errorMessage = await setPassword(newPassword)
    setIsBusy(false)

    if (errorMessage) setError(errorMessage)
    else {
      setNewPassword('')
      setIsSaved(true)
    }
  }

  return (
    <>
      <h1 className={headingClasses}>You are signed in</h1>
      <p className={introClasses}>
        Signed in as <strong className="text-ink">{email}</strong>. Your trees
        are saved to your account, so you can open them from any browser.
      </p>
      <div className="mt-8 flex gap-3">
        <Button to="/trees">My trees</Button>
        <Button variant="secondary" onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>

      <h2 className="mt-12 font-serif text-xl font-semibold text-ink">
        Password
      </h2>
      <p className={introClasses}>
        Set a password, or change it, to sign in with your email and password
        next time.
      </p>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          value={newPassword}
          error={error}
          onChange={(event) => {
            setNewPassword(event.target.value)
            setIsSaved(false)
          }}
        />
        <Button type="submit" variant="secondary" disabled={isBusy}>
          {isBusy ? 'Saving…' : 'Save password'}
        </Button>
        {isSaved && (
          <p role="status" className="drop-in text-xs text-slate-300/80">
            Password saved.
          </p>
        )}
      </form>
    </>
  )
}
