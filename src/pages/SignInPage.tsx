import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useAuth } from '@/auth/AuthContext'
import Button from '@/components/Button'
import Eyebrow from '@/components/Eyebrow'
import TextField from '@/components/forms/TextField'

export default function SignInPage() {
  const { status, user, sendMagicLink, signOut } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [isSending, setIsSending] = useState(false)
  // The address the link was sent to, once it has been sent.
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSending) return

    const address = email.trim()
    if (!address.includes('@')) {
      setError('Enter the email address you want to sign in with.')
      return
    }

    setError(undefined)
    setIsSending(true)
    const errorMessage = await sendMagicLink(address)
    setIsSending(false)

    if (errorMessage) setError(errorMessage)
    else setSentTo(address)
  }

  return (
    <section className="mx-auto w-full max-w-md flex-1 px-6 py-10">
      <Eyebrow>Account</Eyebrow>

      {status === 'unavailable' ? (
        <>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-white">
            Sign-in is not available yet
          </h1>
          <p className="mt-2 text-sm text-slate-300/80">
            Your trees are saved in this browser for now.
          </p>
          <Button to="/trees" className="mt-8">
            My trees
          </Button>
        </>
      ) : status === 'signedIn' && user ? (
        <>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-white">
            You are signed in
          </h1>
          <p className="mt-2 text-sm text-slate-300/80">
            Signed in as <strong className="text-white">{user.email}</strong>.
            Your trees are saved to your account, so you can open them from any
            browser.
          </p>
          <div className="mt-8 flex gap-3">
            <Button to="/trees">My trees</Button>
            <Button variant="secondary" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        </>
      ) : sentTo ? (
        <>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-white">
            Check your email
          </h1>
          <p role="status" className="mt-2 text-sm text-slate-300/80">
            We sent a sign-in link to{' '}
            <strong className="text-white">{sentTo}</strong>. Open it in the
            browser you want to sign in on. You can close this page.
          </p>
          <Button
            variant="secondary"
            className="mt-8"
            onClick={() => setSentTo(null)}
          >
            Use a different email
          </Button>
        </>
      ) : (
        <>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-white">
            Sign in
          </h1>
          <p className="mt-2 text-sm text-slate-300/80">
            Sign in to keep your trees in your account and open them from any
            browser. We email you a link, so there is no password. New here? The
            same link makes your account.
          </p>
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              error={error}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Button type="submit" disabled={isSending}>
              {isSending ? 'Sending…' : 'Email me a link'}
            </Button>
          </form>
          <p className="mt-6 text-xs text-slate-400">
            Without an account, trees stay in this browser.{' '}
            <Link to="/trees" className="underline hover:text-white">
              Go to my trees
            </Link>
          </p>
        </>
      )}
    </section>
  )
}
