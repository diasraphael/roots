import { Link } from 'react-router'

function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      {/* A tree: a trunk with roots, and branches that end in thoughts. */}
      <path d="M12 21V9M12 16l-5-4.5M12 13l5-4.5M9.5 22l2.5-1 2.5 1" />
      <circle cx="12" cy="5.5" r="2.5" />
      <circle cx="6" cy="10.5" r="2" />
      <circle cx="18" cy="7.5" r="2" />
    </svg>
  )
}

export default function Logo() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-3 text-accent"
      aria-label="roots home"
    >
      <LogoMark className="size-[18px]" />
      <span className="font-serif text-sm font-semibold tracking-[0.3em] text-ink">
        ROOTS
      </span>
    </Link>
  )
}
