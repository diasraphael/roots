import { useId } from 'react'
import { cn } from '@/utils/cn'
import { fieldLabelClasses } from './styles'

export type RadioCardOption = {
  id: string
  title: string
  description: string
  /** A disabled card is shown but cannot be chosen. */
  isDisabled?: boolean
}

type RadioCardsProps = {
  legend: string
  options: RadioCardOption[]
  selectedId: string
  onSelect: (optionId: string) => void
}

const cardClasses =
  'block h-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 transition-colors hover:border-white/20 peer-checked:border-gold-300/60 peer-checked:bg-gold-300/10 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 peer-disabled:hover:border-white/10 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold-300'

/**
 * A group of selectable cards where exactly one can be chosen.
 * Each card wraps a real radio input (visually hidden), so keyboard
 * and screen reader behavior comes from the browser.
 */
export default function RadioCards({
  legend,
  options,
  selectedId,
  onSelect,
}: RadioCardsProps) {
  // Radios with the same name form one group.
  const groupName = useId()

  return (
    <fieldset>
      <legend className={fieldLabelClasses}>{legend}</legend>
      <div className="mt-1.5 grid gap-2.5 sm:grid-cols-3">
        {options.map((option) => (
          <label
            key={option.id}
            className={cn(
              'block',
              option.isDisabled ? 'cursor-not-allowed' : 'cursor-pointer',
            )}
          >
            <input
              type="radio"
              name={groupName}
              value={option.id}
              checked={option.id === selectedId}
              disabled={option.isDisabled}
              onChange={() => onSelect(option.id)}
              className="peer sr-only"
            />
            <span className={cardClasses}>
              <span className="block text-sm font-semibold text-white sm:text-[11px]">
                {option.title}
              </span>
              <span className="mt-1 block text-xs text-slate-400 sm:text-[10px]">
                {option.description}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
