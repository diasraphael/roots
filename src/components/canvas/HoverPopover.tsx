import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/utils/cn'

type HoverPopoverProps = {
  /** What the popover says. */
  content: ReactNode
  /** What is hovered, like a card or a tag. */
  children: ReactNode
  className?: string
  /** When true the popover never shows, such as while it would only repeat what is open. */
  isDisabled?: boolean
}

/** How far the popover sits from what is hovered, and from the screen edge. */
const GAP = 12

/**
 * The one popover used on the canvas. It shows while its children are hovered
 * or focused, so a thing has one popover however many parts of it say
 * something, instead of a browser tooltip next to a popover of ours.
 *
 * The popover is in the top layer, so no scrolling area or neighbouring card
 * can cut it off, and it is placed from where its trigger is on the screen.
 * It sits below the trigger, so the card's own text stays readable, or above
 * it when there is no room below.
 */
export default function HoverPopover({
  content,
  children,
  className,
  isDisabled = false,
}: HoverPopoverProps) {
  const triggerRef = useRef<HTMLSpanElement>(null)
  const popoverRef = useRef<HTMLSpanElement>(null)

  function show() {
    const trigger = triggerRef.current
    const popover = popoverRef.current
    // Not every browser-like environment has popovers, such as the one in tests.
    if (isDisabled || !trigger || !popover?.showPopover) return

    popover.showPopover()
    const place = trigger.getBoundingClientRect()
    const size = popover.getBoundingClientRect()
    const fitsBelow =
      place.bottom + size.height + GAP <= window.innerHeight - GAP
    const centered = place.left + place.width / 2 - size.width / 2
    const left = Math.min(
      Math.max(centered, GAP),
      window.innerWidth - size.width - GAP,
    )

    popover.style.left = `${left}px`
    popover.style.top = `${
      fitsBelow ? place.bottom + GAP : place.top - size.height - GAP
    }px`
  }

  function hide() {
    const popover = popoverRef.current
    if (popover?.matches(':popover-open')) popover.hidePopover()
  }

  // One that is open when it becomes disabled, like on the click that opens
  // the panel, closes at once.
  useEffect(() => {
    if (isDisabled) hide()
  }, [isDisabled])

  return (
    <span
      ref={triggerRef}
      className={cn('inline-flex max-w-full', className)}
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      <span
        ref={popoverRef}
        role="tooltip"
        // What it says is also given to screen readers by what is hovered.
        aria-hidden="true"
        // Manual, so it stays until the pointer leaves and nothing else closes it.
        popover="manual"
        className="pointer-events-none m-0 max-w-60 inset-auto rounded-lg border border-ink/15 bg-surface px-2.5 py-1.5 text-left text-[11px] leading-snug font-normal tracking-normal text-ink normal-case shadow-lg shadow-shade/30"
      >
        {content}
      </span>
    </span>
  )
}
