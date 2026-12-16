import { useState, type FocusEvent } from 'react'
import { Pencil, X } from 'lucide-react'
import {
  TAG_MAX_LENGTH,
  TAG_NOTE_MAX_LENGTH,
  type NodeTag,
} from '@/models/tree'
import { cn } from '@/utils/cn'
import { canAnimate } from '@/utils/motion'
import { tagFieldClasses } from './styles'
import LanguageTabs, { type TagLanguage } from './LanguageTabs'

/** How long a removed card shrinks for. It matches `.shrink-out` in the CSS. */
const REMOVE_MS = 200

/** What is being written for a tag whose card is open for editing. */
export type TagDraft = {
  note: string
  tamilLabel: string
  tamilNote: string
}

const iconButtonClasses =
  'grid size-6 place-items-center rounded-md text-slate-400 hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent'

type TagCardProps = {
  tag: NodeTag
  /** True for a tag added just now, which grows in. */
  isNew?: boolean
  /** What is being written, or undefined while the card is only shown. */
  draft: TagDraft | undefined
  onStartEdit: () => void
  onChangeDraft: (draft: TagDraft) => void
  /** The editing is over, because the focus left the boxes. */
  onFinishEdit: () => void
  onRemove: () => void
}

/**
 * One tag as a card: its name above its note, in English or in Tamil, as the
 * tabs choose. On the English tab only the note can be edited, since the
 * English name is what the tag is known by. On the Tamil tab the name and the
 * note both can.
 */
export default function TagCard({
  tag,
  isNew = false,
  draft,
  onStartEdit,
  onChangeDraft,
  onFinishEdit,
  onRemove,
}: TagCardProps) {
  const [language, setLanguage] = useState<TagLanguage>('english')
  const [isRemoving, setIsRemoving] = useState(false)
  const isEditing = draft !== undefined
  // A tag with no Tamil looks plain, the way a card is by default. The tabs
  // come with a Tamil version, and while editing, so one can be written.
  const showTabs = tag.tamil !== undefined || isEditing
  const isTamil = showTabs && language === 'tamil'

  const title = isTamil ? tag.tamil?.label || tag.label : tag.label
  const note = isTamil ? (tag.tamil?.note ?? '') : tag.note

  /** The focus moving between the boxes of this card does not end the editing. */
  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) onFinishEdit()
  }

  /** The card shrinks away first, and then the tag is taken off. */
  function remove() {
    if (!canAnimate()) return onRemove()
    setIsRemoving(true)
    window.setTimeout(onRemove, REMOVE_MS)
  }

  const tabs = (
    <LanguageTabs
      value={isTamil ? 'tamil' : 'english'}
      onChange={setLanguage}
      className="fade-in-quick mt-2 self-start"
    />
  )

  return (
    <li
      inert={isRemoving}
      className={cn(
        'rounded-xl border border-ink/10 bg-ink/[0.04] px-3 py-2.5',
        isRemoving ? 'shrink-out' : isNew && 'pop-in',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h4
          lang={isTamil ? 'ta' : undefined}
          className="min-w-0 text-sm font-semibold wrap-break-word text-accent-strong"
        >
          {title}
        </h4>
        <div className="-mt-0.5 -mr-1.5 flex shrink-0">
          <button
            type="button"
            onClick={onStartEdit}
            aria-label={`Edit the tag ${tag.label}`}
            title="Edit"
            className={iconButtonClasses}
          >
            <Pencil className="size-3" aria-hidden />
          </button>
          <button
            type="button"
            onClick={remove}
            aria-label={`Remove the tag ${tag.label}`}
            title="Remove tag"
            className={iconButtonClasses}
          >
            <X className="size-3.5" aria-hidden />
          </button>
        </div>
      </div>

      {draft && (
        <div onBlur={handleBlur} className="flex flex-col">
          {tabs}
          <div className="mt-2 flex flex-col gap-1.5">
            {isTamil ? (
              <>
                <input
                  ref={(box) => box?.focus({ preventScroll: true })}
                  lang="ta"
                  aria-label={`Tamil name for the tag ${tag.label}`}
                  value={draft.tamilLabel}
                  maxLength={TAG_MAX_LENGTH}
                  onChange={(event) =>
                    onChangeDraft({ ...draft, tamilLabel: event.target.value })
                  }
                  placeholder="Tag name in Tamil"
                  className={cn(tagFieldClasses, 'fade-in-quick font-medium')}
                />
                <textarea
                  lang="ta"
                  aria-label={`Tamil note for the tag ${tag.label}`}
                  value={draft.tamilNote}
                  rows={3}
                  maxLength={TAG_NOTE_MAX_LENGTH}
                  onChange={(event) =>
                    onChangeDraft({ ...draft, tamilNote: event.target.value })
                  }
                  placeholder="Note in Tamil"
                  className={cn(
                    tagFieldClasses,
                    'fade-in-quick resize-y leading-relaxed',
                  )}
                />
              </>
            ) : (
              <textarea
                ref={(box) => box?.focus({ preventScroll: true })}
                aria-label={`Note for the tag ${tag.label}`}
                value={draft.note}
                rows={3}
                maxLength={TAG_NOTE_MAX_LENGTH}
                onChange={(event) =>
                  onChangeDraft({ ...draft, note: event.target.value })
                }
                placeholder="A note about this tag"
                className={cn(
                  tagFieldClasses,
                  'fade-in-quick resize-y leading-relaxed',
                )}
              />
            )}
          </div>
        </div>
      )}

      {!draft && (
        <div lang={isTamil ? 'ta' : undefined} className="flex flex-col">
          {showTabs && tabs}
          {note !== '' ? (
            <p className="fade-in-quick mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-ink">
              {note}
            </p>
          ) : (
            <button
              type="button"
              onClick={onStartEdit}
              lang="en"
              className="mt-1 cursor-pointer self-start text-[11px] text-slate-400 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
            >
              Add a note
            </button>
          )}
        </div>
      )}
    </li>
  )
}
