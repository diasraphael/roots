import { Plus } from 'lucide-react'

type AddThoughtButtonProps = {
  /** Read by screen readers, like "Add a thought under Career". */
  label: string
  onClick: () => void
}

/** The small round "+" beside a thought, for adding something under it. */
export default function AddThoughtButton({
  label,
  onClick,
}: AddThoughtButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={smallRoundButtonClasses}
    >
      <Plus className="size-3" aria-hidden />
    </button>
  )
}

const smallRoundButtonClasses =
  'grid size-6 place-items-center rounded-full border border-white/20 bg-night-900 text-slate-300 transition-colors hover:border-white/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'
