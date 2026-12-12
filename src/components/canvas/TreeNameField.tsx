import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Pencil } from 'lucide-react'
import { TREE_NAME_MAX_LENGTH } from '@/models/tree'
import { cn } from '@/utils/cn'

type TreeNameFieldProps = {
  name: string
  onRename: (name: string) => void
}

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'

/**
 * The name of the tree, which is the heading of the screen. Choosing it turns
 * it into a field. Enter or leaving the field keeps the new name, and Escape
 * keeps the old one.
 */
export default function TreeNameField({ name, onRename }: TreeNameFieldProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(name)
  const inputRef = useRef<HTMLInputElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const shouldRestoreFocusRef = useRef(false)
  // Some browsers also report the field losing focus as it is removed.
  const isFinishedRef = useRef(false)

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus({ preventScroll: true })
      inputRef.current?.select()
    } else if (shouldRestoreFocusRef.current) {
      // The field that had the focus is gone, so give it to the button.
      shouldRestoreFocusRef.current = false
      buttonRef.current?.focus({ preventScroll: true })
    }
  }, [isEditing])

  function startEditing() {
    setDraft(name)
    isFinishedRef.current = false
    setIsEditing(true)
  }

  function finish(keepChange: boolean, restoreFocus: boolean) {
    if (isFinishedRef.current) return
    isFinishedRef.current = true
    const newName = draft.trim()
    // A tree with no name could not be found in a list, so keep the old one.
    if (keepChange && newName !== '' && newName !== name) onRename(newName)
    shouldRestoreFocusRef.current = restoreFocus
    setIsEditing(false)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    finish(true, true)
  }

  return (
    <h1 className="min-w-0 text-xs font-semibold text-white">
      {isEditing ? (
        <form onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="text"
            aria-label="Tree name"
            value={draft}
            maxLength={TREE_NAME_MAX_LENGTH}
            autoComplete="off"
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => finish(true, false)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') finish(false, true)
            }}
            className={cn(
              'w-56 max-w-full min-w-0 rounded-lg border border-gold-300/60 bg-white/5 px-2 py-1 text-xs font-semibold text-white',
              focusRing,
            )}
          />
        </form>
      ) : (
        <button
          ref={buttonRef}
          type="button"
          onClick={startEditing}
          title="Rename tree"
          className={cn(
            'group flex max-w-full items-center gap-1.5 rounded-lg px-2 py-1 text-left hover:bg-white/10',
            focusRing,
          )}
        >
          <span className="truncate">{name}</span>
          <Pencil
            className="size-3 shrink-0 text-slate-500 group-hover:text-slate-200"
            aria-hidden
          />
        </button>
      )}
    </h1>
  )
}
