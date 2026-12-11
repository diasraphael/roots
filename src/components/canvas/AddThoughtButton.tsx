import { Plus } from 'lucide-react'

type AddThoughtButtonProps = {
  /** The text of the thought the new one will go under. */
  parentTitle: string
  onClick: () => void
}

/** The small round "+" beside a thought, for adding something under it. */
export default function AddThoughtButton({
  parentTitle,
  onClick,
}: AddThoughtButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Add a thought under ${parentTitle}`}
      title="Add a thought"
      className={smallRoundButtonClasses}
    >
      <Plus className="size-3" aria-hidden />
    </button>
  )
}

/** Shared by the small round buttons next to a thought. */
export const smallRoundButtonClasses =
  'flex h-6 min-w-6 items-center justify-center gap-0.5 rounded-full border border-white/15 bg-night-900 px-1 text-[10px] font-semibold text-slate-300 transition-colors hover:border-white/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'
