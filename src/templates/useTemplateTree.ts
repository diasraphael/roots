import { useEffect, useState } from 'react'
import type { Tree } from '@/models/tree'
import { loadTreeFromJson } from '@/models/treeFile'
import type { TemplateCatalog } from './templateCatalog'

export type TemplateTree =
  | { status: 'loading' }
  /** Could not be fetched, or is not a tree. */
  | { status: 'failed' }
  /** It was removed after the list was read. */
  | { status: 'gone' }
  | { status: 'ready'; tree: Tree }

type Answer = Exclude<TemplateTree, { status: 'loading' }>

/** The tree of one template, fetched when it is chosen. */
export function useTemplateTree(
  catalog: TemplateCatalog | null,
  templateId: string | null,
): TemplateTree {
  // Kept with the template it belongs to, so choosing another one shows
  // "loading" instead of the previous tree.
  const [answer, setAnswer] = useState<{
    templateId: string
    result: Answer
  } | null>(null)

  useEffect(() => {
    if (!catalog || templateId === null) return

    let isCancelled = false
    const finish = (result: Answer) => {
      if (!isCancelled) setAnswer({ templateId, result })
    }
    catalog.getTreeJson(templateId).then(
      (treeJson) => {
        if (treeJson === null) return finish({ status: 'gone' })

        const loaded = loadTreeFromJson(treeJson, templateId)
        finish(
          loaded.ok
            ? { status: 'ready', tree: loaded.tree }
            : { status: 'failed' },
        )
      },
      () => finish({ status: 'failed' }),
    )
    return () => {
      isCancelled = true
    }
  }, [catalog, templateId])

  return answer?.templateId === templateId
    ? answer.result
    : { status: 'loading' }
}
