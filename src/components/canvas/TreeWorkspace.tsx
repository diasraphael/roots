import type { Tree } from '@/models/tree'
import { exportTreeToJson } from '@/models/treeFile'
import { useTrees } from '@/store/TreesContext'
import { canRedoTree, canUndoTree } from '@/store/treesReducer'
import { downloadTextFile, makeTreeFileName } from '@/utils/downloadTextFile'
import BottomToolbar from './BottomToolbar'
import SideRail from './SideRail'
import TopBar from './TopBar'
import TreeCanvas from './TreeCanvas'
import { useTreeEditing } from './useTreeEditing'
import ViewModeSwitch from './ViewModeSwitch'

type TreeWorkspaceProps = {
  tree: Tree
}

/** The whole canvas screen for one tree: the canvas and the bars around it. */
export default function TreeWorkspace({ tree }: TreeWorkspaceProps) {
  const { state, dispatch } = useTrees()
  const editing = useTreeEditing(tree)

  return (
    <>
      <TreeCanvas
        tree={tree}
        editingNodeId={editing.editingNodeId}
        onStartEditing={editing.startEditing}
        onStopEditing={editing.stopEditing}
        onAddThought={editing.addThought}
        onRenameNode={editing.renameNode}
        onChangeKind={editing.changeKind}
        onToggleCollapsed={editing.toggleCollapsed}
        onDeleteNode={editing.deleteNode}
        onFirstQuestionChange={editing.setFirstQuestion}
      />
      <TopBar
        treeName={tree.name}
        canUndo={canUndoTree(state, tree.id)}
        canRedo={canRedoTree(state, tree.id)}
        onUndo={() => dispatch({ type: 'undone', treeId: tree.id })}
        onRedo={() => dispatch({ type: 'redone', treeId: tree.id })}
        onDownload={() =>
          downloadTextFile(makeTreeFileName(tree.name), exportTreeToJson(tree))
        }
      />
      <SideRail />
      <ViewModeSwitch />
      <BottomToolbar
        onAddBranch={() => editing.addThought(tree.centerNodeId)}
      />
    </>
  )
}
