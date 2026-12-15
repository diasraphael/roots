import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { childKinds, getChildKindDetails } from '@/data/nodeKinds'
import {
  DESCRIPTION_MAX_LENGTH,
  MAX_TAGS_PER_NODE,
  TAG_MAX_LENGTH,
  TAG_NOTE_MAX_LENGTH,
  type ChildNodeKind,
  type Tree,
  type TreeNode,
} from '@/models/tree'
import { cn } from '@/utils/cn'
import { tint } from '@/utils/tint'
import { floatingPanelClasses } from './styles'

type NodePanelProps = {
  tree: Tree
  /** The thought being edited. */
  node: TreeNode
  onRename: (title: string) => void
  onChangeDescription: (description: string) => void
  onChangeKind: (kind: ChildNodeKind) => void
  onAddTag: (tag: string, note: string) => void
  onRemoveTag: (tag: string) => void
  onChangeTagNote: (tag: string, note: string) => void
  /** Adds a thought under this one, and opens it. */
  onAddChild: () => void
  /** Opens another thought, like one of the thoughts under this one. */
  onSelectNode: (nodeId: string) => void
  onDelete: () => void
  onClose: () => void
}

const sectionTitleClasses =
  'text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase'
const fieldClasses =
  'w-full rounded-lg border border-ink/10 bg-ink/5 px-3 py-2 text-xs text-ink placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50'

/**
 * The side window for one thought, opened by clicking it. It has room for
 * everything about the thought: its text, a longer description, its kind, its
 * tags with their notes, and the thoughts under it.
 *
 * Text is kept when a box loses focus, and again whenever the window goes away
 * (it is closed, or another thought is chosen). That second way matters because
 * some browsers do not move the focus when a button is clicked, so a box may
 * never lose it. Escape closes the window and leaves out what was typed but not
 * kept yet.
 */
export default function NodePanel({
  tree,
  node,
  onRename,
  onChangeDescription,
  onChangeKind,
  onAddTag,
  onRemoveTag,
  onChangeTagNote,
  onAddChild,
  onSelectNode,
  onDelete,
  onClose,
}: NodePanelProps) {
  const idPrefix = useId()
  const titleRef = useRef<HTMLInputElement>(null)
  const [draftTitle, setDraftTitle] = useState(node.title)
  const [draftDescription, setDraftDescription] = useState(node.description)
  const tagBoxRef = useRef<HTMLInputElement>(null)
  // The tag being written, with its note, before it is added.
  const [draftTag, setDraftTag] = useState('')
  const [draftTagNote, setDraftTagNote] = useState('')
  // The tag whose note is open for editing, if any.
  const [editingTag, setEditingTag] = useState<string | null>(null)
  // Notes being written, by tag. A tag not in here shows its saved note.
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({})

  // The boxes follow the thought when it changes from outside, such as by
  // undo. This is done while drawing, since an effect would draw twice.
  const [shownTitle, setShownTitle] = useState(node.title)
  if (shownTitle !== node.title) {
    setShownTitle(node.title)
    setDraftTitle(node.title)
  }
  const [shownDescription, setShownDescription] = useState(node.description)
  if (shownDescription !== node.description) {
    setShownDescription(node.description)
    setDraftDescription(node.description)
  }

  // A thought just opened has its text ready to be typed over. Another thought
  // opens as a new panel, since the panel is keyed by the thought.
  useEffect(() => {
    // Focusing would make the browser scroll on its own, and the canvas jump.
    titleRef.current?.focus({ preventScroll: true })
    titleRef.current?.select()
  }, [])

  // Escape closes the window without keeping what is typed.
  const isDiscarding = useRef(false)
  const keepEverything = useRef(() => {})
  useEffect(() => {
    keepEverything.current = () => {
      const title = draftTitle.trim()
      if (title !== '' && title !== node.title) onRename(title)
      if (draftDescription !== node.description) {
        onChangeDescription(draftDescription)
      }
      for (const [tag, note] of Object.entries(draftNotes)) {
        onChangeTagNote(tag, note)
      }
      if (draftTag.trim() !== '') onAddTag(draftTag, draftTagNote)
    }
  })
  useEffect(
    () => () => {
      if (!isDiscarding.current) keepEverything.current()
    },
    [],
  )

  const kind = node.kind as ChildNodeKind
  const children = node.childIds.map((childId) => tree.nodesById[childId])
  const hasMostTags = node.tags.length >= MAX_TAGS_PER_NODE

  function saveTitle() {
    const title = draftTitle.trim()
    // An empty title would leave a thought nobody can see, so keep the old one.
    if (title === '') setDraftTitle(node.title)
    else if (title !== node.title) onRename(title)
  }

  /** Adds the tag with its note, and is ready for the next one. */
  function addDraftTag(event: FormEvent) {
    event.preventDefault()
    if (draftTag.trim() === '') return
    onAddTag(draftTag, draftTagNote)
    setDraftTag('')
    setDraftTagNote('')
    tagBoxRef.current?.focus({ preventScroll: true })
  }

  function saveNote(tag: string) {
    if (draftNotes[tag] === undefined) return
    onChangeTagNote(tag, draftNotes[tag])
    setDraftNotes(({ [tag]: _saved, ...others }) => others)
  }

  /** Closes the note of a tag, keeping what was written. */
  function finishNote(tag: string) {
    saveNote(tag)
    setEditingTag(null)
  }

  return (
    <aside
      aria-label="Edit thought"
      // Escape closes the window without keeping what was typed and not saved.
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          isDiscarding.current = true
          onClose()
        }
      }}
      className={cn(
        floatingPanelClasses,
        'pop-in absolute inset-x-3 bottom-3 z-30 flex max-h-[min(34rem,calc(100dvh-8rem))] flex-col md:inset-x-auto md:top-32 md:right-3 md:bottom-auto md:max-h-[calc(100dvh-9rem)] md:w-88',
      )}
    >
      <header className="flex items-center gap-2 border-b border-ink/10 px-4 py-3">
        <Pencil className="size-3.5 text-accent" aria-hidden />
        <h2 className="flex-1 font-serif text-base font-semibold text-ink">
          Edit thought
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          title="Close"
          className="grid size-7 place-items-center rounded-lg text-slate-300 hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <X className="size-4" aria-hidden />
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-3.5">
        <section className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-title`} className={sectionTitleClasses}>
            Title
          </label>
          <input
            ref={titleRef}
            id={`${idPrefix}-title`}
            aria-label="Thought text"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            onBlur={saveTitle}
            onKeyDown={(event) => {
              // Enter keeps the text and closes, so a new thought can be
              // named and left in one go.
              if (event.key === 'Enter') {
                event.preventDefault()
                onClose()
              }
            }}
            className={cn(fieldClasses, 'border-gold-300/50 font-medium')}
          />
        </section>

        <section className="flex flex-col gap-1.5">
          <label
            htmlFor={`${idPrefix}-description`}
            className={sectionTitleClasses}
          >
            Description
          </label>
          <textarea
            id={`${idPrefix}-description`}
            value={draftDescription}
            rows={3}
            maxLength={DESCRIPTION_MAX_LENGTH}
            onChange={(event) => setDraftDescription(event.target.value)}
            onBlur={() => onChangeDescription(draftDescription)}
            placeholder="More about this thought…"
            className={cn(fieldClasses, 'resize-y leading-relaxed')}
          />
        </section>

        <section className="flex flex-col gap-1.5">
          <h3 className={sectionTitleClasses}>Type</h3>
          <div
            role="group"
            aria-label="Kind of thought"
            className="flex flex-wrap gap-1.5"
          >
            {childKinds.map((option) => {
              const Icon = option.icon
              const isSelected = option.kind === kind
              return (
                <button
                  key={option.kind}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onChangeKind(option.kind)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-ink/30 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                    isSelected
                      ? 'border-transparent text-ink'
                      : 'border-ink/10',
                  )}
                  style={
                    isSelected
                      ? {
                          backgroundColor: `${option.color}26`,
                          boxShadow: `inset 0 0 0 1px ${option.color}99`,
                        }
                      : undefined
                  }
                >
                  <Icon
                    className="tint-text size-3.5"
                    style={tint(option.color)}
                    aria-hidden
                  />
                  {option.label}
                </button>
              )
            })}
          </div>
        </section>

        <section className="flex flex-col gap-2.5">
          <h3 className={sectionTitleClasses}>
            Tags{node.tags.length > 0 && ` (${node.tags.length})`}
          </h3>
          {node.tags.length > 0 && (
            <ul aria-label="Tags" className="flex flex-col gap-2.5">
              {node.tags.map((tag) => (
                <li
                  key={tag.label}
                  className="rounded-xl border border-ink/10 bg-ink/[0.04] px-3 py-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="min-w-0 text-xs font-semibold wrap-break-word text-accent-strong">
                      {tag.label}
                    </h4>
                    <div className="-mt-1 -mr-1.5 flex shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingTag(tag.label)}
                        aria-label={`Edit the note of the tag ${tag.label}`}
                        title="Edit note"
                        className="grid size-6 place-items-center rounded-md text-slate-400 hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <Pencil className="size-3" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveTag(tag.label)}
                        aria-label={`Remove the tag ${tag.label}`}
                        title="Remove tag"
                        className="grid size-6 place-items-center rounded-md text-slate-400 hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <X className="size-3.5" aria-hidden />
                      </button>
                    </div>
                  </div>
                  {editingTag === tag.label ? (
                    <textarea
                      ref={(box) => box?.focus({ preventScroll: true })}
                      aria-label={`Note for the tag ${tag.label}`}
                      value={draftNotes[tag.label] ?? tag.note}
                      rows={3}
                      maxLength={TAG_NOTE_MAX_LENGTH}
                      onChange={(event) =>
                        setDraftNotes({
                          ...draftNotes,
                          [tag.label]: event.target.value,
                        })
                      }
                      onBlur={() => finishNote(tag.label)}
                      placeholder="A note about this tag"
                      className={cn(
                        fieldClasses,
                        'mt-1.5 resize-y leading-relaxed',
                      )}
                    />
                  ) : tag.note !== '' ? (
                    <p className="mt-1 text-xs leading-relaxed whitespace-pre-wrap text-ink">
                      {tag.note}
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingTag(tag.label)}
                      className="mt-1 cursor-pointer text-[11px] text-slate-400 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      Add a note
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <form
            aria-label="Add a tag"
            onSubmit={addDraftTag}
            className="flex flex-col gap-2 rounded-xl border border-dashed border-ink/20 p-3"
          >
            <input
              ref={tagBoxRef}
              aria-label="Tag name"
              value={draftTag}
              maxLength={TAG_MAX_LENGTH}
              disabled={hasMostTags}
              onChange={(event) => setDraftTag(event.target.value)}
              placeholder={
                hasMostTags ? `Up to ${MAX_TAGS_PER_NODE} tags` : 'Tag name'
              }
              className={cn(fieldClasses, 'font-medium')}
            />
            <textarea
              aria-label="Note for the new tag"
              value={draftTagNote}
              rows={2}
              maxLength={TAG_NOTE_MAX_LENGTH}
              disabled={hasMostTags}
              onChange={(event) => setDraftTagNote(event.target.value)}
              placeholder="Note (optional)"
              className={cn(fieldClasses, 'resize-y leading-relaxed')}
            />
            <button
              type="submit"
              disabled={hasMostTags || draftTag.trim() === ''}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-ink/15 px-3 py-1.5 text-[11px] font-semibold text-ink hover:bg-ink/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Plus className="size-3.5" aria-hidden />
              Add tag
            </button>
          </form>
        </section>

        {children.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <h3 className={sectionTitleClasses}>
              Under this ({children.length})
            </h3>
            <ul className="flex flex-col gap-1">
              {children.map((child) => {
                const { color, icon: ChildIcon } = getChildKindDetails(
                  child.kind as ChildNodeKind,
                )
                return (
                  <li key={child.id}>
                    <button
                      type="button"
                      onClick={() => onSelectNode(child.id)}
                      aria-label={`Go to ${child.title}`}
                      className="flex w-full items-center gap-2 rounded-lg border border-ink/10 bg-ink/[0.03] px-2.5 py-1.5 text-left text-xs text-slate-200 hover:border-ink/25 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <ChildIcon
                        className="tint-text size-3.5 shrink-0"
                        style={tint(color)}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {child.title}
                      </span>
                      {child.tags.length > 0 && (
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {child.tags.length}{' '}
                          {child.tags.length === 1 ? 'tag' : 'tags'}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>

      <footer className="flex items-center gap-2 border-t border-ink/10 px-4 py-3">
        <button
          type="button"
          onClick={onAddChild}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gold-300 px-3 py-2 text-xs font-semibold text-on-gold hover:bg-gold-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Plus className="size-3.5" aria-hidden />
          Add child
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete this thought and everything under it"
          title="Delete this thought and everything under it"
          className="grid size-9 shrink-0 place-items-center rounded-xl border border-red-300/30 text-red-300 hover:bg-red-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Trash2 className="size-4" aria-hidden />
        </button>
      </footer>
    </aside>
  )
}
