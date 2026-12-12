import { useParams } from 'react-router'
import TreeNotFound from '@/components/canvas/TreeNotFound'
import TreeWorkspace from '@/components/canvas/TreeWorkspace'
import { useTrees } from '@/store/TreesContext'
import { findTree } from '@/store/treesReducer'

export default function TreePage() {
  const { treeId = '' } = useParams()
  const { state, isLoaded } = useTrees()

  // Saved trees are read a moment after the app starts. Wait, so a tree
  // that is saved is not shown as missing.
  if (!isLoaded) return null

  const tree = findTree(state, treeId)
  if (!tree) return <TreeNotFound />

  // The key gives each tree its own workspace, so nothing carries over.
  return <TreeWorkspace key={tree.id} tree={tree} />
}
