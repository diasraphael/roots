import type { ReactNode } from 'react'

type ComingSoonHintProps = {
  /** What the control is called, like "Zoom in". */
  label: string
  /** The disabled control. It must ignore the pointer (`pointer-events-none`). */
  children: ReactNode
  /** How the wrapper sits in its row, like "inline-flex" or "hidden md:flex". */
  className?: string
}

/**
 * Shows a "coming soon" note when you hover a disabled control.
 * Browsers often skip the tooltip on a disabled button itself, so the note
 * sits on this wrapper, which the pointer reaches instead.
 */
export default function ComingSoonHint({
  label,
  children,
  className,
}: ComingSoonHintProps) {
  return (
    <span title={`${label} (coming soon)`} className={className}>
      {children}
    </span>
  )
}
