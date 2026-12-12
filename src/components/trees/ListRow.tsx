import { useId } from 'react'
import { cn } from '@/utils/cn'

type ListRowProps = {
  name: string
  /** A short line under the name, such as how many thoughts there are. */
  details: string
  isSelected: boolean
  onSelect: () => void
}

/** One item in a list that has a preview beside it. Choosing it shows it. */
export default function ListRow({
  name,
  details,
  isSelected,
  onSelect,
}: ListRowProps) {
  const nameId = useId()
  const detailsId = useId()

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={isSelected ? 'true' : undefined}
      // The name is the button's name, and the details are extra.
      aria-labelledby={nameId}
      aria-describedby={detailsId}
      className={cn(
        'pressable block w-full rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        isSelected
          ? 'border-gold-300/60 bg-ink/10'
          : 'border-ink/10 bg-ink/5 hover:border-ink/20 hover:bg-ink/10',
      )}
    >
      <span
        id={nameId}
        className="block truncate text-sm font-semibold text-ink"
      >
        {name}
      </span>
      <span
        id={detailsId}
        className="mt-0.5 block truncate text-xs text-slate-400"
      >
        {details}
      </span>
    </button>
  )
}
