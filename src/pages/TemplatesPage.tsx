import { useRef, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '@/auth/AuthContext'
import Button from '@/components/Button'
import Eyebrow from '@/components/Eyebrow'
import ListRow from '@/components/trees/ListRow'
import TemplateDetail from '@/components/trees/TemplateDetail'
import { useExitingRow } from '@/hooks/useExitingRow'
import { useTrees } from '@/store/TreesContext'
import { findTree } from '@/store/treesReducer'
import { useTemplateCatalog } from '@/templates/TemplateCatalogContext'
import { treeIdOfTemplate } from '@/templates/templateCatalog'
import { useTemplateList } from '@/templates/useTemplateList'
import { useTemplateTree } from '@/templates/useTemplateTree'
import { createId } from '@/utils/createId'
import { formatThoughtCount } from '@/utils/formatThoughtCount'

export default function TemplatesPage() {
  const catalog = useTemplateCatalog()
  const { user } = useAuth()
  const { state, dispatch, isLoaded } = useTrees()
  const navigate = useNavigate()
  const { list, reload } = useTemplateList(catalog)
  const [chosenTemplateId, setChosenTemplateId] = useState<string | null>(null)
  // Templates removed here, left out until the list is read again.
  const [removedIds, setRemovedIds] = useState<string[]>([])
  const [removeFailed, setRemoveFailed] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const { exitingId, exit } = useExitingRow()

  const templates =
    list.status === 'ready'
      ? list.templates.filter(({ id }) => !removedIds.includes(id))
      : []
  // The newest one until another is chosen, and again when it is gone.
  const selectedTemplate =
    templates.find(({ id }) => id === chosenTemplateId) ?? templates[0]
  const treeState = useTemplateTree(catalog, selectedTemplate?.id ?? null)

  function startFromTemplate() {
    if (treeState.status !== 'ready') return
    // A tree of your own, so changing it never changes the template.
    const treeId = createId()
    dispatch({ type: 'treeCreated', tree: { ...treeState.tree, id: treeId } })
    navigate(`/trees/${treeId}`)
  }

  function editTemplate() {
    if (!selectedTemplate || treeState.status !== 'ready') return
    // The tree the template was made from, brought back if it was deleted.
    const treeId = treeIdOfTemplate(selectedTemplate.id)
    if (!findTree(state, treeId)) {
      dispatch({ type: 'treeCreated', tree: { ...treeState.tree, id: treeId } })
    }
    navigate(`/trees/${treeId}`)
  }

  async function removeTemplate() {
    if (!catalog || !user || !selectedTemplate) return
    setRemoveFailed(false)
    try {
      await catalog.remove(user.id, selectedTemplate.id)
      // The row shrinks away, and then it is left out of the list.
      const { id } = selectedTemplate
      exit(id, () => setRemovedIds((ids) => [...ids, id]))
      // The button that was pressed is gone, so keep the focus on the page.
      headingRef.current?.focus()
    } catch {
      setRemoveFailed(true)
    }
  }

  return (
    <section className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <Eyebrow>Templates</Eyebrow>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-3 font-serif text-3xl font-semibold text-ink focus:outline-none"
      >
        Templates
      </h1>
      <p className="mt-2 max-w-xl text-sm text-slate-300/80">
        Trees that people shared to start from. Anyone can look, signed in or
        not. Using one gives you a copy of your own to change as you like.
      </p>

      {catalog === null ? (
        <p className="mt-8 text-sm text-slate-400">
          Templates are not available here.
        </p>
      ) : list.status === 'loading' ? (
        <p role="status" className="mt-8 text-sm text-slate-400">
          Loading templates…
        </p>
      ) : list.status === 'failed' ? (
        <div className="mt-8">
          <p role="alert" className="text-sm text-red-300">
            Could not load the templates. Check your connection and try again.
          </p>
          <Button variant="secondary" className="mt-3" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : templates.length === 0 ? (
        <p className="mt-8 text-sm text-slate-400">
          No templates have been shared yet. Open one of your trees and share it
          as a template.
        </p>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-[17rem_minmax(0,1fr)]">
          <ul
            aria-label="Shared templates"
            className="space-y-2 md:max-h-[40rem] md:overflow-y-auto md:pr-1"
          >
            {templates.map((template, index) => (
              <li
                key={template.id}
                inert={template.id === exitingId}
                className={template.id === exitingId ? 'shrink-out' : 'rise-in'}
                style={{ '--i': index } as CSSProperties}
              >
                <ListRow
                  name={template.name}
                  details={`By ${template.authorName} · ${formatThoughtCount(template.thoughtCount)}`}
                  isSelected={template.id === selectedTemplate.id}
                  onSelect={() => {
                    setChosenTemplateId(template.id)
                    setRemoveFailed(false)
                  }}
                />
              </li>
            ))}
          </ul>

          <div className="min-w-0">
            {removeFailed && (
              <p role="alert" className="drop-in mb-3 text-sm text-red-300">
                Could not remove the template. Try again.
              </p>
            )}
            {/* Keyed by template, so a question about removing never carries over. */}
            <TemplateDetail
              key={selectedTemplate.id}
              template={selectedTemplate}
              treeState={treeState}
              isOwn={user?.id === selectedTemplate.ownerId}
              canEdit={isLoaded}
              onUse={startFromTemplate}
              onEdit={editTemplate}
              onRemove={() => void removeTemplate()}
            />
          </div>
        </div>
      )}
    </section>
  )
}
