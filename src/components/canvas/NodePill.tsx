import { ChevronDown, ChevronRight } from 'lucide-react'
import { getBranchColor } from '@/data/branchColors'
import { getChildKindDetails } from '@/data/nodeKinds'
import type { ChildNodeKind } from '@/models/tree'
import type { PlacedNode } from '@/models/treeLayout'
import AddThoughtButton, { smallRoundButtonClasses } from './AddThoughtButton'

type NodePillProps = {
  placedNode: PlacedNode
  /** How many thoughts a collapsed node is hiding. */
  hiddenCount: number
  onEdit: () => void
  onAddThought: () => void
  onToggleCollapsed: () => void
}

/** One thought on the canvas, with buttons to add under it and to collapse it. */
export default function NodePill({
  placedNode,
  hiddenCount,
  onEdit,
  onAddThought,
  onToggleCollapsed,
}: NodePillProps) {
  const { node, x, y, branchIndex } = placedNode
  const color = getBranchColor(branchIndex ?? 0)
  // The center is never drawn as a pill, so its kind is always a child kind.
  const { icon: KindIcon, label: kindLabel } = getChildKindDetails(
    node.kind as ChildNodeKind,
  )
  const hasChildren = node.childIds.length > 0

  return (
    <div
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ left: x, top: y }}
    >
      <button
        type="button"
        onClick={onEdit}
        title={`${kindLabel}: click to edit`}
        className="flex max-w-44 items-center gap-1.5 rounded-xl border bg-night-900 px-3 py-1.5 text-xs font-semibold text-white shadow-lg shadow-black/40 transition-colors hover:bg-night-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
        style={{ borderColor: color }}
      >
        <KindIcon className="size-3.5 shrink-0" style={{ color }} aria-hidden />
        <span className="truncate">{node.title}</span>
      </button>

      {/* Beside the pill, so the pill itself stays centered on its spot. */}
      <div className="absolute top-1/2 left-full ml-1 flex -translate-y-1/2 gap-1">
        {hasChildren && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!node.isCollapsed}
            aria-label={
              node.isCollapsed
                ? `Show the ${hiddenCount} hidden under ${node.title}`
                : `Hide everything under ${node.title}`
            }
            className={smallRoundButtonClasses}
          >
            {node.isCollapsed ? (
              <>
                <ChevronRight className="size-3" aria-hidden />
                {hiddenCount}
              </>
            ) : (
              <ChevronDown className="size-3" aria-hidden />
            )}
          </button>
        )}
        <AddThoughtButton parentTitle={node.title} onClick={onAddThought} />
      </div>
    </div>
  )
}
