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
      <circle cx="12" cy="8" r="5" />
      <path d="M12 13v8M12 17l-3 2.5M12 17l3 2.5" />
    </svg>
  )
}

export default function Logo() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-3 text-gold-300"
      aria-label="roots home"
    >
      <LogoMark className="size-[18px]" />
      <span className="font-serif text-sm font-semibold tracking-[0.3em] text-white">
        ROOTS
      </span>
    </Link>
  )
}
