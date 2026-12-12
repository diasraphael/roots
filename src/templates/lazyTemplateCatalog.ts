import type { TemplateCatalog } from './templateCatalog'

/**
 * A catalog that fetches the real one when it is first used, so the code for
 * it is not part of the first page load.
 */
export function createLazyTemplateCatalog(
  load: () => Promise<TemplateCatalog>,
): TemplateCatalog {
  return {
    async list() {
      return (await load()).list()
    },
    async getTreeJson(templateId) {
      return (await load()).getTreeJson(templateId)
    },
    async publish(ownerId, template) {
      return (await load()).publish(ownerId, template)
    },
    async remove(ownerId, templateId) {
      return (await load()).remove(ownerId, templateId)
    },
  }
}
