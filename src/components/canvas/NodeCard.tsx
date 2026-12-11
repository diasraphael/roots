import { ChevronDown, ChevronUp } from 'lucide-react'
import { getBranchColor } from '@/data/branchColors'
import { getChildKindDetails } from '@/data/nodeKinds'
import type { ChildNodeKind } from '@/models/tree'
import type { PlacedNode } from '@/models/treeLayout'
import { cn } from '@/utils/cn'
import AddThoughtButton from './AddThoughtButton'

type NodeCardProps = {
  placedNode: PlacedNode
  /** How many thoughts a collapsed node is hiding. */
  hiddenCount: number
  /** The first question gets a wider card, since it is a long sentence. */
  isFirstQuestion: boolean
  onEdit: () => void
  onAddThought: () => void
  onToggleCollapsed: () => void
}

/**
 * One thought on the canvas, drawn as a glowing card. A branch shows its
 * name in capitals, and any other thought shows its kind above its text.
 * Beside it are buttons to add under it, and to hide or show what is under it.
 */
export default function NodeCard({
  placedNode,
  hiddenCount,
  isFirstQuestion,
  onEdit,
  onAddThought,
  onToggleCollapsed,
}: NodeCardProps) {
  const { node, x, y, branchIndex } = placedNode
  // The center is never drawn as a card, so its kind is always a child kind.
  const kind = getChildKindDetails(node.kind as ChildNodeKind)
  const isBranch = node.kind === 'branch'
  // A branch is drawn in its own color. Other thoughts use the color of
  // their kind, so an idea looks like an idea wherever it is.
  const color = isBranch ? getBranchColor(branchIndex ?? 0) : kind.color
  const KindIcon = kind.icon
  const hasChildren = node.childIds.length > 0

  return (
    <div
      className="pop-in absolute z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ left: x, top: y }}
    >
      <button
        type="button"
        onClick={onEdit}
        // The kind is in the tooltip, so the name read out is just the text.
        aria-label={node.title}
        title={`${kind.label}: click to edit`}
        className={cn(
          'flex items-center gap-2.5 rounded-2xl border px-3 py-2 text-left text-white backdrop-blur hover:brightness-125 motion-safe:hover:scale-[1.04] motion-safe:active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300',
          isFirstQuestion ? 'w-56' : isBranch ? 'w-fit max-w-52' : 'w-40',
        )}
        style={{
          borderColor: `${color}b3`,
          backgroundImage: `linear-gradient(135deg, ${color}2e, ${color}0f)`,
          backgroundColor: '#0b1129',
          boxShadow: `0 0 22px ${color}38`,
        }}
      >
        <span
          className="grid size-8 shrink-0 place-items-center rounded-full border"
          style={{ borderColor: `${color}99`, backgroundColor: `${color}22` }}
        >
          <KindIcon className="size-4" style={{ color }} aria-hidden />
        </span>
        <span className="min-w-0">
          {isBranch ? (
            <>
              <span className="block text-[12px] leading-tight font-bold tracking-[0.1em] break-words uppercase">
                {node.title}
              </span>
              <KindLabel color={color}>{kind.label}</KindLabel>
            </>
          ) : (
            <>
              <KindLabel color={color}>{kind.label}</KindLabel>
              <span className="line-clamp-2 block text-xs leading-snug font-semibold break-words">
                {node.title}
              </span>
            </>
          )}
        </span>
      </button>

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
          className="absolute top-full left-1/2 flex h-5 -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-full border border-white/20 bg-night-900 px-2 text-[10px] font-semibold text-slate-200 hover:border-white/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
        >
          {node.isCollapsed ? hiddenCount : node.childIds.length}
          {node.isCollapsed ? (
            <ChevronDown className="size-3" aria-hidden />
          ) : (
            <ChevronUp className="size-3" aria-hidden />
          )}
        </button>
      )}

      {/* Beside the card, so the card itself stays centered on its spot. */}
      <div className="absolute top-1/2 left-full ml-1.5 -translate-y-1/2">
        <AddThoughtButton
          label={`Add a thought under ${node.title}`}
          onClick={onAddThought}
        />
      </div>
    </div>
  )
}

/** The small capital letters naming the kind of a thought. */
function KindLabel({ color, children }: { color: string; children: string }) {
  return (
    <span
      className="block text-[8px] leading-tight font-bold tracking-[0.18em] uppercase"
      style={{ color }}
    >
      {children}
    </span>
  )
}
