import { useParams } from 'react-router'
import BottomToolbar from '@/components/canvas/BottomToolbar'
import CenterStage from '@/components/canvas/CenterStage'
import SideRail from '@/components/canvas/SideRail'
import TopBar from '@/components/canvas/TopBar'
import TreeNotFound from '@/components/canvas/TreeNotFound'
import ViewModeSwitch from '@/components/canvas/ViewModeSwitch'
import { exportTreeToJson } from '@/models/treeFile'
import { useTrees } from '@/store/TreesContext'
import { canRedoTree, canUndoTree, findTree } from '@/store/treesReducer'
import { downloadTextFile, makeTreeFileName } from '@/utils/downloadTextFile'

export default function TreePage() {
  const { treeId = '' } = useParams()
  const { state, dispatch } = useTrees()

  const tree = findTree(state, treeId)
  if (!tree) return <TreeNotFound />

  function downloadTree() {
    if (!tree) return
    downloadTextFile(makeTreeFileName(tree.name), exportTreeToJson(tree))
  }

  return (
    <>
      <CenterStage
        tree={tree}
        onFirstQuestionChange={(question) =>
          dispatch({ type: 'firstQuestionSet', treeId, question })
        }
      />
      <TopBar
        treeName={tree.name}
        canUndo={canUndoTree(state, treeId)}
        canRedo={canRedoTree(state, treeId)}
        onUndo={() => dispatch({ type: 'undone', treeId })}
        onRedo={() => dispatch({ type: 'redone', treeId })}
        onDownload={downloadTree}
      />
      <SideRail />
      <ViewModeSwitch />
      <BottomToolbar />
    </>
  )
}
