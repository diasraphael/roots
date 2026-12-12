import { useMemo, useState } from 'react'
import type { Tree } from '@/models/tree'
import { exportTreeToJson } from '@/models/treeFile'
import { layoutTree } from '@/models/treeLayout'
import { useTrees } from '@/store/TreesContext'
import { canRedoTree, canUndoTree } from '@/store/treesReducer'
import { useTemplateCatalog } from '@/templates/TemplateCatalogContext'
import { downloadTextFile, makeTreeFileName } from '@/utils/downloadTextFile'
import BottomToolbar from './BottomToolbar'
import { getCanvasSize } from './canvasSize'
import ShareTemplateDialog from './ShareTemplateDialog'
import SideRail from './SideRail'
import TopBar from './TopBar'
import TreeCanvas from './TreeCanvas'
import { useCanvasZoom } from './useCanvasZoom'
import { useTreeEditing } from './useTreeEditing'
import ViewModeSwitch from './ViewModeSwitch'

type TreeWorkspaceProps = {
  tree: Tree
}

/** The whole canvas screen for one tree: the canvas and the bars around it. */
export default function TreeWorkspace({ tree }: TreeWorkspaceProps) {
  const { state, dispatch, saveStatus, savesTo } = useTrees()
  const editing = useTreeEditing(tree)
  const templateCatalog = useTemplateCatalog()
  const [isSharing, setIsSharing] = useState(false)

  const { placedNodes, outerRadius } = useMemo(() => layoutTree(tree), [tree])
  const canvasSize = getCanvasSize(outerRadius)
  const canvasZoom = useCanvasZoom(canvasSize.width, canvasSize.height)

  return (
    <>
      <TreeCanvas
        tree={tree}
        placedNodes={placedNodes}
        canvasSize={canvasSize}
        zoom={canvasZoom.zoom}
        scrollAreaRef={canvasZoom.scrollAreaRef}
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
        onRename={editing.renameTree}
        saveStatus={saveStatus}
        savesTo={savesTo}
        canUndo={canUndoTree(state, tree.id)}
        canRedo={canRedoTree(state, tree.id)}
        onUndo={() => dispatch({ type: 'undone', treeId: tree.id })}
        onRedo={() => dispatch({ type: 'redone', treeId: tree.id })}
        onDownload={() =>
          downloadTextFile(makeTreeFileName(tree.name), exportTreeToJson(tree))
        }
        onShare={templateCatalog ? () => setIsSharing(true) : undefined}
      />
      {isSharing && templateCatalog && (
        <ShareTemplateDialog
          tree={tree}
          catalog={templateCatalog}
          onClose={() => setIsSharing(false)}
        />
      )}
      <SideRail />
      <ViewModeSwitch />
      <BottomToolbar
        zoom={canvasZoom.zoom}
        canZoomIn={canvasZoom.canZoomIn}
        canZoomOut={canvasZoom.canZoomOut}
        onZoomIn={canvasZoom.zoomIn}
        onZoomOut={canvasZoom.zoomOut}
        onFitToScreen={canvasZoom.fitToScreen}
        onAddBranch={() => editing.addThought(tree.centerNodeId)}
      />
    </>
  )
}
