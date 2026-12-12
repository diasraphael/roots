import { getBranchColor } from '@/data/branchColors'
import { getChildKindDetails } from '@/data/nodeKinds'
import type { ChildNodeKind } from '@/models/tree'
import type { PlacedNode } from '@/models/treeLayout'

type DimmedNodeProps = {
  placedNode: PlacedNode
  /**
   * Called to look at this branch instead. Missing when there is nothing to
   * look at, such as a first question that has no branches.
   */
  onChoose?: () => void
}

/**
 * A branch that is not being looked at, faded so it stays out of the way.
 * Choosing it makes it the one on show.
 */
export default function DimmedNode({ placedNode, onChoose }: DimmedNodeProps) {
  const { node, x, y, branchIndex } = placedNode
  const kind = getChildKindDetails(node.kind as ChildNodeKind)
  const color = getBranchColor(branchIndex ?? 0)
  const KindIcon = kind.icon

  return (
    <div
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2 opacity-45 transition-opacity hover:opacity-90 focus-within:opacity-90"
      style={{ left: x, top: y }}
    >
      <button
        type="button"
        onClick={onChoose}
        disabled={!onChoose}
        aria-label={`Look at ${node.title}`}
        title={`${kind.label}: look at this one`}
        className="flex w-fit max-w-52 items-center gap-2.5 rounded-2xl border border-white/10 bg-night-900 px-3 py-2 text-left text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300 enabled:cursor-pointer disabled:cursor-default"
      >
        <span
          className="grid size-8 shrink-0 place-items-center rounded-full border"
          style={{ borderColor: `${color}66`, backgroundColor: `${color}14` }}
        >
          <KindIcon className="size-4" style={{ color }} aria-hidden />
        </span>
        <span className="min-w-0">
          <span className="block text-[12px] leading-tight font-bold tracking-[0.1em] break-words uppercase">
            {node.title}
          </span>
          <span className="block text-[8px] leading-tight font-bold tracking-[0.18em] text-slate-400 uppercase">
            {kind.label}
          </span>
        </span>
      </button>
    </div>
  )
}
