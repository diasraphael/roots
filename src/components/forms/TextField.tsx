import { useId, type ComponentProps } from 'react'
import { cn } from '@/utils/cn'

type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string
  hint?: string
  error?: string
}

export default function TextField({
  label,
  hint,
  error,
  className,
  ...inputProps
}: TextFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[11px] font-semibold tracking-[0.14em] text-slate-400 uppercase sm:text-[9px]"
      >
        {label}
      </label>
      <input
        {...inputProps}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'mt-1.5 w-full rounded-xl border bg-white/5 px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 sm:py-2 sm:text-[12px]',
          error
            ? 'border-rose-400/70'
            : 'border-white/10 focus:border-gold-300/60',
          className,
        )}
      />
      {hint && !error && (
        <p id={hintId} className="mt-2 text-xs text-slate-400 sm:text-[10px]">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-2 text-xs text-rose-300 sm:text-[10px]"
        >
          {error}
        </p>
      )}
    </div>
  )
}
