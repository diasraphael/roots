import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Trash2, X } from 'lucide-react'
import { childKinds } from '@/data/nodeKinds'
import {
  MAX_TAGS_PER_NODE,
  TAG_MAX_LENGTH,
  TAG_NOTE_MAX_LENGTH,
  type ChildNodeKind,
  type NodeTag,
} from '@/models/tree'
import type { PlacedNode } from '@/models/treeLayout'
import Dropdown, { type DropdownOption } from '@/components/forms/Dropdown'
import HoverPopover from './HoverPopover'
import { floatingPanelClasses } from './styles'
import { cn } from '@/utils/cn'

type NodeEditorProps = {
  placedNode: PlacedNode
  onRename: (title: string) => void
  onChangeKind: (kind: ChildNodeKind) => void
  /** Adds a tag after the ones the thought has. */
  onAddTag: (tag: string) => void
  onRemoveTag: (tag: string) => void
  /** Sets the note shown when the tag is hovered. */
  onChangeTagNote: (tag: string, note: string) => void
  onDelete: () => void
  /** Called when editing is over, whether or not the text was kept. */
  onClose: () => void
}

/** The choices of the kind menu, with the icon and color of each kind. */
const kindOptions: DropdownOption<ChildNodeKind>[] = childKinds.map(
  ({ kind, label, icon, color }) => ({ value: kind, label, icon, color }),
)

/** A small panel to rename a thought, change its kind or delete it. */
export default function NodeEditor({
  placedNode,
  onRename,
  onChangeKind,
  onAddTag,
  onRemoveTag,
  onChangeTagNote,
  onDelete,
  onClose,
}: NodeEditorProps) {
  const { node, x, y } = placedNode
  const [draftTitle, setDraftTitle] = useState(node.title)
  const [draftTag, setDraftTag] = useState('')
  // The tag whose note is being written, and the note so far.
  const [noteTag, setNoteTag] = useState<string | null>(null)
  const [draftNote, setDraftNote] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => {
    // Focusing would make the browser scroll on its own, and it centers a
    // field that is off screen, which makes the whole canvas jump.
    inputRef.current?.focus({ preventScroll: true })
    inputRef.current?.select()
    // Far-away thoughts may be off screen. Scroll only as far as needed to
    // show the panel. Not every browser-like environment can scroll or match
    // media queries, so this is skipped where it cannot.
    const prefersLessMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    inputRef.current?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
      behavior: prefersLessMotion ? 'instant' : 'smooth',
    })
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
    saveNote()
    // A tag that was typed but not added yet is kept as well.
    if (draftTag.trim() !== '') onAddTag(draftTag)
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

  /** Keeps the note being written on its tag. */
  function saveNote() {
    if (noteTag !== null) onChangeTagNote(noteTag, draftNote)
  }

  /** Opens the note of a tag for writing, or closes it if it is open. */
  function toggleNote(tag: NodeTag) {
    saveNote()
    if (noteTag === tag.label) {
      setNoteTag(null)
    } else {
      setNoteTag(tag.label)
      setDraftNote(tag.note)
    }
  }

  function removeTag(tag: string) {
    if (tag === noteTag) setNoteTag(null)
    onRemoveTag(tag)
  }

  function addDraftTag() {
    onAddTag(draftTag)
    setDraftTag('')
  }

  /** Enter or a comma adds the tag. Enter must not save the whole panel. */
  function handleTagKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addDraftTag()
    }
  }

  const hasMostTags = node.tags.length >= MAX_TAGS_PER_NODE

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onBlur={saveWhenFocusMovesAway}
      // Escape anywhere in the panel closes it without saving. An open
      // dropdown handles its own Escape first, so it closes only the list.
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
      className={cn(
        floatingPanelClasses,
        'pop-in absolute z-20 flex w-64 -translate-x-1/2 -translate-y-1/2 flex-col gap-2 p-2.5',
      )}
      style={{ left: x, top: y }}
    >
      <input
        ref={inputRef}
        aria-label="Thought text"
        value={draftTitle}
        onChange={(event) => setDraftTitle(event.target.value)}
        className="rounded-lg border border-gold-300/50 bg-ink/5 px-3 py-2 text-xs text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      />
      <div className="flex flex-col gap-1.5">
        {node.tags.length > 0 && (
          <ul aria-label="Tags" className="flex flex-wrap gap-1">
            {node.tags.map((tag) => (
              <li
                key={tag.label}
                className="flex max-w-full items-center gap-0.5 rounded-full border border-gold-300/40 bg-gold-300/10 py-0.5 pr-0.5 pl-1 text-[10px] font-medium text-accent-strong"
              >
                <HoverPopover
                  content={
                    <span className="whitespace-pre-wrap">
                      {tag.note || 'Click to add a note'}
                    </span>
                  }
                >
                  <button
                    type="button"
                    onClick={() => toggleNote(tag)}
                    aria-expanded={noteTag === tag.label}
                    aria-label={`Note for the tag ${tag.label}`}
                    className="flex min-w-0 items-center gap-1 rounded-full px-1 hover:bg-ink/10 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <span className="truncate">{tag.label}</span>
                    {tag.note && (
                      <span
                        className="size-1 shrink-0 rounded-full bg-current"
                        aria-hidden
                      />
                    )}
                  </button>
                </HoverPopover>
                <HoverPopover content="Remove tag">
                  <button
                    type="button"
                    onClick={() => removeTag(tag.label)}
                    aria-label={`Remove the tag ${tag.label}`}
                    className="grid size-4 shrink-0 place-items-center rounded-full hover:bg-ink/15 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <X className="size-2.5" aria-hidden />
                  </button>
                </HoverPopover>
              </li>
            ))}
          </ul>
        )}
        {noteTag !== null && (
          <textarea
            aria-label={`Note for the tag ${noteTag}`}
            value={draftNote}
            rows={2}
            maxLength={TAG_NOTE_MAX_LENGTH}
            onChange={(event) => setDraftNote(event.target.value)}
            onBlur={saveNote}
            // The panel is still open, so the box is ready to type in.
            autoFocus
            placeholder={`Shown when you hover "${noteTag}"`}
            className="resize-none rounded-lg border border-ink/10 bg-ink/5 px-3 py-1.5 text-[11px] text-ink placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          />
        )}
        <input
          aria-label="Add a tag"
          value={draftTag}
          maxLength={TAG_MAX_LENGTH}
          disabled={hasMostTags}
          onChange={(event) => setDraftTag(event.target.value)}
          onKeyDown={handleTagKeyDown}
          placeholder={
            hasMostTags
              ? `Up to ${MAX_TAGS_PER_NODE} tags`
              : 'Add a tag, then press Enter'
          }
          className="rounded-lg border border-ink/10 bg-ink/5 px-3 py-1.5 text-[11px] text-ink placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
        />
      </div>
      <div className="flex items-center justify-end gap-2">
        <Dropdown
          label="Kind of thought"
          value={node.kind as ChildNodeKind}
          options={kindOptions}
          onChange={onChangeKind}
          className="min-w-0 flex-1"
        />
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete this thought and everything under it"
          title="Delete this thought and everything under it"
          className="grid size-8 place-items-center rounded-lg text-slate-300 hover:bg-red-500/20 hover:text-red-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
        <button
          type="submit"
          className="rounded-lg bg-gold-300 px-3 py-1.5 text-xs font-semibold text-on-gold hover:bg-gold-200"
        >
          Done
        </button>
      </div>
    </form>
  )
}
