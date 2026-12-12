import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import Button from '@/components/Button'
import type { Tree } from '@/models/tree'
import { cn } from '@/utils/cn'
import TreeOutline from './TreeOutline'
import TreeReadOnlyMap from './TreeReadOnlyMap'

type TreeDetailProps = {
  tree: Tree
  onDelete: () => void
}

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-300'

/**
 * A look inside one tree, with nothing to edit: the tree as it is drawn on
 * the canvas, and everything written in it. Below the name are the ways to
 * open it, or to delete it after a question. The tree stays in view while
 * you decide, so you can see what you are deleting.
 */
export default function TreeDetail({ tree, onDelete }: TreeDetailProps) {
  const [isAsking, setIsAsking] = useState(false)
  const deleteButtonRef = useRef<HTMLButtonElement>(null)
  const shouldRestoreFocusRef = useRef(false)
  // Every node but the center is a thought.
  const thoughtCount = Object.keys(tree.nodesById).length - 1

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

  return (
    <article aria-label={`${tree.name}, preview`} className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-serif text-2xl font-semibold text-white">
            {tree.name}
          </h2>
          <p className="text-xs text-slate-400">
            {thoughtCount === 1 ? '1 thought' : `${thoughtCount} thoughts`}
          </p>
        </div>

        {!isAsking && (
          <div className="flex items-center gap-2">
            <Button to={`/trees/${tree.id}`}>Open tree</Button>
            <button
              ref={deleteButtonRef}
              type="button"
              onClick={() => setIsAsking(true)}
              className={cn(
                'pressable inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-200 sm:py-2 sm:text-[11px]',
                focusRing,
              )}
            >
              <Trash2 className="size-3.5" aria-hidden />
              Delete tree
            </button>
          </div>
        )}
      </div>

      {isAsking && (
        <div
          role="group"
          aria-label={`Delete ${tree.name}?`}
          // Escape means "never mind", like in the editor on the canvas.
          onKeyDown={(event) => event.key === 'Escape' && cancel()}
          className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3"
        >
          <p className="min-w-0 flex-1 text-sm text-slate-200">
            Delete this tree for good? It cannot be brought back.
          </p>
          <button
            type="button"
            onClick={onDelete}
            className={cn(
              'pressable rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-400',
              focusRing,
            )}
          >
            Delete for good
          </button>
          <button
            type="button"
            // The safe choice has the focus, so a stray Enter keeps the tree.
            autoFocus
            onClick={cancel}
            className={cn(
              'pressable rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/10',
              focusRing,
            )}
          >
            Keep
          </button>
        </div>
      )}

      <div className="mt-4 space-y-5">
        <TreeReadOnlyMap tree={tree} />
        <TreeOutline tree={tree} />
      </div>
    </article>
  )
}
