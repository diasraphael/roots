import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Tree } from '@/models/tree'
import { findNode, getDescendantIds } from '@/models/treeOperations'
import { exportTreeToJson } from '@/models/treeFile'
import {
  chooseFocusedBranchId,
  getPathFromCenter,
  layoutDeepView,
} from '@/models/treeDeepLayout'
import { layoutTree } from '@/models/treeLayout'
import {
  hasTamilThoughts,
  showTreeInLanguage,
  type ShownLanguage,
} from '@/models/treeLanguage'
import { useTrees } from '@/store/TreesContext'
import { canRedoTree, canUndoTree } from '@/store/treesReducer'
import { useTemplateCatalog } from '@/templates/TemplateCatalogContext'
import { downloadTextFile, makeTreeFileName } from '@/utils/downloadTextFile'
import BottomToolbar from './BottomToolbar'
import CanvasLanguageSwitch from './CanvasLanguageSwitch'
import CanvasLinks from './CanvasLinks'
import { getCanvasSize } from './canvasSize'
import DeepLinks from './DeepLinks'
import NodePanel from './NodePanel'
import PathBreadcrumb from './PathBreadcrumb'
import ShareTemplateDialog from './ShareTemplateDialog'
import SideRail from './SideRail'
import TopBar from './TopBar'
import TreeCanvas from './TreeCanvas'
import { useCanvasZoom } from './useCanvasZoom'
import { useLeavingPanelId } from './useLeavingPanel'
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

  // The language the thoughts are drawn in is kept in the address too. The
  // choice is only there once a thought has Tamil.
  const hasTamil = useMemo(() => hasTamilThoughts(tree), [tree])
  const language: ShownLanguage =
    hasTamil && searchParams.get('lang') === 'ta' ? 'tamil' : 'english'
  // The tree as it is drawn. Editing, saving and sharing use the tree itself.
  const shownTree = useMemo(
    () => showTreeInLanguage(tree, language),
    [tree, language],
  )

  /** The address for a view, with the language kept. */
  function addressOf(params: Record<string, string>) {
    return language === 'tamil' ? { ...params, lang: 'ta' } : params
  }

  function changeLanguage(newLanguage: ShownLanguage) {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        if (newLanguage === 'tamil') params.set('lang', 'ta')
        else params.delete('lang')
        return params
      },
      { replace: true },
    )
  }

  const universe = useMemo(() => layoutTree(shownTree), [shownTree])
  const deep = useMemo(
    () =>
      viewMode === 'deep' ? layoutDeepView(shownTree, focusedBranchId) : null,
    [shownTree, viewMode, focusedBranchId],
  )
  const placedNodes = deep ? deep.placedNodes : universe.placedNodes
  const canvasSize = deep
    ? deep.canvasSize
    : getCanvasSize(universe.outerRadius)
  const canvasZoom = useCanvasZoom(canvasSize.width, canvasSize.height)

  // A new view is fitted to the screen. Another branch of the same view is
  // brought to the middle at the same zoom, so adding branches never zooms
  // the picture out, and a big branch can be scrolled.
  const viewControls = useRef(canvasZoom)
  useEffect(() => {
    viewControls.current = canvasZoom
  })
  const shown = useRef({ viewMode, focusedBranchId })
  useEffect(() => {
    const before = shown.current
    shown.current = { viewMode, focusedBranchId }
    if (before.viewMode !== viewMode) viewControls.current.fitToScreen()
    else if (before.focusedBranchId !== focusedBranchId) {
      viewControls.current.centerView()
    }
  }, [viewMode, focusedBranchId])

  // The branch last looked at, so coming back to Deep picks up where it was
  // left. It is checked again when used, since the branch may be gone.
  const lastBranchId = useRef<string | null>(null)
  useEffect(() => {
    if (focusedBranchId) lastBranchId.current = focusedBranchId
  }, [focusedBranchId])

  function changeViewMode(newViewMode: ViewMode) {
    // What was open may not be in the new view.
    editing.stopEditing()
    if (newViewMode === 'universe') {
      setSearchParams(addressOf({}), { replace: true })
      return
    }
    const branchId = chooseFocusedBranchId(tree, lastBranchId.current)
    setSearchParams(
      addressOf(
        branchId ? { view: 'deep', branch: branchId } : { view: 'deep' },
      ),
      { replace: true },
    )
  }

  function chooseBranch(branchId: string) {
    editing.stopEditing()
    setSearchParams(addressOf({ view: 'deep', branch: branchId }), {
      replace: true,
    })
  }

  function addThought(parentId: string) {
    const newId = editing.addThought(parentId)
    // A new branch is what the deep view should show, so the typing is seen.
    if (newId && viewMode === 'deep' && parentId === tree.centerNodeId) {
      setSearchParams(addressOf({ view: 'deep', branch: newId }), {
        replace: true,
      })
    }
  }

  /** Hiding what is under a thought also closes the panel of a thought there. */
  function toggleCollapsed(nodeId: string) {
    const openId = editing.editingNodeId
    if (openId && getDescendantIds(tree, nodeId).includes(openId)) {
      editing.stopEditing()
    }
    editing.toggleCollapsed(nodeId)
  }

  // The thought open in the edit panel. The center has no panel, and neither
  // has a thought that is gone, such as after undo, or one that is not on
  // screen.
  const editedNode = editing.editingNodeId
    ? findNode(tree, editing.editingNodeId)
    : undefined
  const panelNode =
    editedNode &&
    editedNode.id !== tree.centerNodeId &&
    placedNodes.some(
      ({ node, isDimmed }) => node.id === editedNode.id && !isDimmed,
    )
      ? editedNode
      : undefined

  // A panel that has just been closed fades out, instead of vanishing.
  const leavingId = useLeavingPanelId(panelNode?.id)
  const leavingNode =
    !panelNode && leavingId ? findNode(tree, leavingId) : undefined
  const shownPanelNode = panelNode ?? leavingNode

  return (
    <>
      <TreeCanvas
        tree={shownTree}
        placedNodes={placedNodes}
        links={
          deep ? (
            // Another branch starts afresh, so only what is added to this one
            // draws itself in.
            <DeepLinks key={focusedBranchId} placedNodes={placedNodes} />
          ) : (
            <CanvasLinks placedNodes={universe.placedNodes} />
          )
        }
        canvasSize={canvasSize}
        zoom={canvasZoom.zoom}
        scrollAreaRef={canvasZoom.scrollAreaRef}
        editingNodeId={editing.editingNodeId}
        onStartEditing={editing.startEditing}
        onAddThought={addThought}
        onToggleCollapsed={toggleCollapsed}
        onChooseBranch={chooseBranch}
        language={language}
        viewKey={`${viewMode}:${focusedBranchId}`}
      />
      {shownPanelNode && (
        <NodePanel
          key={shownPanelNode.id}
          tree={tree}
          node={shownPanelNode}
          isClosing={!panelNode}
          onRename={(title) => editing.renameNode(shownPanelNode.id, title)}
          onChangeDescription={(description) =>
            editing.changeDescription(shownPanelNode.id, description)
          }
          onChangeTamil={(tamil) =>
            editing.changeTamil(shownPanelNode.id, tamil)
          }
          opensInTamil={language === 'tamil'}
          onChangeKind={(kind) => editing.changeKind(shownPanelNode.id, kind)}
          onAddTag={(tag, note, tamil) =>
            editing.addTag(shownPanelNode.id, tag, note, tamil)
          }
          onRemoveTag={(tag) => editing.removeTag(shownPanelNode.id, tag)}
          onChangeTagNote={(tag, note) =>
            editing.changeTagNote(shownPanelNode.id, tag, note)
          }
          onChangeTagTamil={(tag, tamil) =>
            editing.changeTagTamil(shownPanelNode.id, tag, tamil)
          }
          onAddChild={() => addThought(shownPanelNode.id)}
          onSelectNode={editing.startEditing}
          onDelete={() => editing.deleteNode(shownPanelNode.id)}
          onClose={editing.stopEditing}
        />
      )}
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
          path={getPathFromCenter(
            shownTree,
            focusedBranchId ?? tree.centerNodeId,
          )}
        />
      )}
      <div className="absolute top-20 right-3 z-10 flex items-start gap-2">
        {hasTamil && (
          <CanvasLanguageSwitch language={language} onChange={changeLanguage} />
        )}
        <ViewModeSwitch viewMode={viewMode} onChange={changeViewMode} />
      </div>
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
