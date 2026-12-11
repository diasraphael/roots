import { firstQuestionSuggestions } from '@/data/firstQuestionSuggestions'

type FirstQuestionSuggestionsProps = {
  onPick: (question: string) => void
}

/** Ready-made questions for someone who is not sure where to start. */
export default function FirstQuestionSuggestions({
  onPick,
}: FirstQuestionSuggestionsProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-xs text-slate-400">
        Not sure where to start? Try one of these
      </p>
      <ul className="flex flex-wrap justify-center gap-2">
        {firstQuestionSuggestions.map((suggestion) => (
          <li key={suggestion}>
            <button
              type="button"
              onClick={() => onPick(suggestion)}
              className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:border-white/20 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
            >
              {suggestion}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
