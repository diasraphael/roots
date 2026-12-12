import type { Tree, TreeNode } from '@/models/tree'
import { createTree } from '@/models/treeOperations'

/** A tree with this many thoughts, all hanging off the center. */
export function makeBigTree(thoughtCount: number, id = 'big'): Tree {
  const tree = createTree({
    id,
    name: 'Big tree',
    centerLabel: 'Me',
    glowColorId: 'gold',
  })
  const nodesById: Record<string, TreeNode> = { ...tree.nodesById }
  const centerId = tree.centerNodeId
  const childIds: string[] = []
  for (let number = 0; number < thoughtCount; number++) {
    const nodeId = `n${number}`
    childIds.push(nodeId)
    nodesById[nodeId] = {
      id: nodeId,
      parentId: centerId,
      kind: 'idea',
      title: nodeId,
      description: '',
      isCollapsed: false,
      childIds: [],
      tags: [],
    }
  }
  nodesById[centerId] = { ...nodesById[centerId], childIds }
  return { ...tree, nodesById }
}
