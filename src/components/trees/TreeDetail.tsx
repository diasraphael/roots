import Button from '@/components/Button'
import TreeNameField from '@/components/TreeNameField'
import type { Tree } from '@/models/tree'
import { countThoughts } from '@/models/treeOperations'
import { formatThoughtCount } from '@/utils/formatThoughtCount'
import TreeOutline from './TreeOutline'
import TreeReadOnlyMap from './TreeReadOnlyMap'
import { RemoveButton, RemoveQuestion } from './removal'
import { useRemoval } from './useRemoval'

type TreeDetailProps = {
  tree: Tree
  onRename: (name: string) => void
  onDelete: () => void
}

/**
 * A look inside one tree, with nothing to edit: the tree as it is drawn on
 * the canvas, and everything written in it. Below the name are the ways to
 * open it, or to delete it after a question. The tree stays in view while
 * you decide, so you can see what you are deleting.
 */
export default function TreeDetail({
  tree,
  onRename,
  onDelete,
}: TreeDetailProps) {
  const removal = useRemoval()

  return (
    <article aria-label={`${tree.name}, preview`} className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <TreeNameField variant="title" name={tree.name} onRename={onRename} />
          <p className="text-xs text-slate-400">
            {formatThoughtCount(countThoughts(tree))}
          </p>
        </div>

        {!removal.isAsking && (
          <div className="flex items-center gap-2">
            <Button to={`/trees/${tree.id}`}>Open tree</Button>
            <RemoveButton
              ref={removal.askButtonRef}
              label="Delete tree"
              onClick={removal.ask}
            />
          </div>
        )}
      </div>

      {removal.isAsking && (
        <RemoveQuestion
          label={`Delete ${tree.name}?`}
          message="Delete this tree for good? It cannot be brought back."
          confirmLabel="Delete for good"
          onConfirm={onDelete}
          onCancel={removal.cancel}
        />
      )}

      <div className="mt-4 space-y-5">
        <TreeReadOnlyMap tree={tree} />
        <TreeOutline tree={tree} />
      </div>
    </article>
  )
}
