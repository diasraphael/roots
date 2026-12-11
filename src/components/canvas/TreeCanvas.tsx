import { useLayoutEffect, type RefObject } from 'react'
import { glowColors } from '@/data/newTree'
import type { ChildNodeKind, Tree } from '@/models/tree'
import type { PlacedNode } from '@/models/treeLayout'
import { getDescendantIds } from '@/models/treeOperations'
import AddThoughtButton from './AddThoughtButton'
import CanvasLinks from './CanvasLinks'
import CenterFigure from './CenterFigure'
import FirstQuestionPill from './FirstQuestionPill'
import FirstQuestionSuggestions from './FirstQuestionSuggestions'
import GhostBranches from './GhostBranches'
import NodeEditor from './NodeEditor'
import NodeCard from './NodeCard'

type TreeCanvasProps = {
  tree: Tree
  /** Where every visible thought sits, from `layoutTree`. */
  placedNodes: PlacedNode[]
  /** How big the canvas is at 100%, and how far it is zoomed. */
  canvasSize: { width: number; height: number }
  zoom: number
  /** The scrolling area, so the zoom can measure how much room there is. */
  scrollAreaRef: RefObject<HTMLDivElement | null>
  /** The thought being edited, if any. */
  editingNodeId: string | null
  onStartEditing: (nodeId: string) => void
  onStopEditing: () => void
  onAddThought: (parentId: string) => void
  onRenameNode: (nodeId: string, title: string) => void
  onChangeKind: (nodeId: string, kind: ChildNodeKind) => void
  onToggleCollapsed: (nodeId: string) => void
  onDeleteNode: (nodeId: string) => void
  onFirstQuestionChange: (question: string) => void
}

/** Half the height of the center's glow, which is the figure's reach. */
const CENTER_FIGURE_RADIUS = 104

/**
 * Everything on the canvas: the center, and every thought around it.
 * The tree can be bigger than the screen, so the canvas scrolls.
 */
export default function TreeCanvas({
  tree,
  placedNodes,
  canvasSize,
  zoom,
  scrollAreaRef,
  editingNodeId,
  onStartEditing,
  onStopEditing,
  onAddThought,
  onRenameNode,
  onChangeKind,
  onToggleCollapsed,
  onDeleteNode,
  onFirstQuestionChange,
}: TreeCanvasProps) {
  const glowColor = (
    glowColors.find((color) => color.id === tree.glowColorId) ?? glowColors[0]
  ).hex

  const centerNode = tree.nodesById[tree.centerNodeId]
  const hasFirstQuestion = tree.firstQuestionNodeId !== null
  // The first question counts as a thought, so any node besides the center does.
  const hasThoughts = placedNodes.length > 1

  const scaledWidth = canvasSize.width * zoom
  const scaledHeight = canvasSize.height * zoom

  // When the canvas changes size, scroll so the center is in the middle of the screen.
  useLayoutEffect(() => {
    const scrollArea = scrollAreaRef.current
    if (!scrollArea) return
    scrollArea.scrollLeft =
      (scrollArea.scrollWidth - scrollArea.clientWidth) / 2
    scrollArea.scrollTop =
      (scrollArea.scrollHeight - scrollArea.clientHeight) / 2
  }, [scaledWidth, scaledHeight, scrollAreaRef])

  return (
    <main className="absolute inset-0 isolate">
      {!hasThoughts && <GhostBranches />}

      <div
        ref={scrollAreaRef}
        className="absolute inset-0 flex overflow-auto scroll-px-28 scroll-pt-24 scroll-pb-24 px-4 pt-20 pb-20 [scrollbar-color:rgba(255,255,255,0.2)_transparent] [scrollbar-width:thin]"
      >
        {/* `m-auto` centers a canvas that fits, and lets a big one scroll. */}
        <div
          className="relative m-auto shrink-0"
          style={{ width: scaledWidth, height: scaledHeight }}
        >
          {/* Everything is drawn at 100% and then scaled to the zoom. */}
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{
              width: canvasSize.width,
              height: canvasSize.height,
              transform: `scale(${zoom})`,
            }}
          >
            <CanvasLinks placedNodes={placedNodes} />

            {/* The center sits on the middle of the canvas, where (0, 0) is. */}
            <div
              className="absolute left-1/2 z-10 flex w-72 -translate-x-1/2 flex-col items-center gap-3"
              style={{ top: `calc(50% - ${CENTER_FIGURE_RADIUS}px)` }}
            >
              <CenterFigure
                label={centerNode.title}
                glowColor={glowColor}
                nameAction={
                  <AddThoughtButton
                    label={`Add a branch from ${centerNode.title}`}
                    onClick={() => onAddThought(tree.centerNodeId)}
                  />
                }
              />
              {/* Once asked, the question is the first branch, drawn like the others. */}
              {!hasFirstQuestion && (
                <FirstQuestionPill onQuestionChange={onFirstQuestionChange} />
              )}
            </div>

            {/* Thoughts are placed from the middle of the canvas, like the links. */}
            <div className="absolute top-1/2 left-1/2">
              {placedNodes
                .filter(({ node }) => node.id !== tree.centerNodeId)
                .map((placedNode) =>
                  placedNode.node.id === editingNodeId ? (
                    <NodeEditor
                      key={placedNode.node.id}
                      placedNode={placedNode}
                      onRename={(title) =>
                        onRenameNode(placedNode.node.id, title)
                      }
                      onChangeKind={(kind) =>
                        onChangeKind(placedNode.node.id, kind)
                      }
                      onDelete={() => onDeleteNode(placedNode.node.id)}
                      isFirstQuestion={
                        placedNode.node.id === tree.firstQuestionNodeId
                      }
                      onClose={onStopEditing}
                    />
                  ) : (
                    <NodeCard
                      key={placedNode.node.id}
                      placedNode={placedNode}
                      isFirstQuestion={
                        placedNode.node.id === tree.firstQuestionNodeId
                      }
                      hiddenCount={
                        placedNode.node.isCollapsed
                          ? getDescendantIds(tree, placedNode.node.id).length
                          : 0
                      }
                      onEdit={() => onStartEditing(placedNode.node.id)}
                      onAddThought={() => onAddThought(placedNode.node.id)}
                      onToggleCollapsed={() =>
                        onToggleCollapsed(placedNode.node.id)
                      }
                    />
                  ),
                )}
            </div>
          </div>
        </div>
      </div>

      {/* Pinned near the bottom, so the figure does not move when it goes away. */}
      {!hasThoughts && !hasFirstQuestion && (
        <div className="absolute inset-x-4 bottom-20 flex justify-center">
          <FirstQuestionSuggestions onPick={onFirstQuestionChange} />
        </div>
      )}
    </main>
  )
}
