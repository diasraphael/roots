import { Plus } from 'lucide-react'

type FirstBranchPillProps = {
  onAddBranch: () => void
}

/** Invites you to add the first branch to a tree that has none yet. */
export default function FirstBranchPill({ onAddBranch }: FirstBranchPillProps) {
  return (
    <button
      type="button"
      onClick={onAddBranch}
      className="inline-flex max-w-md items-center justify-center gap-2 rounded-xl border border-dashed border-gold-300/40 bg-surface px-5 py-2 text-xs font-medium text-slate-200 hover:border-gold-300/70 hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <Plus className="size-3.5 text-accent" aria-hidden />
      Add your first branch
    </button>
  )
}
