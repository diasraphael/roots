import { useId } from 'react'
import type { GlowColor } from '@/data/newTree'
import { cn } from '@/utils/cn'
import { fieldLabelClasses } from './styles'

type GlowPickerProps = {
  label: string
  colors: GlowColor[]
  selectedId: string
  onSelect: (colorId: string) => void
}

// The round color button itself.
const circleSizeClasses = 'block size-6 rounded-full'

// White ring around the circle when it is the chosen color.
// "peer-checked" reads the state of the hidden radio input just before it.
const chosenColorRingClasses =
  'ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-checked:ring-ink'

// Gold outline when the circle is reached with the keyboard (not the mouse).
const keyboardFocusOutlineClasses =
  'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent'

const colorCircleClasses = cn(
  circleSizeClasses,
  // The chosen color swells a little, and the ring eases in.
  'transition-[box-shadow,scale] duration-200 motion-safe:peer-checked:scale-110 motion-safe:hover:scale-110',
  chosenColorRingClasses,
  keyboardFocusOutlineClasses,
)

/**
 * A row of color circles where exactly one can be chosen.
 * Each circle is a real radio input (visually hidden) with the color's
 * name as its accessible label.
 */
export default function GlowPicker({
  label,
  colors,
  selectedId,
  onSelect,
}: GlowPickerProps) {
  // Radios with the same name form one group.
  const groupName = useId()

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex items-center gap-3"
    >
      <span aria-hidden="true" className={fieldLabelClasses}>
        {label}
      </span>
      <div className="flex gap-2.5">
        {colors.map((color) => (
          <label key={color.id} className="cursor-pointer">
            <input
              type="radio"
              name={groupName}
              value={color.id}
              aria-label={color.label}
              checked={color.id === selectedId}
              onChange={() => onSelect(color.id)}
              className="peer sr-only"
            />
            <span
              style={{ backgroundColor: color.hex }}
              className={colorCircleClasses}
            />
          </label>
        ))}
      </div>
    </div>
  )
}
