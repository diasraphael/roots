import { cn } from '@/utils/cn'

export type TagLanguage = 'english' | 'tamil'

const languages: { language: TagLanguage; text: string; name: string }[] = [
  { language: 'english', text: 'English', name: 'English' },
  { language: 'tamil', text: 'தமிழ்', name: 'Tamil' },
]

type LanguageTabsProps = {
  value: TagLanguage
  onChange: (language: TagLanguage) => void
  /** Languages with something in them that is not shown now, to point to it. */
  filled?: TagLanguage[]
  className?: string
}

/** The two tabs that switch a tag between its English and its Tamil version. */
export default function LanguageTabs({
  value,
  onChange,
  filled = [],
  className,
}: LanguageTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Language"
      className={cn('flex gap-0.5 rounded-lg bg-ink/[0.06] p-0.5', className)}
    >
      {languages.map(({ language, text, name }) => {
        const isSelected = language === value
        return (
          <button
            key={language}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-label={name}
            onClick={() => onChange(language)}
            className={cn(
              'flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium focus-visible:outline-2 focus-visible:outline-accent',
              isSelected
                ? 'bg-surface text-ink shadow-sm'
                : 'text-slate-400 hover:text-ink',
            )}
          >
            <span lang={language === 'tamil' ? 'ta' : 'en'} className="text-xs">
              {text}
            </span>
            {!isSelected && filled.includes(language) && (
              <span
                aria-hidden
                className="size-1.5 rounded-full bg-accent"
                title="Has text"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
