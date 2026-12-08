import { useId } from 'react'

type Option<T extends string> = {
  id: T
  title: string
  description: string
}

type RadioCardsProps<T extends string> = {
  legend: string
  options: Option<T>[]
  value: T
  onChange: (value: T) => void
}

export default function RadioCards<T extends string>({
  legend,
  options,
  value,
  onChange,
}: RadioCardsProps<T>) {
  const name = useId()

  return (
    <fieldset>
      <legend className="text-[11px] font-semibold tracking-[0.14em] text-slate-400 uppercase sm:text-[9px]">
        {legend}
      </legend>
      <div className="mt-1.5 grid gap-2.5 sm:grid-cols-3">
        {options.map((option) => (
          <label key={option.id} className="block cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
              className="peer sr-only"
            />
            <span className="block h-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 transition-colors hover:border-white/20 peer-checked:border-gold-300/60 peer-checked:bg-gold-300/10 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold-300">
              <span className="block text-sm font-semibold text-white sm:text-[11px]">
                {option.title}
              </span>
              <span className="mt-1 block text-xs text-slate-400 sm:text-[10px]">
                {option.description}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
