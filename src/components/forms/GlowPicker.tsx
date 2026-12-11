import { useId } from 'react'
import type { GlowColor } from '@/data/newTree'
import { fieldLabelClasses } from './styles'

type GlowPickerProps = {
  label: string
  colors: GlowColor[]
  selectedId: string
  onSelect: (colorId: string) => void
}

const swatchClasses =
  'block size-6 rounded-full ring-offset-2 ring-offset-night-900 peer-checked:ring-2 peer-checked:ring-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-gold-300'

/**
 * A row of color swatches where exactly one can be chosen.
 * Each swatch is a real radio input (visually hidden) with the color's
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
              className={swatchClasses}
            />
          </label>
        ))}
      </div>
    </div>
  )
}
