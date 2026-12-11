import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { layoutTree } from '@/models/treeLayout'
import { addChildNode, createTree } from '@/models/treeOperations'
import CanvasLinks from './CanvasLinks'

function makeTree(thoughtCount: number) {
  let tree = createTree({
    id: 'tree',
    name: 'Test',
    centerLabel: 'Me',
    firstQuestion: '',
    glowColorId: 'gold',
  })
  for (let number = 1; number <= thoughtCount; number++) {
    tree = addChildNode(tree, tree.centerNodeId, {
      id: `thought-${number}`,
      kind: 'branch',
      title: `Thought ${number}`,
    })
  }
  return tree
}

describe('CanvasLinks', () => {
  it('draws only the links of thoughts added after it first appeared', () => {
    const { container, rerender } = render(
      <CanvasLinks placedNodes={layoutTree(makeTree(2)).placedNodes} />,
    )
    // A tree that is already there just appears.
    expect(container.querySelectorAll('g')).toHaveLength(2)
    expect(container.querySelectorAll('.link-draw')).toHaveLength(0)

    rerender(<CanvasLinks placedNodes={layoutTree(makeTree(3)).placedNodes} />)
    expect(container.querySelectorAll('g')).toHaveLength(3)
    expect(container.querySelectorAll('.link-draw')).toHaveLength(1)
  })
})
