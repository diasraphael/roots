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

/**
 * The tree of one template, fetched when it is chosen. Trees already fetched
 * are kept, so going back to one shows it at once. A failed fetch is not
 * kept, so choosing it again tries again.
 */
export function useTemplateTree(
  catalog: TemplateCatalog | null,
  templateId: string | null,
): TemplateTree {
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const answer = templateId === null ? undefined : answers[templateId]
  const isKept = answer !== undefined && answer.status !== 'failed'

  useEffect(() => {
    if (!catalog || templateId === null || isKept) return

    let isCancelled = false
    const finish = (result: Answer) => {
      if (!isCancelled)
        setAnswers((kept) => ({ ...kept, [templateId]: result }))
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
  }, [catalog, templateId, isKept])

  return answer ?? { status: 'loading' }
}
