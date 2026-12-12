import type { Ref } from 'react'
import { Trash2 } from 'lucide-react'
import { cn } from '@/utils/cn'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'

type RemoveButtonProps = {
  label: string
  onClick: () => void
  ref?: Ref<HTMLButtonElement>
}

/** The button that starts the question. */
export function RemoveButton({ label, onClick, ref }: RemoveButtonProps) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className={cn(
        'pressable inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-200 sm:py-2 sm:text-[11px]',
        focusRing,
      )}
    >
      <Trash2 className="size-3.5" aria-hidden />
      {label}
    </button>
  )
}

type RemoveQuestionProps = {
  /** Names the question for screen readers. */
  label: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Asks once more before something is removed for good. The safe answer has
 * the focus, so a stray Enter keeps it, and Escape means "never mind".
 */
export function RemoveQuestion({
  label,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: RemoveQuestionProps) {
  return (
    <div
      role="group"
      aria-label={label}
      onKeyDown={(event) => event.key === 'Escape' && onCancel()}
      className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3"
    >
      <p className="min-w-0 flex-1 text-sm text-slate-200">{message}</p>
      <button
        type="button"
        onClick={onConfirm}
        className={cn(
          'pressable rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-400',
          focusRing,
        )}
      >
        {confirmLabel}
      </button>
      <button
        type="button"
        autoFocus
        onClick={onCancel}
        className={cn(
          'pressable rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10',
          focusRing,
        )}
      >
        Keep
      </button>
    </div>
  )
}
