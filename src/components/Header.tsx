import { Link } from 'react-router'
import Button from '@/components/Button'
import InstallButton from '@/components/InstallButton'
import Logo from '@/components/Logo'
import ThemeToggle from '@/components/ThemeToggle'
import { useAuth } from '@/auth/AuthContext'

export default function Header() {
  const { status } = useAuth()

  return (
    <header className="flex items-center justify-between px-6 py-5 sm:px-10">
      <Logo />
      <nav
        className="flex items-center gap-3 whitespace-nowrap sm:gap-5"
        aria-label="Main"
      >
        <Link
          to="/trees"
          className="text-xs text-slate-400 sm:text-[11px] transition-colors hover:text-ink"
        >
          My trees
        </Link>
        <Link
          to="/templates"
          className="text-xs text-slate-400 sm:text-[11px] transition-colors hover:text-ink"
        >
          Templates
        </Link>
        <InstallButton />
        <ThemeToggle />
        <Button to="/sign-in" variant="secondary" className="px-5">
          {status === 'signedIn' ? 'Account' : 'Sign in'}
        </Button>
      </nav>
    </header>
  )
}
