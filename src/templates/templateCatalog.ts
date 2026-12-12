/** A template in the list. The tree itself is fetched only when it is looked at. */
export type TemplateSummary = {
  id: string
  /** The account that shared it, so only they are offered to remove it. */
  ownerId: string
  name: string
  /** The name its owner chose to be shown by. */
  authorName: string
  thoughtCount: number
  /** When it was shared, as text like "2026-12-11T20:00:00.000Z". */
  updatedAt: string
}

/** What sharing a template needs. The owner is the one signed in. */
export type NewTemplate = {
  id: string
  name: string
  authorName: string
  thoughtCount: number
  /** The tree in the same format as a downloaded tree file. */
  treeJson: string
}

/**
 * The templates everyone can see. Reading needs no account. Sharing and
 * removing are for the account that owns the template.
 */
export type TemplateCatalog = {
  /** The newest templates, without their trees. */
  list(): Promise<TemplateSummary[]>
  /** The tree of one template as text, or null when it is gone. */
  getTreeJson(templateId: string): Promise<string | null>
  /** Shares a tree, or replaces the template that has the same id. */
  publish(ownerId: string, template: NewTemplate): Promise<void>
  remove(ownerId: string, templateId: string): Promise<void>
}

/** Sharing was turned down, for a reason that is worth telling the person. */
export class ShareRefusedError extends Error {}

const TEMPLATE_ID_PREFIX = 'template-'

/**
 * The id a tree's template is shared under. It comes from the tree's id, so
 * sharing the same tree again replaces its template instead of adding another.
 */
export function templateIdFor(treeId: string): string {
  return `${TEMPLATE_ID_PREFIX}${treeId}`
}

/** The id of the tree a template was made from. */
export function treeIdOfTemplate(templateId: string): string {
  return templateId.startsWith(TEMPLATE_ID_PREFIX)
    ? templateId.slice(TEMPLATE_ID_PREFIX.length)
    : templateId
}
