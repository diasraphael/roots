import { useId } from 'react'
import { cn } from '@/utils/cn'
import { fieldLabelClasses } from './styles'

type RadioCardOption = {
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
  'block h-full rounded-xl border border-ink/10 bg-ink/[0.03] px-3.5 py-2.5 transition-[color,background-color,border-color,scale] duration-200 hover:border-ink/20 peer-checked:border-gold-300/60 peer-checked:bg-gold-300/10 motion-safe:peer-checked:scale-[1.02] peer-disabled:cursor-not-allowed peer-disabled:opacity-50 peer-disabled:hover:border-ink/10 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent'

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
              <span className="block text-sm font-semibold text-ink sm:text-[11px]">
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
