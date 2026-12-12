import Button from '@/components/Button'
import type { Tree } from '@/models/tree'
import type { TemplateTree } from '@/templates/useTemplateTree'
import type { TemplateSummary } from '@/templates/templateCatalog'
import { MAX_TEMPLATE_THOUGHTS } from '@/templates/templateLimits'
import { formatThoughtCount } from '@/utils/formatThoughtCount'
import TreeOutline from './TreeOutline'
import TreeReadOnlyMap from './TreeReadOnlyMap'
import { RemoveButton, RemoveQuestion } from './removal'
import { useRemoval } from './useRemoval'

type TemplateDetailProps = {
  template: TemplateSummary
  /** The tree of the template, as far as fetching it has got. */
  treeState: TemplateTree
  /** Whether the person looking shared this template. */
  isOwn: boolean
  /** Editing opens the tree the template was made from, which needs the trees. */
  canEdit: boolean
  onUse: () => void
  onEdit: () => void
  onRemove: () => void
}

/**
 * A look inside one template, with nothing to edit: how it looks, and
 * everything written in it. Anyone can use it, which starts a tree of their
 * own from it. Its owner can also edit it, or remove it for everyone.
 */
export default function TemplateDetail({
  template,
  treeState,
  isOwn,
  canEdit,
  onUse,
  onEdit,
  onRemove,
}: TemplateDetailProps) {
  const removal = useRemoval()

  return (
    <article aria-label={`${template.name}, preview`} className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-serif text-2xl font-semibold text-white">
            {template.name}
          </h2>
          <p className="truncate text-xs text-slate-400">
            By {template.authorName} ·{' '}
            {formatThoughtCount(template.thoughtCount)}
          </p>
        </div>

        {!removal.isAsking && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={onUse}
              disabled={treeState.status !== 'ready'}
              className="disabled:cursor-not-allowed disabled:opacity-50"
            >
              Use this template
            </Button>
            {isOwn && (
              <>
                <Button
                  variant="secondary"
                  onClick={onEdit}
                  disabled={treeState.status !== 'ready' || !canEdit}
                  className="disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Edit
                </Button>
                <RemoveButton
                  ref={removal.askButtonRef}
                  label="Remove template"
                  onClick={removal.ask}
                />
              </>
            )}
          </div>
        )}
      </div>

      {isOwn && !removal.isAsking && (
        <p className="mt-2 text-xs text-slate-400">
          This is yours. Edit opens the tree it was made from. Share that tree
          as a template again to update it.
          {!canEdit && ' Edit is ready once your trees have loaded.'}
        </p>
      )}

      {removal.isAsking && (
        <RemoveQuestion
          label={`Remove ${template.name}?`}
          message="Remove this template for everyone? Trees people made from it stay theirs, and so does your own tree."
          confirmLabel="Remove for good"
          onConfirm={onRemove}
          onCancel={removal.cancel}
        />
      )}

      <div className="mt-4 space-y-5">
        {treeState.status === 'ready' && isTooBigToPreview(treeState.tree) ? (
          <p role="status" className="text-sm text-slate-400">
            This template is too big to preview here. You can still use it.
          </p>
        ) : treeState.status === 'ready' ? (
          <>
            <TreeReadOnlyMap tree={treeState.tree} />
            <TreeOutline tree={treeState.tree} />
          </>
        ) : (
          <p role="status" className="text-sm text-slate-400">
            {treeState.status === 'loading'
              ? 'Loading the template…'
              : treeState.status === 'gone'
                ? 'This template was removed.'
                : 'Could not open this template.'}
          </p>
        )}
      </div>
    </article>
  )
}

/**
 * A template comes from anyone, and its own count of thoughts cannot be
 * trusted, so the tree itself is counted. Drawing a huge one would freeze
 * the page.
 */
function isTooBigToPreview(tree: Tree): boolean {
  return Object.keys(tree.nodesById).length > MAX_TEMPLATE_THOUGHTS + 1
}
