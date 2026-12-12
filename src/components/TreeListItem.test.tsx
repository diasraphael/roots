import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import TreeListItem from '@/components/TreeListItem'
import { addChildNode, createTree } from '@/models/treeOperations'

function renderItem(thoughtCount: number) {
  let tree = createTree({
    id: 'tree-1',
    name: 'Career thoughts',
    centerLabel: 'Me',
    firstQuestion: '',
    glowColorId: 'blue',
  })
  const centerId = tree.centerNodeId
  for (let number = 1; number <= thoughtCount; number++) {
    tree = addChildNode(tree, centerId, {
      id: `branch-${number}`,
      kind: 'branch',
      title: `Branch ${number}`,
    })
  }

  const { container } = render(
    <MemoryRouter>
      <TreeListItem tree={tree} onDelete={() => {}} />
    </MemoryRouter>,
  )
  return container
}

describe('TreeListItem', () => {
  it('opens the tree, and is named by the tree name alone', () => {
    renderItem(2)

    const link = screen.getByRole('link', { name: 'Career thoughts' })
    expect(link).toHaveAttribute('href', '/trees/tree-1')
  })

  it('says how many thoughts the tree has', () => {
    renderItem(2)

    expect(screen.getByRole('link')).toHaveAccessibleDescription('2 thoughts')
  })

  it('uses the singular for one thought', () => {
    renderItem(1)

    expect(screen.getByRole('link')).toHaveAccessibleDescription('1 thought')
  })

  it('shows a picture of the tree that nobody can interact with', () => {
    const container = renderItem(3)

    const picture = container.querySelector('svg')
    expect(picture).toHaveAttribute('aria-hidden', 'true')
    expect(picture).toHaveAttribute('focusable', 'false')
    // The center and one dot for each thought.
    expect(picture?.querySelectorAll('circle')).toHaveLength(4)
    expect(picture?.querySelectorAll('line')).toHaveLength(3)
  })
})
