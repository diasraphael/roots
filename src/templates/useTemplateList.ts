import { useEffect, useState } from 'react'
import type { TemplateCatalog, TemplateSummary } from './templateCatalog'

export type TemplateList =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; templates: TemplateSummary[] }

/** The shared templates, read when the page opens and again on `reload`. */
export function useTemplateList(catalog: TemplateCatalog | null) {
  const [attempt, setAttempt] = useState(0)
  // The list is kept with the attempt it belongs to, so a list from an
  // earlier attempt is never shown as the answer to a later one.
  const [answer, setAnswer] = useState<{
    attempt: number
    templates: TemplateSummary[] | null
  } | null>(null)

  useEffect(() => {
    if (!catalog) return

    let isCancelled = false
    catalog.list().then(
      (templates) => {
        if (!isCancelled) setAnswer({ attempt, templates })
      },
      () => {
        if (!isCancelled) setAnswer({ attempt, templates: null })
      },
    )
    return () => {
      isCancelled = true
    }
  }, [catalog, attempt])

  let list: TemplateList = { status: 'loading' }
  if (answer?.attempt === attempt) {
    list = answer.templates
      ? { status: 'ready', templates: answer.templates }
      : { status: 'failed' }
  }

  return {
    list,
    reload: () => setAttempt((count) => count + 1),
  }
}
