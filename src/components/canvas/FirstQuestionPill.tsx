import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'

type FirstQuestionPillProps = {
  /** The current question. Empty if the tree has none yet. */
  question: string
  onQuestionChange: (question: string) => void
}

const pillClasses =
  'inline-flex max-w-md items-center justify-center gap-2 rounded-xl border border-dashed border-gold-300/40 bg-white/[0.03] px-5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-gold-300/70 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'

/**
 * Shows the question under the center. Click it to type a new one.
 * With no question yet, it invites you to ask your first.
 */
export default function FirstQuestionPill({
  question,
  onQuestionChange,
}: FirstQuestionPillProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [draftQuestion, setDraftQuestion] = useState(question)

  function startEditing() {
    setDraftQuestion(question)
    setIsEditing(true)
  }

  function saveQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onQuestionChange(draftQuestion.trim())
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <form onSubmit={saveQuestion} className="flex gap-2">
        <input
          autoFocus
          aria-label="First question"
          value={draftQuestion}
          onChange={(event) => setDraftQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setIsEditing(false)
          }}
          placeholder="What do you want to figure out?"
          className="w-72 rounded-xl border border-gold-300/50 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
        />
        <button
          type="submit"
          className="rounded-xl bg-gold-300 px-3.5 text-xs font-semibold text-night-950 hover:bg-gold-200"
        >
          Save
        </button>
      </form>
    )
  }

  return (
    <button type="button" onClick={startEditing} className={pillClasses}>
      {question === '' ? (
        <>
          <Plus className="size-3.5 text-gold-300" aria-hidden />
          Ask your first question
        </>
      ) : (
        question
      )}
    </button>
  )
}
