import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { childKinds, getChildKindDetails } from '@/data/nodeKinds'
import {
  DESCRIPTION_MAX_LENGTH,
  MAX_TAGS_PER_NODE,
  TAG_MAX_LENGTH,
  TAG_NOTE_MAX_LENGTH,
  type ChildNodeKind,
  type NodeTag,
  type NodeTamil,
  type TagVersion,
  type Tree,
  type TreeNode,
} from '@/models/tree'
import { cn } from '@/utils/cn'
import { tint } from '@/utils/tint'
import LanguageTabs, { type TagLanguage } from './LanguageTabs'
import { fieldClasses, floatingPanelClasses, tagFieldClasses } from './styles'
import TagCard, { type TagDraft } from './TagCard'

type NodePanelProps = {
  tree: Tree
  /** The thought being edited. */
  node: TreeNode
  onRename: (title: string) => void
  onChangeDescription: (description: string) => void
  onChangeTamil: (tamil: NodeTamil) => void
  /** True while the panel fades out after being closed. It can no longer be used. */
  isClosing?: boolean
  /** True while the canvas is shown in Tamil, so the panel opens on Tamil too. */
  opensInTamil?: boolean
  onChangeKind: (kind: ChildNodeKind) => void
  onAddTag: (tag: string, note: string, tamil: TagVersion) => void
  onRemoveTag: (tag: string) => void
  onChangeTagNote: (tag: string, note: string) => void
  onChangeTagTamil: (tag: string, tamil: TagVersion) => void
  /** Adds a thought under this one, and opens it. */
  onAddChild: () => void
  /** Opens another thought, like one of the thoughts under this one. */
  onSelectNode: (nodeId: string) => void
  onDelete: () => void
  onClose: () => void
}

const sectionTitleClasses =
  'text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase'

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
  onChangeTamil,
  opensInTamil = false,
  isClosing = false,
  onChangeKind,
  onAddTag,
  onRemoveTag,
  onChangeTagNote,
  onChangeTagTamil,
  onAddChild,
  onSelectNode,
  onDelete,
  onClose,
}: NodePanelProps) {
  const idPrefix = useId()
  const titleRef = useRef<HTMLInputElement>(null)
  const [draftTitle, setDraftTitle] = useState(node.title)
  const [draftDescription, setDraftDescription] = useState(node.description)
  // The Tamil title and description. The English ones show until the Tamil tab
  // is chosen, and the tabs are only there once there is a Tamil version, or
  // one is asked for.
  const [draftTamilTitle, setDraftTamilTitle] = useState(
    node.tamil?.title ?? '',
  )
  const [draftTamilDescription, setDraftTamilDescription] = useState(
    node.tamil?.description ?? '',
  )
  const [language, setLanguage] = useState<TagLanguage>(
    opensInTamil && node.tamil ? 'tamil' : 'english',
  )
  const [hasTamilRequested, setHasTamilRequested] = useState(false)
  const tamilTitleRef = useRef<HTMLInputElement>(null)
  const focusTamilTitle = useRef(false)
  const tagBoxRef = useRef<HTMLInputElement>(null)
  // The tag being written, with its note, before it is added.
  const [draftTag, setDraftTag] = useState('')
  const [draftTagNote, setDraftTagNote] = useState('')
  const [draftTamilLabel, setDraftTamilLabel] = useState('')
  const [draftTamilNote, setDraftTamilNote] = useState('')
  const [newTagLanguage, setNewTagLanguage] = useState<TagLanguage>('english')
  // The new tag shows the English boxes only, until a Tamil version is asked for.
  const [hasNewTamil, setHasNewTamil] = useState(false)
  // Tags open for editing, with what is being written. A tag not in here is
  // shown as it is saved.
  const [drafts, setDrafts] = useState<Record<string, TagDraft>>({})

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

  const [shownTamilTitle, setShownTamilTitle] = useState(
    node.tamil?.title ?? '',
  )
  if (shownTamilTitle !== (node.tamil?.title ?? '')) {
    setShownTamilTitle(node.tamil?.title ?? '')
    setDraftTamilTitle(node.tamil?.title ?? '')
  }
  const [shownTamilDescription, setShownTamilDescription] = useState(
    node.tamil?.description ?? '',
  )
  if (shownTamilDescription !== (node.tamil?.description ?? '')) {
    setShownTamilDescription(node.tamil?.description ?? '')
    setDraftTamilDescription(node.tamil?.description ?? '')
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
      saveTamil()
      for (const label of Object.keys(drafts)) saveDraft(label)
      if (draftTag.trim() !== '') {
        onAddTag(draftTag, draftTagNote, {
          label: draftTamilLabel,
          note: draftTamilNote,
        })
      }
    }
  })
  // What is typed is kept as soon as the panel starts to close, not when it
  // has finished leaving, so the card shows the new text at once. If the panel
  // is brought back, what is typed after that is kept when it goes for good.
  const hasKept = useRef(false)
  useEffect(() => {
    if (!isClosing) {
      hasKept.current = false
    } else if (!isDiscarding.current && !hasKept.current) {
      hasKept.current = true
      keepEverything.current()
    }
  }, [isClosing])
  useEffect(
    () => () => {
      if (!isDiscarding.current && !hasKept.current) keepEverything.current()
    },
    [],
  )

  // The tags there when the panel opened are just there. Later ones grow in.
  const [firstTagLabels, setFirstTagLabels] = useState(
    () => new Set(node.tags.map((tag) => tag.label)),
  )

  const kind = node.kind as ChildNodeKind
  const children = node.childIds.map((childId) => tree.nodesById[childId])
  const hasMostTags = node.tags.length >= MAX_TAGS_PER_NODE

  /** Keeps the Tamil title and description. Nothing changes where they are the same. */
  function saveTamil() {
    onChangeTamil({
      title: draftTamilTitle,
      description: draftTamilDescription,
    })
  }

  const showTamil =
    node.tamil !== undefined ||
    hasTamilRequested ||
    draftTamilTitle !== '' ||
    draftTamilDescription !== ''
  const isTamil = showTamil && language === 'tamil'

  /** Enter keeps the text and closes, so a new thought can be named and left in one go. */
  function closeOnEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      onClose()
    }
  }

  function saveTitle() {
    const title = draftTitle.trim()
    // An empty title would leave a thought nobody can see, so keep the old one.
    if (title === '') setDraftTitle(node.title)
    else if (title !== node.title) onRename(title)
  }

  // Asking for a Tamil version opens its title, ready to be typed in.
  useEffect(() => {
    if (!focusTamilTitle.current) return
    focusTamilTitle.current = false
    tamilTitleRef.current?.focus({ preventScroll: true })
  })

  // After a tag is added the English tab and its name box are ready again.
  const focusNameBox = useRef(false)
  useEffect(() => {
    if (!focusNameBox.current) return
    focusNameBox.current = false
    tagBoxRef.current?.focus({ preventScroll: true })
  })

  /** Adds the tag with its notes, and is ready for the next one. */
  function addDraftTag(event: FormEvent) {
    event.preventDefault()
    if (draftTag.trim() === '') return
    onAddTag(draftTag, draftTagNote, {
      label: draftTamilLabel,
      note: draftTamilNote,
    })
    setDraftTag('')
    setDraftTagNote('')
    setDraftTamilLabel('')
    setDraftTamilNote('')
    setNewTagLanguage('english')
    setHasNewTamil(false)
    focusNameBox.current = true
  }

  function startEditing(tag: NodeTag) {
    setDrafts((current) => ({
      ...current,
      [tag.label]: {
        note: tag.note,
        tamilLabel: tag.tamil?.label ?? '',
        tamilNote: tag.tamil?.note ?? '',
      },
    }))
  }

  /** Keeps what was written for a tag. Nothing changes where it is the same. */
  function saveDraft(label: string) {
    const draft = drafts[label]
    if (!draft) return
    onChangeTagNote(label, draft.note)
    onChangeTagTamil(label, { label: draft.tamilLabel, note: draft.tamilNote })
  }

  /** Closes a tag card, keeping what was written. */
  function finishEditing(label: string) {
    saveDraft(label)
    setDrafts(({ [label]: _saved, ...others }) => others)
  }

  // A Tamil version already typed stays in view, even if it was not asked for.
  const showNewTamil =
    hasNewTamil || draftTamilLabel !== '' || draftTamilNote !== ''
  const filledNewTagLanguages: TagLanguage[] = []
  if (draftTag !== '' || draftTagNote !== '')
    filledNewTagLanguages.push('english')
  if (draftTamilLabel !== '' || draftTamilNote !== '') {
    filledNewTagLanguages.push('tamil')
  }

  return (
    <aside
      aria-label="Edit thought"
      inert={isClosing}
      // Escape closes the window without keeping what was typed and not saved.
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          isDiscarding.current = true
          onClose()
        }
      }}
      className={cn(
        floatingPanelClasses,
        isClosing ? 'pop-out' : 'pop-in',
        'absolute inset-x-3 bottom-3 z-30 flex max-h-[min(34rem,calc(100dvh-8rem))] flex-col md:inset-x-auto md:top-32 md:right-3 md:bottom-auto md:max-h-[calc(100dvh-9rem)] md:w-88',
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
        {showTamil && (
          <LanguageTabs
            value={isTamil ? 'tamil' : 'english'}
            onChange={setLanguage}
            className="fade-in-quick self-start"
          />
        )}

        <section className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-title`} className={sectionTitleClasses}>
            Title
          </label>
          <input
            ref={titleRef}
            id={`${idPrefix}-title`}
            aria-label="Thought text"
            hidden={isTamil}
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            onBlur={saveTitle}
            onKeyDown={closeOnEnter}
            className={cn(
              fieldClasses,
              'fade-in-quick border-gold-300/50 font-medium',
            )}
          />
          {showTamil && (
            <input
              ref={tamilTitleRef}
              lang="ta"
              aria-label="Thought text in Tamil"
              hidden={!isTamil}
              value={draftTamilTitle}
              onChange={(event) => setDraftTamilTitle(event.target.value)}
              onBlur={saveTamil}
              onKeyDown={closeOnEnter}
              placeholder="Title in Tamil"
              className={cn(
                tagFieldClasses,
                'fade-in-quick border-gold-300/50 font-medium',
              )}
            />
          )}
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
            hidden={isTamil}
            value={draftDescription}
            rows={3}
            maxLength={DESCRIPTION_MAX_LENGTH}
            onChange={(event) => setDraftDescription(event.target.value)}
            onBlur={() => onChangeDescription(draftDescription)}
            placeholder="More about this thought…"
            className={cn(
              fieldClasses,
              'fade-in-quick resize-y leading-relaxed',
            )}
          />
          {showTamil && (
            <textarea
              lang="ta"
              aria-label="Description in Tamil"
              hidden={!isTamil}
              value={draftTamilDescription}
              rows={3}
              maxLength={DESCRIPTION_MAX_LENGTH}
              onChange={(event) => setDraftTamilDescription(event.target.value)}
              onBlur={saveTamil}
              placeholder="Description in Tamil"
              className={cn(
                tagFieldClasses,
                'fade-in-quick resize-y leading-relaxed',
              )}
            />
          )}
          {!showTamil && (
            <button
              type="button"
              aria-label="Add Tamil version of the thought"
              onClick={() => {
                setHasTamilRequested(true)
                setLanguage('tamil')
                focusTamilTitle.current = true
              }}
              className="cursor-pointer self-start text-[11px] text-slate-400 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              Add Tamil version
            </button>
          )}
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
                <TagCard
                  key={tag.label}
                  tag={tag}
                  isNew={!firstTagLabels.has(tag.label)}
                  draft={drafts[tag.label]}
                  onStartEdit={() => startEditing(tag)}
                  onChangeDraft={(draft) =>
                    setDrafts((current) => ({
                      ...current,
                      [tag.label]: draft,
                    }))
                  }
                  onFinishEdit={() => finishEditing(tag.label)}
                  onRemove={() => {
                    // Added again later, the same name is new again.
                    setFirstTagLabels((labels) => {
                      const rest = new Set(labels)
                      rest.delete(tag.label)
                      return rest
                    })
                    onRemoveTag(tag.label)
                  }}
                />
              ))}
            </ul>
          )}
          <form
            aria-label="Add a tag"
            onSubmit={addDraftTag}
            className="flex flex-col gap-2 rounded-xl border border-dashed border-ink/20 p-3"
          >
            {showNewTamil && (
              <LanguageTabs
                value={newTagLanguage}
                onChange={setNewTagLanguage}
                filled={filledNewTagLanguages}
                className="fade-in-quick self-start"
              />
            )}
            <div hidden={newTagLanguage !== 'english'} className="contents">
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
                className={cn(tagFieldClasses, 'fade-in-quick font-medium')}
              />
              <textarea
                aria-label="Note for the new tag"
                value={draftTagNote}
                rows={3}
                maxLength={TAG_NOTE_MAX_LENGTH}
                disabled={hasMostTags}
                onChange={(event) => setDraftTagNote(event.target.value)}
                placeholder="Note (optional)"
                className={cn(
                  tagFieldClasses,
                  'fade-in-quick resize-y leading-relaxed',
                )}
              />
            </div>
            <div hidden={newTagLanguage !== 'tamil'} className="contents">
              <input
                lang="ta"
                aria-label="Tag name in Tamil"
                value={draftTamilLabel}
                maxLength={TAG_MAX_LENGTH}
                disabled={hasMostTags}
                onChange={(event) => setDraftTamilLabel(event.target.value)}
                placeholder="Tag name in Tamil"
                className={cn(tagFieldClasses, 'fade-in-quick font-medium')}
              />
              <textarea
                lang="ta"
                aria-label="Note for the new tag in Tamil"
                value={draftTamilNote}
                rows={3}
                maxLength={TAG_NOTE_MAX_LENGTH}
                disabled={hasMostTags}
                onChange={(event) => setDraftTamilNote(event.target.value)}
                placeholder="Note in Tamil (optional)"
                className={cn(
                  tagFieldClasses,
                  'fade-in-quick resize-y leading-relaxed',
                )}
              />
            </div>
            {showNewTamil &&
              newTagLanguage === 'tamil' &&
              draftTag.trim() === '' && (
                <p className="text-[11px] text-slate-400">
                  A tag also needs its English name.
                </p>
              )}
            {!showNewTamil && (
              <button
                type="button"
                disabled={hasMostTags}
                aria-label="Add Tamil version of the tag"
                onClick={() => {
                  setHasNewTamil(true)
                  setNewTagLanguage('tamil')
                }}
                className="cursor-pointer self-start text-[11px] text-slate-400 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                Add Tamil version
              </button>
            )}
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
