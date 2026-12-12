import { cn } from '@/utils/cn'
import ComingSoonHint from './ComingSoonHint'
import { floatingPanelClasses } from './styles'

export type ViewMode = 'universe' | 'deep'

const viewModes: { mode: ViewMode | null; label: string }[] = [
  { mode: 'universe', label: 'Universe' },
  { mode: 'deep', label: 'Deep' },
  // Looking at one thought on its own is not built yet.
  { mode: null, label: 'Focus' },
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
        'absolute top-20 right-3 hidden gap-1 p-1 md:flex',
      )}
    >
      {viewModes.map(({ mode, label }) => {
        if (mode === null) {
          return (
            <ComingSoonHint
              key={label}
              label={`${label} view`}
              className="inline-flex"
            >
              <button
                type="button"
                aria-pressed={false}
                disabled
                className="pointer-events-none rounded-lg px-3 py-1 text-[11px] font-semibold text-slate-500"
              >
                {label}
              </button>
            </ComingSoonHint>
          )
        }

        const isCurrent = mode === viewMode
        return (
          <button
            key={label}
            type="button"
            aria-pressed={isCurrent}
            onClick={() => onChange(mode)}
            className={cn(
              'rounded-lg px-3 py-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300',
              isCurrent
                ? 'bg-gold-300 text-night-950'
                : 'text-slate-300 hover:bg-white/10 hover:text-white',
            )}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
