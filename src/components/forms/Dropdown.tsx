import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown, type LucideIcon } from 'lucide-react'
import { cn } from '@/utils/cn'
import { tint } from '@/utils/tint'

export type DropdownOption<Value extends string> = {
  value: Value
  /** The name shown to people. */
  label: string
  icon?: LucideIcon
  /** The color of the icon, like "#5b8def". */
  color?: string
}

type DropdownProps<Value extends string> = {
  /** Read by screen readers, like "Kind of thought". */
  label: string
  value: Value
  options: DropdownOption<Value>[]
  onChange: (value: Value) => void
  className?: string
}

// Rough sizes, used to guess whether the list fits below the button.
const LIST_ITEM_HEIGHT = 32
const LIST_PADDING = 16
// Keeps the list clear of the toolbar along the bottom of the screen.
const SCREEN_EDGE_GAP = 80

/**
 * A list to pick one option from, styled to match the rest of the app.
 * It works like the browser's own select: open it with a click, Enter, Space
 * or the arrow keys, then move with the arrows and choose with Enter.
 */
export default function Dropdown<Value extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: DropdownProps<Value>) {
  const [isOpen, setIsOpen] = useState(false)
  // The option the keyboard or the pointer is on, before it is chosen.
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  // Opens upwards when there is no room below, like near the bottom toolbar.
  const [opensUpwards, setOpensUpwards] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const idPrefix = useId()

  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  const selectedOption = options[selectedIndex]

  // Clicking anywhere outside closes the list.
  useEffect(() => {
    if (!isOpen) return

    function closeWhenClickedOutside(event: PointerEvent) {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', closeWhenClickedOutside)
    return () =>
      document.removeEventListener('pointerdown', closeWhenClickedOutside)
  }, [isOpen])

  function open() {
    const buttonBox = buttonRef.current?.getBoundingClientRect()
    if (buttonBox) {
      const listHeight = options.length * LIST_ITEM_HEIGHT + LIST_PADDING
      const roomBelow = window.innerHeight - buttonBox.bottom - SCREEN_EDGE_GAP
      setOpensUpwards(roomBelow < listHeight && buttonBox.top > roomBelow)
    }
    setHighlightedIndex(selectedIndex)
    setIsOpen(true)
  }

  function choose(index: number) {
    onChange(options[index].value)
    setIsOpen(false)
    buttonRef.current?.focus()
  }

  function moveHighlight(newIndex: number) {
    setHighlightedIndex(Math.min(options.length - 1, Math.max(0, newIndex)))
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        if (isOpen) moveHighlight(highlightedIndex + 1)
        else open()
        break
      case 'ArrowUp':
        event.preventDefault()
        if (isOpen) moveHighlight(highlightedIndex - 1)
        else open()
        break
      case 'Home':
        if (!isOpen) return
        event.preventDefault()
        moveHighlight(0)
        break
      case 'End':
        if (!isOpen) return
        event.preventDefault()
        moveHighlight(options.length - 1)
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (isOpen) choose(highlightedIndex)
        else open()
        break
      case 'Escape':
        if (!isOpen) return
        // Only the list closes. Whatever holds the dropdown stays open.
        event.stopPropagation()
        setIsOpen(false)
        break
      case 'Tab':
        setIsOpen(false)
        break
    }
  }

  const SelectedIcon = selectedOption.icon

  return (
    <div ref={dropdownRef} className={cn('relative', className)}>
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${idPrefix}-list`}
        aria-activedescendant={
          isOpen ? `${idPrefix}-option-${highlightedIndex}` : undefined
        }
        onClick={() => (isOpen ? setIsOpen(false) : open())}
        onKeyDown={handleKeyDown}
        className="flex w-full items-center gap-2 rounded-lg border border-ink/10 bg-surface-2 px-2.5 py-1.5 text-left text-xs text-ink hover:border-ink/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {SelectedIcon && (
          <SelectedIcon
            className="tint-text size-3.5 shrink-0"
            style={tint(selectedOption.color)}
            aria-hidden
          />
        )}
        <span className="min-w-0 flex-1 truncate">{selectedOption.label}</span>
        <ChevronDown
          className={cn(
            'size-3.5 shrink-0 text-slate-400 transition-transform',
            isOpen && 'rotate-180',
          )}
          aria-hidden
        />
      </button>

      {isOpen && (
        <ul
          id={`${idPrefix}-list`}
          role="listbox"
          aria-label={label}
          className={cn(
            'pop-in absolute left-0 z-30 w-full min-w-40 rounded-xl border border-ink/10 bg-surface/95 p-1 shadow-xl shadow-shade/50 backdrop-blur',
            opensUpwards
              ? 'bottom-full mb-1.5 origin-bottom'
              : 'top-full mt-1.5 origin-top',
          )}
        >
          {options.map((option, index) => {
            const OptionIcon = option.icon
            const isSelected = option.value === value

            return (
              <li
                key={option.value}
                id={`${idPrefix}-option-${index}`}
                role="option"
                aria-selected={isSelected}
                onClick={() => choose(index)}
                onPointerEnter={() => setHighlightedIndex(index)}
                // Keeps the focus on the button while the list is clicked.
                onMouseDown={(event) => event.preventDefault()}
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors',
                  index === highlightedIndex
                    ? 'bg-ink/10 text-ink'
                    : 'text-slate-300',
                  isSelected && 'font-semibold text-ink',
                )}
              >
                {OptionIcon && (
                  <OptionIcon
                    className="tint-text size-3.5 shrink-0"
                    style={tint(option.color)}
                    aria-hidden
                  />
                )}
                <span className="flex-1">{option.label}</span>
                {isSelected && (
                  <Check className="size-3.5 text-accent" aria-hidden />
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
