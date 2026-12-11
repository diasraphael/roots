import { useId, type ComponentProps } from 'react'
import { cn } from '@/utils/cn'
import { fieldLabelClasses, fieldMessageClasses } from './styles'

type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string
  /** Helper text shown under the input. Hidden while there is an error. */
  hint?: string
  /** Error text shown under the input. Marks the input as invalid. */
  error?: string
}

const inputBaseClasses =
  'mt-1.5 w-full rounded-xl border bg-white/5 px-3.5 py-2.5 text-sm font-medium text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 sm:py-2 sm:text-[12px]'
const inputNormalBorderClasses = 'border-white/10 focus:border-gold-300/60'
const inputErrorBorderClasses = 'border-rose-400/70'

export default function TextField({
  label,
  hint,
  error,
  className,
  ...inputProps
}: TextFieldProps) {
  const inputId = useId()
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`

  const hasError = Boolean(error)
  const showHint = Boolean(hint) && !hasError

  // Points screen readers at whichever message is currently on screen.
  let describedById: string | undefined
  if (hasError) describedById = errorId
  else if (showHint) describedById = hintId

  const borderClasses = hasError
    ? inputErrorBorderClasses
    : inputNormalBorderClasses

  return (
    <div>
      <label htmlFor={inputId} className={cn('block', fieldLabelClasses)}>
        {label}
      </label>
      <input
        {...inputProps}
        id={inputId}
        aria-invalid={hasError || undefined}
        aria-describedby={describedById}
        className={cn(inputBaseClasses, borderClasses, className)}
      />
      {showHint && (
        <p id={hintId} className={cn(fieldMessageClasses, 'text-slate-400')}>
          {hint}
        </p>
      )}
      {hasError && (
        <p
          id={errorId}
          role="alert"
          className={cn(fieldMessageClasses, 'text-rose-300')}
        >
          {error}
        </p>
      )}
    </div>
  )
}
