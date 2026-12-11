import { cn } from '@/utils/cn'
import ComingSoonHint from './ComingSoonHint'
import { floatingPanelClasses } from './styles'

const viewModes = ['Universe', 'Deep', 'Focus']
const currentViewMode = 'Universe'

/** Chooses how much of the tree is shown. Only "Universe" exists so far. */
export default function ViewModeSwitch() {
  return (
    <div
      role="group"
      aria-label="View mode"
      className={cn(
        floatingPanelClasses,
        'absolute top-20 right-3 hidden gap-1 p-1 md:flex',
      )}
    >
      {viewModes.map((viewMode) => {
        const isCurrent = viewMode === currentViewMode
        const button = (
          <button
            type="button"
            aria-pressed={isCurrent}
            disabled={!isCurrent}
            className={cn(
              'rounded-lg px-3 py-1 text-[11px] font-semibold',
              isCurrent
                ? 'bg-gold-300 text-night-950'
                : 'pointer-events-none text-slate-500',
            )}
          >
            {viewMode}
          </button>
        )

        return isCurrent ? (
          <span key={viewMode}>{button}</span>
        ) : (
          <ComingSoonHint
            key={viewMode}
            label={`${viewMode} view`}
            className="inline-flex"
          >
            {button}
          </ComingSoonHint>
        )
      })}
    </div>
  )
}
