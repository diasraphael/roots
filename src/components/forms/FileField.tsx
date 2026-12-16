import { useId } from 'react'
import { cn } from '@/utils/cn'
import { fieldLabelClasses, fieldMessageClasses } from './styles'

type FileFieldProps = {
  label: string
  /** File types the picker offers, like ".json". */
  accept: string
  hint?: string
  error?: string
  /** Called with the chosen file, or null if the choice was cleared. */
  onFileChange: (file: File | null) => void
}

const inputClasses =
  'mt-1.5 block w-full rounded-xl border border-ink/10 bg-ink/5 text-xs text-slate-300 file:mr-3 file:cursor-pointer file:border-0 file:bg-ink/10 file:px-3.5 file:py-2.5 file:text-xs file:font-semibold file:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

export default function FileField({
  label,
  accept,
  hint,
  error,
  onFileChange,
}: FileFieldProps) {
  const inputId = useId()
  const messageId = `${inputId}-message`
  const hasError = Boolean(error)

  return (
    <div>
      <label htmlFor={inputId} className={cn('block', fieldLabelClasses)}>
        {label}
      </label>
      <input
        id={inputId}
        type="file"
        accept={accept}
        onChange={(event) => onFileChange(event.target.files?.[0] ?? null)}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError || hint ? messageId : undefined}
        className={cn(inputClasses, hasError && 'border-rose-400/70')}
      />
      {(hasError || hint) && (
        <p
          // Keyed, so an error slides in rather than replacing the hint in place.
          key={hasError ? 'error' : 'hint'}
          id={messageId}
          role={hasError ? 'alert' : undefined}
          className={cn(
            fieldMessageClasses,
            hasError ? 'drop-in text-rose-300' : 'text-slate-400',
          )}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  )
}
