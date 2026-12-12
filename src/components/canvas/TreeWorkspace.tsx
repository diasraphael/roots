import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Tree } from '@/models/tree'
import { exportTreeToJson } from '@/models/treeFile'
import {
  chooseFocusedBranchId,
  getPathFromCenter,
  getTopLevelBranchIds,
  layoutDeepView,
} from '@/models/treeDeepLayout'
import { layoutTree } from '@/models/treeLayout'
import { useTrees } from '@/store/TreesContext'
import { canRedoTree, canUndoTree } from '@/store/treesReducer'
import { useTemplateCatalog } from '@/templates/TemplateCatalogContext'
import { downloadTextFile, makeTreeFileName } from '@/utils/downloadTextFile'
import BottomToolbar from './BottomToolbar'
import CanvasLinks from './CanvasLinks'
import { getCanvasSize } from './canvasSize'
import DeepLinks from './DeepLinks'
import PathBreadcrumb from './PathBreadcrumb'
import ShareTemplateDialog from './ShareTemplateDialog'
import SideRail from './SideRail'
import TopBar from './TopBar'
import TreeCanvas from './TreeCanvas'
import { useCanvasZoom } from './useCanvasZoom'
import { useTreeEditing } from './useTreeEditing'
import ViewModeSwitch, { type ViewMode } from './ViewModeSwitch'

type TreeWorkspaceProps = {
  tree: Tree
}

/** The whole canvas screen for one tree: the canvas and the bars around it. */
export default function TreeWorkspace({ tree }: TreeWorkspaceProps) {
  const { state, dispatch, saveStatus, savesTo } = useTrees()
  const editing = useTreeEditing(tree)
  const templateCatalog = useTemplateCatalog()
  const [isSharing, setIsSharing] = useState(false)

  // Which view is on, and which branch the deep view looks at, are kept in
  // the address, so a reload or a shared link opens the same place.
  const [searchParams, setSearchParams] = useSearchParams()
  const viewMode: ViewMode =
    searchParams.get('view') === 'deep' ? 'deep' : 'universe'
  const focusedBranchId =
    viewMode === 'deep'
      ? chooseFocusedBranchId(tree, searchParams.get('branch'))
      : null

  const universe = useMemo(() => layoutTree(tree), [tree])
  const deep = useMemo(
    () => (viewMode === 'deep' ? layoutDeepView(tree, focusedBranchId) : null),
    [tree, viewMode, focusedBranchId],
  )
  const placedNodes = deep ? deep.placedNodes : universe.placedNodes
  const canvasSize = deep
    ? deep.canvasSize
    : getCanvasSize(universe.outerRadius)
  const canvasZoom = useCanvasZoom(canvasSize.width, canvasSize.height)

  // Fits the new picture to the screen when the view or the branch changes.
  // Typing in the same view leaves the zoom alone.
  const fitToScreen = useRef(canvasZoom.fitToScreen)
  useEffect(() => {
    fitToScreen.current = canvasZoom.fitToScreen
  })
  const shownView = useRef(`${viewMode}:${focusedBranchId}`)
  useEffect(() => {
    const view = `${viewMode}:${focusedBranchId}`
    if (shownView.current === view) return
    shownView.current = view
    fitToScreen.current()
  }, [viewMode, focusedBranchId])

  function changeViewMode(newViewMode: ViewMode) {
    setSearchParams(newViewMode === 'deep' ? { view: 'deep' } : {}, {
      replace: true,
    })
  }

  function chooseBranch(nodeId: string) {
    // The first question stands for its branches, so it opens the first one.
    const questionBranchIds =
      nodeId === tree.firstQuestionNodeId
        ? getTopLevelBranchIds(tree).filter(
            (id) => tree.nodesById[id]?.parentId === nodeId,
          )
        : [nodeId]
    const branchId = questionBranchIds[0]
    if (branchId) {
      setSearchParams({ view: 'deep', branch: branchId }, { replace: true })
    }
  }

  function addThought(parentId: string) {
    const newId = editing.addThought(parentId)
    // A new branch is what the deep view should show, so the typing is seen.
    const isBranch =
      parentId === tree.centerNodeId || parentId === tree.firstQuestionNodeId
    if (newId && viewMode === 'deep' && isBranch) {
      setSearchParams({ view: 'deep', branch: newId }, { replace: true })
    }
  }

  return (
    <>
      <TreeCanvas
        tree={tree}
        placedNodes={placedNodes}
        links={
          deep ? (
            <DeepLinks placedNodes={placedNodes} />
          ) : (
            <CanvasLinks placedNodes={universe.placedNodes} />
          )
        }
        canvasSize={canvasSize}
        zoom={canvasZoom.zoom}
        scrollAreaRef={canvasZoom.scrollAreaRef}
        editingNodeId={editing.editingNodeId}
        onStartEditing={editing.startEditing}
        onStopEditing={editing.stopEditing}
        onAddThought={addThought}
        onRenameNode={editing.renameNode}
        onChangeKind={editing.changeKind}
        onToggleCollapsed={editing.toggleCollapsed}
        onDeleteNode={editing.deleteNode}
        onFirstQuestionChange={editing.setFirstQuestion}
        onChooseBranch={chooseBranch}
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
      {deep && (
        <PathBreadcrumb
          path={getPathFromCenter(tree, focusedBranchId ?? tree.centerNodeId)}
        />
      )}
      <ViewModeSwitch viewMode={viewMode} onChange={changeViewMode} />
      <BottomToolbar
        zoom={canvasZoom.zoom}
        canZoomIn={canvasZoom.canZoomIn}
        canZoomOut={canvasZoom.canZoomOut}
        onZoomIn={canvasZoom.zoomIn}
        onZoomOut={canvasZoom.zoomOut}
        onFitToScreen={canvasZoom.fitToScreen}
        onAddBranch={() => addThought(tree.centerNodeId)}
      />
    </>
  )
}
