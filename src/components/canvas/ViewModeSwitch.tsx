import { cn } from '@/utils/cn'
import { floatingPanelClasses } from './styles'

export type ViewMode = 'universe' | 'deep'

const viewModes: { mode: ViewMode; label: string }[] = [
  { mode: 'universe', label: 'Universe' },
  { mode: 'deep', label: 'Deep' },
]

type ViewModeSwitchProps = {
  viewMode: ViewMode
  onChange: (viewMode: ViewMode) => void
}

/**
 * Chooses how much of the tree is shown. Universe shows all of it around the
 * center. Deep shows one branch at a time, from left to right.
 */
export default function ViewModeSwitch({
  viewMode,
  onChange,
}: ViewModeSwitchProps) {
  return (
    <div
      role="group"
      aria-label="View mode"
      className={cn(
        floatingPanelClasses,
        'absolute top-20 right-3 z-10 flex gap-1 p-1',
      )}
    >
      {viewModes.map(({ mode, label }) => {
        const isCurrent = mode === viewMode
        return (
          <button
            key={label}
            type="button"
            aria-pressed={isCurrent}
            onClick={() => onChange(mode)}
            className={cn(
              'rounded-lg px-3 py-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
              isCurrent
                ? 'bg-gold-300 text-on-gold'
                : 'text-slate-300 hover:bg-ink/10 hover:text-ink',
            )}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
