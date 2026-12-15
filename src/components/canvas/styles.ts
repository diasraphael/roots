/** The glass look shared by the floating bars and panels on the canvas. */
export const floatingPanelClasses =
  'rounded-2xl border border-ink/10 bg-surface/80 shadow-lg shadow-shade/30 backdrop-blur'

const fieldBaseClasses =
  'w-full rounded-lg border border-ink/10 bg-ink/5 px-3 py-2 text-ink placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50'

/** A box to type in, inside a floating panel. */
export const fieldClasses = `${fieldBaseClasses} text-xs`

/** The boxes of a tag, one size larger, for English and Tamil alike. */
export const tagFieldClasses = `${fieldBaseClasses} text-sm`
