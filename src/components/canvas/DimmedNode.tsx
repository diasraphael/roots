import { getBranchColor } from '@/data/branchColors'
import { getChildKindDetails } from '@/data/nodeKinds'
import type { ChildNodeKind } from '@/models/tree'
import type { PlacedNode } from '@/models/treeLayout'
import { cn } from '@/utils/cn'
import { tint } from '@/utils/tint'

type DimmedNodeProps = {
  placedNode: PlacedNode
  /** True while the branch shrinks away. It can no longer be used. */
  isLeaving?: boolean
  /** Called to look at this branch instead. */
  onChoose: () => void
}

/**
 * A branch that is not being looked at, faded so it stays out of the way.
 * Choosing it makes it the one on show.
 */
export default function DimmedNode({
  placedNode,
  isLeaving = false,
  onChoose,
}: DimmedNodeProps) {
  const { node, x, y, branchIndex } = placedNode
  const kind = getChildKindDetails(node.kind as ChildNodeKind)
  const color = getBranchColor(branchIndex ?? 0)
  const KindIcon = kind.icon

  return (
    <div
      inert={isLeaving}
      className={cn(
        isLeaving && 'shrink-out',
        'glide absolute z-10 -translate-x-1/2 -translate-y-1/2 opacity-45 hover:opacity-90 focus-within:opacity-90',
      )}
      style={{ left: x, top: y }}
    >
      <button
        type="button"
        onClick={onChoose}
        aria-label={`Look at ${node.title}`}
        title={`${kind.label}: look at this one`}
        className="flex w-max max-w-52 items-center gap-2.5 rounded-2xl border border-ink/10 bg-surface px-3 py-2 text-left text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent cursor-pointer"
      >
        <span
          className="grid size-8 shrink-0 place-items-center rounded-full border"
          style={{ borderColor: `${color}66`, backgroundColor: `${color}14` }}
        >
          <KindIcon
            className="tint-text size-4"
            style={tint(color)}
            aria-hidden
          />
        </span>
        <span className="min-w-0">
          <span className="block text-[13px] leading-tight font-bold tracking-[0.01em] break-words capitalize in-lang-ta:text-[15px]">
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
