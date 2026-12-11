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
      <Plus
        className="size-3 transition-transform duration-200 group-hover:rotate-90 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
        aria-hidden
      />
    </button>
  )
}

const smallRoundButtonClasses =
  'group grid size-6 place-items-center rounded-full border border-white/20 bg-night-900 text-slate-300 hover:border-gold-300/70 hover:bg-night-800 hover:text-gold-200 motion-safe:hover:scale-125 motion-safe:active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'
