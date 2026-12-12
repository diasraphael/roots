import { addChildNode, createTree } from '@/models/treeOperations'
import type { Tree } from '@/models/tree'
import { toSavedTree } from '@/storage/savedTree'
import type {
  NewTemplate,
  TemplateCatalog,
  TemplateSummary,
} from '@/templates/templateCatalog'

export type MemoryTemplateCatalog = TemplateCatalog & {
  /** What is shared right now, for checking what happened. */
  shared(): SharedTemplate[]
  /** While offline, everything fails, like a lost connection. */
  setOffline(isOffline: boolean): void
}

type SharedTemplate = TemplateSummary & { treeJson: string }

/** A template as it would be shared, with a tree that has one thought. */
export function makeSharedTemplate(
  details: Partial<SharedTemplate> & { id: string },
): SharedTemplate {
  const name = details.name ?? 'Shared tree'
  const { thoughtCount, treeJson } = toSavedTree(
    withBranch(
      createTree({
        id: details.id,
        name,
        centerLabel: 'Me',
        glowColorId: 'gold',
      }),
    ),
  )
  return {
    ownerId: 'ada-id',
    authorName: 'Ada',
    updatedAt: '2026-12-01T10:00:00.000Z',
    thoughtCount,
    treeJson,
    ...details,
    name,
  }
}

/** A pretend set of shared templates, kept in memory. */
export function createMemoryTemplateCatalog(
  starting: SharedTemplate[] = [],
): MemoryTemplateCatalog {
  const rows = new Map(starting.map((row) => [row.id, row]))
  let isOffline = false
  const checkConnection = () => {
    if (isOffline) throw new Error('offline')
  }

  return {
    async list() {
      checkConnection()
      return [...rows.values()]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(({ treeJson: _treeJson, ...summary }) => summary)
    },
    async getTreeJson(templateId) {
      checkConnection()
      return rows.get(templateId)?.treeJson ?? null
    },
    async publish(ownerId: string, template: NewTemplate) {
      checkConnection()
      rows.set(template.id, {
        ...template,
        ownerId,
        updatedAt: new Date().toISOString(),
      })
    },
    async remove(ownerId, templateId) {
      checkConnection()
      if (rows.get(templateId)?.ownerId === ownerId) rows.delete(templateId)
    },
    shared: () => [...rows.values()],
    setOffline(offline) {
      isOffline = offline
    },
  }
}

/** Gives the tree one branch, so there is something to see in its preview. */
function withBranch(tree: Tree): Tree {
  return addChildNode(tree, tree.centerNodeId, {
    id: `${tree.id}-branch`,
    kind: 'branch',
    title: 'What is next?',
  })
}
