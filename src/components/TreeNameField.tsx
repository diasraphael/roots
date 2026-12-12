import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Pencil } from 'lucide-react'
import { TREE_NAME_MAX_LENGTH } from '@/models/tree'
import { cn } from '@/utils/cn'

type TreeNameFieldProps = {
  name: string
  onRename: (name: string) => void
  /**
   * `bar` is the small name in the top bar of the canvas, as the heading of
   * the screen. `title` is the large name above a tree on the page of trees,
   * as a heading under the page's own.
   */
  variant?: 'bar' | 'title'
}

const variantClasses = {
  bar: {
    heading: 'min-w-0 text-xs font-semibold text-white',
    text: '',
    input: 'w-56 text-xs font-semibold',
  },
  title: {
    heading: '-ml-2 mb-1 min-w-0 font-serif text-2xl font-semibold text-white',
    text: 'truncate',
    input: 'w-full max-w-md text-lg font-semibold',
  },
}

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'

/**
 * The name of the tree, which is the heading of the screen. Choosing it turns
 * it into a field. Enter or leaving the field keeps the new name, and Escape
 * keeps the old one.
 */
export default function TreeNameField({
  name,
  onRename,
  variant = 'bar',
}: TreeNameFieldProps) {
  const classes = variantClasses[variant]
  const Heading = variant === 'bar' ? 'h1' : 'h2'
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
    <Heading className={classes.heading}>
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
              'max-w-full min-w-0 rounded-lg border border-gold-300/60 bg-white/5 px-2 py-1 text-white',
              classes.input,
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
          // The list beside it has a button with the same name, so tell them apart.
          aria-label={variant === 'title' ? `Rename ${name}` : undefined}
          className={cn(
            'group flex max-w-full items-center gap-1.5 rounded-lg px-2 py-1 text-left hover:bg-white/10',
            focusRing,
          )}
        >
          <span className={cn('truncate', classes.text)}>{name}</span>
          <Pencil
            className="size-3 shrink-0 text-slate-500 group-hover:text-slate-200"
            aria-hidden
          />
        </button>
      )}
    </Heading>
  )
}
