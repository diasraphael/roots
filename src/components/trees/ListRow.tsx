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
        'pressable block w-full rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300',
        isSelected
          ? 'border-gold-300/60 bg-white/10'
          : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10',
      )}
    >
      <span
        id={nameId}
        className="block truncate text-sm font-semibold text-white"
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
