import { describe, expect, it } from 'vitest'
import { hasTamilThoughts, showTreeInLanguage } from './treeLanguage'
import {
  addChildNode,
  changeNodeDescription,
  changeNodeTamil,
  createTree,
} from './treeOperations'

function makeTree() {
  return createTree({
    id: 'tree-1',
    name: 'My Life Universe',
    centerLabel: 'Me',
    glowColorId: 'gold',
  })
}

function makeTreeWithTamil() {
  let tree = addChildNode(makeTree(), 'tree-1-center', {
    id: 'Career',
    kind: 'idea',
    title: 'Career',
  })
  tree = addChildNode(tree, 'tree-1-center', {
    id: 'Health',
    kind: 'idea',
    title: 'Health',
  })
  tree = changeNodeDescription(tree, 'Career', 'My day job')
  return changeNodeTamil(tree, 'Career', { title: 'தொழில்', description: '' })
}

describe('showing a tree in a language', () => {
  it('knows whether any thought has Tamil', () => {
    expect(hasTamilThoughts(makeTree())).toBe(false)
    expect(hasTamilThoughts(makeTreeWithTamil())).toBe(true)
  })

  it('gives the same tree in English', () => {
    const tree = makeTreeWithTamil()
    expect(showTreeInLanguage(tree, 'english')).toBe(tree)
  })

  it('shows the Tamil title, and English where there is no Tamil', () => {
    const tree = makeTreeWithTamil()
    const shown = showTreeInLanguage(tree, 'tamil')

    expect(shown.nodesById.Career.title).toBe('தொழில்')
    // No Tamil description, so the English one stays.
    expect(shown.nodesById.Career.description).toBe('My day job')
    expect(shown.nodesById.Health.title).toBe('Health')
    // The tree it came from is not changed.
    expect(tree.nodesById.Career.title).toBe('Career')
  })
})
