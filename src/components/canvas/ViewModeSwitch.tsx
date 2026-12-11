import { cn } from '@/utils/cn'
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

        return (
          <button
            key={viewMode}
            type="button"
            aria-pressed={isCurrent}
            disabled={!isCurrent}
            title={isCurrent ? undefined : `${viewMode} view (coming soon)`}
            className={cn(
              'rounded-lg px-3 py-1 text-[11px] font-semibold',
              isCurrent
                ? 'bg-gold-300 text-night-950'
                : 'cursor-not-allowed text-slate-500',
            )}
          >
            {viewMode}
          </button>
        )
      })}
    </div>
  )
}
