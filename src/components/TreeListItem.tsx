import { useEffect, useId, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import TreePreview from '@/components/TreePreview'
import type { Tree } from '@/models/tree'
import { cn } from '@/utils/cn'

type TreeListItemProps = {
  tree: Tree
  onDelete: () => void
}

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'

/**
 * One tree in the list: a link to open it, with a small picture to tell it
 * apart from the others, and a button to delete it. A deleted tree is gone
 * for good, so the button asks first.
 */
export default function TreeListItem({ tree, onDelete }: TreeListItemProps) {
  const { id: treeId, name: treeName } = tree
  const nameId = useId()
  const detailsId = useId()
  // Every node but the center is a thought.
  const thoughtCount = Object.keys(tree.nodesById).length - 1

  const [isAsking, setIsAsking] = useState(false)
  const deleteButtonRef = useRef<HTMLButtonElement>(null)
  const shouldRestoreFocusRef = useRef(false)

  // Cancelling removes the button that had the focus, so give it back to
  // the one that opened the question.
  useEffect(() => {
    if (isAsking || !shouldRestoreFocusRef.current) return
    shouldRestoreFocusRef.current = false
    deleteButtonRef.current?.focus()
  }, [isAsking])

  function cancel() {
    shouldRestoreFocusRef.current = true
    setIsAsking(false)
  }

  if (isAsking) {
    return (
      <div
        role="group"
        aria-label={`Delete ${treeName}?`}
        // Escape means "never mind", like in the editor on the canvas.
        onKeyDown={(event) => event.key === 'Escape' && cancel()}
        className="flex items-center gap-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2.5"
      >
        <p className="min-w-0 flex-1 text-sm text-slate-200">
          Delete <strong className="font-semibold">{treeName}</strong> for good?
        </p>
        <button
          type="button"
          onClick={onDelete}
          className={cn(
            'rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-400',
            focusRing,
          )}
        >
          Delete
        </button>
        <button
          type="button"
          // The safe choice has the focus, so a stray Enter keeps the tree.
          autoFocus
          onClick={cancel}
          className={cn(
            'rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10',
            focusRing,
          )}
        >
          Keep
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        to={`/trees/${treeId}`}
        // The name is the link's name, and the count is extra detail.
        aria-labelledby={nameId}
        aria-describedby={detailsId}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-4 rounded-xl border border-white/10 bg-white/5 p-2 pr-4 text-white transition-colors hover:border-white/20 hover:bg-white/10',
          focusRing,
        )}
      >
        <TreePreview tree={tree} />
        <span className="min-w-0 flex-1">
          <span id={nameId} className="block truncate text-sm font-semibold">
            {treeName}
          </span>
          <span id={detailsId} className="mt-0.5 block text-xs text-slate-400">
            {thoughtCount === 1 ? '1 thought' : `${thoughtCount} thoughts`}
          </span>
        </span>
      </Link>
      <button
        ref={deleteButtonRef}
        type="button"
        onClick={() => setIsAsking(true)}
        aria-label={`Delete ${treeName}`}
        title={`Delete ${treeName}`}
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-red-500/15 hover:text-red-300',
          focusRing,
        )}
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </div>
  )
}
