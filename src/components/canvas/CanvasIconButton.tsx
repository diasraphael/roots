import type { ReactNode } from 'react'

type CanvasIconButtonProps = {
  /** Read by screen readers, and shown as a tooltip. */
  label: string
  icon: ReactNode
  onClick?: () => void
  isDisabled?: boolean
}

const buttonClasses =
  'grid size-8 place-items-center rounded-lg text-slate-300 hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-300'

export default function CanvasIconButton({
  label,
  icon,
  onClick,
  isDisabled = false,
}: CanvasIconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={isDisabled}
      onClick={onClick}
      className={buttonClasses}
    >
      {icon}
    </button>
  )
}
