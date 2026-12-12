import { useId } from 'react'
import type { Tree } from '@/models/tree'
import { countThoughts } from '@/models/treeOperations'
import { formatThoughtCount } from '@/utils/formatThoughtCount'
import { cn } from '@/utils/cn'

type TreeListRowProps = {
  tree: Tree
  isSelected: boolean
  onSelect: () => void
}

/** One tree in the list. Choosing it shows it beside the list. */
export default function TreeListRow({
  tree,
  isSelected,
  onSelect,
}: TreeListRowProps) {
  const nameId = useId()
  const detailsId = useId()

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={isSelected ? 'true' : undefined}
      // The name is the button's name, and the count is extra detail.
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
        {tree.name}
      </span>
      <span id={detailsId} className="mt-0.5 block text-xs text-slate-400">
        {formatThoughtCount(countThoughts(tree))}
      </span>
    </button>
  )
}
