import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'
import ComingSoonHint from './ComingSoonHint'

type CanvasIconButtonProps = {
  /** Read by screen readers, and shown as a tooltip. */
  label: string
  icon: ReactNode
  onClick?: () => void
  isDisabled?: boolean
  /** For controls that are drawn but not built yet. They stay disabled. */
  isComingSoon?: boolean
}

const buttonClasses =
  'grid size-8 place-items-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-300'

export default function CanvasIconButton({
  label,
  icon,
  onClick,
  isDisabled = false,
  isComingSoon = false,
}: CanvasIconButtonProps) {
  const button = (
    <button
      type="button"
      aria-label={label}
      title={isComingSoon ? undefined : label}
      disabled={isDisabled || isComingSoon}
      onClick={onClick}
      className={cn(buttonClasses, isComingSoon && 'pointer-events-none')}
    >
      {icon}
    </button>
  )

  return isComingSoon ? (
    <ComingSoonHint label={label} className="inline-flex">
      {button}
    </ComingSoonHint>
  ) : (
    button
  )
}
