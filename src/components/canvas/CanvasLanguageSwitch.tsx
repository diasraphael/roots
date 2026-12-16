import type { ShownLanguage } from '@/models/treeLanguage'
import { cn } from '@/utils/cn'
import { floatingPanelClasses } from './styles'

const languages: { language: ShownLanguage; text: string; name: string }[] = [
  { language: 'english', text: 'English', name: 'English' },
  { language: 'tamil', text: 'தமிழ்', name: 'Tamil' },
]

type CanvasLanguageSwitchProps = {
  language: ShownLanguage
  onChange: (language: ShownLanguage) => void
}

/**
 * Chooses the language the thoughts on the canvas are shown in. A thought
 * with no Tamil version is shown in English in the Tamil view.
 */
export default function CanvasLanguageSwitch({
  language,
  onChange,
}: CanvasLanguageSwitchProps) {
  return (
    <div
      role="group"
      aria-label="Language of the thoughts"
      className={cn(floatingPanelClasses, 'flex gap-1 p-1')}
    >
      {languages.map(({ language: option, text, name }) => {
        const isCurrent = option === language
        return (
          <button
            key={option}
            type="button"
            aria-pressed={isCurrent}
            aria-label={name}
            onClick={() => onChange(option)}
            className={cn(
              'rounded-lg px-3 py-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
              isCurrent
                ? 'bg-gold-300 text-on-gold'
                : 'text-slate-300 hover:bg-ink/10 hover:text-ink',
            )}
          >
            <span lang={option === 'tamil' ? 'ta' : 'en'}>{text}</span>
          </button>
        )
      })}
    </div>
  )
}
