import { describe, expect, it } from 'vitest'
import { templateIdFor, treeIdOfTemplate } from './templateCatalog'

describe('template ids', () => {
  it('come from the tree, so sharing a tree again finds the same template', () => {
    expect(templateIdFor('tree-1')).toBe(templateIdFor('tree-1'))
    expect(templateIdFor('tree-1')).not.toBe(templateIdFor('tree-2'))
  })

  it('lead back to the tree they were made from', () => {
    expect(treeIdOfTemplate(templateIdFor('tree-1'))).toBe('tree-1')
  })

  it('leave an id that is not a template id as it is', () => {
    expect(treeIdOfTemplate('tree-1')).toBe('tree-1')
  })
})
