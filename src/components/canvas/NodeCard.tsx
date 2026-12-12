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
import type { NodeTag } from '@/models/tree'

type NodeCardProps = {
  placedNode: PlacedNode
  /** How many thoughts a collapsed node is hiding. */
  hiddenCount: number
  /** True while this thought is open in the edit panel. */
  isSelected?: boolean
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
  const tagsDescriptionId = `${node.id}-tags`

  return (
    <div
      ref={cardRef}
      className="pop-in absolute z-10 -translate-x-1/2 -translate-y-1/2 scroll-mt-24 scroll-mr-96 scroll-mb-24 scroll-ml-16"
      style={{ left: x, top: y }}
    >
      <HoverPopover
        className="flex"
        // The open thought is in the panel, which says more than the popover.
        isDisabled={isSelected}
        content={
          <CardHover kindLabel={kind.label} color={color} tags={node.tags} />
        }
      >
        <button
          type="button"
          onClick={onEdit}
          // The kind is in the tooltip, so the name read out is just the text.
          aria-label={node.title}
          aria-describedby={
            node.tags.length > 0 ? tagsDescriptionId : undefined
          }
          className={cn(
            // An outline, since the card's own shadow is set from its color.
            isSelected && 'outline-2 outline-offset-4 outline-accent',
            'flex flex-col items-stretch gap-1.5 rounded-2xl border px-3 py-2 text-left text-ink backdrop-blur hover:brightness-125 motion-safe:hover:scale-[1.04] motion-safe:active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
            isBranch ? 'w-max max-w-52' : 'w-40',
          )}
          style={{
            borderColor: `${color}b3`,
            backgroundImage: `linear-gradient(135deg, ${color}2e, ${color}0f)`,
            backgroundColor: 'var(--color-surface)',
            boxShadow: `0 0 22px ${color}38`,
          }}
        >
          <span className="flex items-center gap-2.5">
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
          </span>
          <TagChips tags={node.tags} color={color} />
        </button>
      </HoverPopover>

      {node.tags.length > 0 && (
        // The card is named by its text alone, so the tags are read as a note.
        <span id={tagsDescriptionId} className="sr-only">
          Tags: {node.tags.map(describeTag).join('; ')}
        </span>
      )}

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

/** How many tags show on a card. The rest are counted, and show when editing. */
const VISIBLE_TAG_COUNT = 3

/** The tags of a thought as small chips under its text, in the order added. */
function TagChips({ tags, color }: { tags: NodeTag[]; color: string }) {
  if (tags.length === 0) return null

  const hiddenCount = tags.length - VISIBLE_TAG_COUNT
  const chipClasses =
    'tint-text max-w-full truncate rounded-full border px-1.5 py-px text-[9px] leading-snug font-medium'

  return (
    <span className="flex flex-wrap gap-1">
      {tags.slice(0, VISIBLE_TAG_COUNT).map((tag) => (
        <span
          key={tag.label}
          className={chipClasses}
          style={{
            ...tint(color),
            borderColor: `${color}66`,
            backgroundColor: `${color}1a`,
          }}
        >
          {tag.label}
          {tag.note && <NoteMark />}
        </span>
      ))}
      {hiddenCount > 0 && (
        <span
          className={chipClasses}
          style={{ ...tint(color), borderColor: `${color}66` }}
        >
          +{hiddenCount}
        </span>
      )}
    </span>
  )
}

/**
 * What the popover of a card says: the kind of thought and how to edit it,
 * then every tag with its note, so nothing a card hides is lost.
 */
function CardHover({
  kindLabel,
  color,
  tags,
}: {
  kindLabel: string
  color: string
  tags: NodeTag[]
}) {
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
      {tags.length > 0 && (
        <span className="flex flex-col gap-1 border-t border-ink/10 pt-1.5">
          {tags.map((tag) => (
            <span key={tag.label} className="flex flex-col">
              <span className="font-semibold">{tag.label}</span>
              {tag.note && (
                <span className="whitespace-pre-wrap text-slate-300">
                  {tag.note}
                </span>
              )}
            </span>
          ))}
        </span>
      )}
    </span>
  )
}

/** A small dot after a tag that has a note, so it can be told from the rest. */
function NoteMark() {
  return (
    <span
      className="ml-1 inline-block size-1 rounded-full bg-current align-middle"
      aria-hidden
    />
  )
}

/** A tag in words, with its note if it has one. */
function describeTag(tag: NodeTag): string {
  return tag.note ? `${tag.label} (${tag.note})` : tag.label
}

/** The small capital letters naming the kind of a thought. */
function KindLabel({ color, children }: { color: string; children: string }) {
  return (
    <span
      className="tint-text block text-[8px] leading-tight font-bold tracking-[0.18em] uppercase"
      style={tint(color)}
    >
      {children}
    </span>
  )
}
