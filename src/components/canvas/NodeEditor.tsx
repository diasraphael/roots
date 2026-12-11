import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
} from 'react'
import { Trash2 } from 'lucide-react'
import { childKinds } from '@/data/nodeKinds'
import type { ChildNodeKind } from '@/models/tree'
import type { PlacedNode } from '@/models/treeLayout'
import { floatingPanelClasses } from './styles'
import { cn } from '@/utils/cn'

type NodeEditorProps = {
  placedNode: PlacedNode
  onRename: (title: string) => void
  onChangeKind: (kind: ChildNodeKind) => void
  onDelete: () => void
  /** The first question keeps its kind and cannot be deleted. */
  isFirstQuestion: boolean
  /** Called when editing is over, whether or not the text was kept. */
  onClose: () => void
}

/** A small panel to rename a thought, change its kind or delete it. */
export default function NodeEditor({
  placedNode,
  onRename,
  onChangeKind,
  onDelete,
  isFirstQuestion,
  onClose,
}: NodeEditorProps) {
  const { node, x, y } = placedNode
  const [draftTitle, setDraftTitle] = useState(node.title)
  const inputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
    inputRef.current?.select()
    // Far-away thoughts may be off screen. Not every browser-like
    // environment can scroll, so this is skipped where it cannot.
    inputRef.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [])

  // Clicking anywhere outside the panel keeps the text and closes it. This
  // listens to the page rather than to focus, because some browsers do not
  // focus a button when it is clicked.
  useEffect(() => {
    function saveWhenClickedOutside(event: PointerEvent) {
      if (!formRef.current?.contains(event.target as Node)) saveAndClose()
    }

    document.addEventListener('pointerdown', saveWhenClickedOutside)
    return () =>
      document.removeEventListener('pointerdown', saveWhenClickedOutside)
  })

  function saveAndClose() {
    const title = draftTitle.trim()
    // An empty title would leave a thought nobody can see, so keep the old one.
    if (title !== '' && title !== node.title) onRename(title)
    onClose()
  }

  /** Tabbing out of the panel keeps the text and closes it. */
  function saveWhenFocusMovesAway(event: FocusEvent<HTMLFormElement>) {
    const nextFocus = event.relatedTarget
    if (nextFocus && !event.currentTarget.contains(nextFocus)) saveAndClose()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    saveAndClose()
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onBlur={saveWhenFocusMovesAway}
      className={cn(
        floatingPanelClasses,
        'absolute z-20 flex w-64 -translate-x-1/2 -translate-y-1/2 flex-col gap-2 p-2.5',
      )}
      style={{ left: x, top: y }}
    >
      <input
        ref={inputRef}
        aria-label="Thought text"
        value={draftTitle}
        onChange={(event) => setDraftTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
        }}
        className="rounded-lg border border-gold-300/50 bg-white/5 px-3 py-2 text-xs text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
      />
      <div className="flex items-center justify-end gap-2">
        {!isFirstQuestion && (
          <>
            <select
              aria-label="Kind of thought"
              value={node.kind}
              onChange={(event) =>
                onChangeKind(event.target.value as ChildNodeKind)
              }
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-night-800 px-2 py-1.5 text-xs text-white"
            >
              {childKinds.map(({ kind, label }) => (
                <option key={kind} value={kind}>
                  {label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onDelete}
              aria-label="Delete this thought and everything under it"
              title="Delete this thought and everything under it"
              className="grid size-8 place-items-center rounded-lg text-slate-300 hover:bg-red-500/20 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300"
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </>
        )}
        <button
          type="submit"
          className="rounded-lg bg-gold-300 px-3 py-1.5 text-xs font-semibold text-night-950 hover:bg-gold-200"
        >
          Done
        </button>
      </div>
    </form>
  )
}
