import { useEffect, useRef } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { getBranchColor } from '@/data/branchColors'
import { getChildKindDetails } from '@/data/nodeKinds'
import type { ChildNodeKind } from '@/models/tree'
import type { PlacedNode } from '@/models/treeLayout'
import { cn } from '@/utils/cn'
import { tint } from '@/utils/tint'
import AddThoughtButton from './AddThoughtButton'
import HoverPopover from './HoverPopover'

type NodeCardProps = {
  placedNode: PlacedNode
  /** How many thoughts a collapsed node is hiding. */
  hiddenCount: number
  /** True while this thought is open in the edit panel. */
  isSelected?: boolean
  /** True while the thought shrinks away. It can no longer be used. */
  isLeaving?: boolean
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
  isSelected = false,
  isLeaving = false,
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
  const cardRef = useRef<HTMLDivElement>(null)

  // A thought chosen from the panel, or newly added, is brought into view.
  // Not every browser-like environment can scroll, so that is skipped there.
  useEffect(() => {
    if (!isSelected) return

    // Only when it cannot be seen: off screen, under the bars, or under the
    // panel. A card already in view stays where it is, so clicking never
    // makes the canvas jump.
    const card = cardRef.current?.getBoundingClientRect()
    const panel = document
      .querySelector('aside[aria-label="Edit thought"]')
      ?.getBoundingClientRect()
    const visibleRight =
      panel && panel.left > 0 ? panel.left : window.innerWidth
    const isVisible =
      card !== undefined &&
      card.left >= 80 &&
      card.right <= visibleRight - 8 &&
      card.top >= 96 &&
      card.bottom <= window.innerHeight - 80
    if (isVisible) return

    const prefersLessMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    cardRef.current?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
      behavior: prefersLessMotion ? 'instant' : 'smooth',
    })
  }, [isSelected])

  return (
    <div
      ref={cardRef}
      inert={isLeaving}
      className={cn(
        isLeaving ? 'shrink-out' : 'pop-in',
        'glide absolute z-10 -translate-x-1/2 -translate-y-1/2 scroll-mt-24 scroll-mr-96 scroll-mb-24 scroll-ml-16',
      )}
      style={{ left: x, top: y }}
    >
      <HoverPopover
        className="flex"
        // The open thought is in the panel, which says more than the popover.
        isDisabled={isSelected}
        content={<CardHover kindLabel={kind.label} color={color} />}
      >
        <button
          type="button"
          onClick={onEdit}
          // The kind is in the tooltip and the panel, so the name read out is just the text.
          aria-label={node.title}
          className={cn(
            // An outline, since the card's own shadow is set from its color.
            isSelected && 'outline-2 outline-offset-4 outline-accent',
            'flex flex-col items-stretch gap-1.5 rounded-2xl border px-3 py-2 text-left text-ink backdrop-blur hover:brightness-125 motion-safe:hover:scale-[1.04] motion-safe:active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
            isBranch ? (node.description ? 'w-56' : 'w-max max-w-56') : 'w-48',
          )}
          style={{
            borderColor: `${color}b3`,
            backgroundImage: `linear-gradient(135deg, ${color}2e, ${color}0f)`,
            backgroundColor: 'var(--color-surface)',
            boxShadow: `0 0 22px ${color}38`,
          }}
        >
          <span className="flex items-start gap-2.5">
            <span
              className="grid size-8 shrink-0 place-items-center rounded-full border"
              style={{
                borderColor: `${color}99`,
                backgroundColor: `${color}22`,
              }}
            >
              <KindIcon
                className="tint-text size-4"
                style={tint(color)}
                aria-hidden
              />
            </span>
            {/* The title and description share one column, so they start at
                the same place, one under the other. */}
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span
                className={cn(
                  // As tall as the icon, so a short title sits beside it.
                  'flex min-h-8 items-center break-words',
                  isBranch
                    ? 'text-[13px] leading-tight font-bold tracking-[0.01em] capitalize in-lang-ta:text-[15px]'
                    : 'text-[13px] leading-snug font-semibold in-lang-ta:text-[15px]',
                )}
              >
                <span className="min-w-0">{node.title}</span>
              </span>
              {node.description && (
                // All of it, so the card grows with it and the layout leaves room.
                <span className="text-[11px] leading-snug break-words whitespace-pre-wrap text-ink/70 in-lang-ta:text-[13px]">
                  {node.description}
                </span>
              )}
            </span>
          </span>
        </button>
      </HoverPopover>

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
          className="absolute top-full left-1/2 flex h-5 -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-full border border-ink/20 bg-surface px-2 text-[10px] font-semibold text-slate-200 hover:border-ink/50 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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

/**
 * What the popover of a card says: the kind of thought and how to edit it.
 * Tags are only in the edit panel.
 */
function CardHover({ kindLabel, color }: { kindLabel: string; color: string }) {
  return (
    <span className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between gap-3">
        <span
          className="tint-text text-[9px] font-bold tracking-[0.18em] uppercase"
          style={tint(color)}
        >
          {kindLabel}
        </span>
        <span className="text-[10px] text-slate-400">Click to edit</span>
      </span>
    </span>
  )
}
