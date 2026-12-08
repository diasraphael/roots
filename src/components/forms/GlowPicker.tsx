import { useId } from 'react'
import type { GlowColor } from '@/data/newTree'

type GlowPickerProps = {
  legend: string
  colors: GlowColor[]
  value: string
  onChange: (id: string) => void
}

export default function GlowPicker({
  legend,
  colors,
  value,
  onChange,
}: GlowPickerProps) {
  const name = useId()

  return (
    <fieldset className="flex items-center gap-3">
      <legend className="sr-only">{legend}</legend>
      <span
        aria-hidden="true"
        className="text-[11px] font-semibold tracking-[0.14em] text-slate-400 uppercase sm:text-[9px]"
      >
        {legend}
      </span>
      <div className="flex gap-2.5">
        {colors.map((color) => (
          <label key={color.id} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={color.id}
              aria-label={color.label}
              checked={value === color.id}
              onChange={() => onChange(color.id)}
              className="peer sr-only"
            />
            <span
              style={{ backgroundColor: color.value }}
              className="block size-6 rounded-full ring-offset-2 ring-offset-night-900 transition-shadow peer-checked:ring-2 peer-checked:ring-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-gold-300"
            />
          </label>
        ))}
      </div>
    </fieldset>
  )
}
