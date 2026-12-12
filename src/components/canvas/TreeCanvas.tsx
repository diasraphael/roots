import type { ReactNode, RefObject } from 'react'
import { getGlowColor } from '@/data/newTree'
import type { ChildNodeKind, Tree } from '@/models/tree'
import type { PlacedNode } from '@/models/treeLayout'
import { getDescendantIds } from '@/models/treeOperations'
import AddThoughtButton from './AddThoughtButton'
import { CENTER_FIGURE_RADIUS } from './canvasSize'
import CenterFigure from './CenterFigure'
import FirstQuestionPill from './FirstQuestionPill'
import FirstQuestionSuggestions from './FirstQuestionSuggestions'
import DimmedNode from './DimmedNode'
import GhostBranches from './GhostBranches'
import NodeEditor from './NodeEditor'
import NodeCard from './NodeCard'

type TreeCanvasProps = {
  tree: Tree
  /** Where every visible thought sits, from `layoutTree` or the deep layout. */
  placedNodes: PlacedNode[]
  /** The lines between thoughts, drawn to match where they sit. */
  links: ReactNode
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
  /** Called to look at another branch, when dimmed branches can be chosen. */
  onChooseBranch: (nodeId: string) => void
}

/**
 * Everything on the canvas: the center, and every thought around it.
 * The tree can be bigger than the screen, so the canvas scrolls.
 */
export default function TreeCanvas({
  tree,
  placedNodes,
  links,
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
  onChooseBranch,
}: TreeCanvasProps) {
  const glowColor = getGlowColor(tree.glowColorId).hex

  const centerNode = tree.nodesById[tree.centerNodeId]
  // The center is in the middle in the universe, and at the left in the deep view.
  const centerPlace = placedNodes.find(
    ({ node }) => node.id === tree.centerNodeId,
  ) ?? { x: 0, y: 0 }
  const hasFirstQuestion = tree.firstQuestionNodeId !== null
  // The first question counts as a thought, so any node besides the center does.
  const hasThoughts = placedNodes.length > 1

  const scaledWidth = canvasSize.width * zoom
  const scaledHeight = canvasSize.height * zoom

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
            {links}

            {/* Places are measured from the middle of the canvas, where (0, 0) is. */}
            <div
              className="absolute z-10 flex w-72 -translate-x-1/2 flex-col items-center gap-3"
              style={{
                left: `calc(50% + ${centerPlace.x}px)`,
                top: `calc(50% + ${centerPlace.y - CENTER_FIGURE_RADIUS}px)`,
              }}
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
                  placedNode.isDimmed ? (
                    <DimmedNode
                      key={placedNode.node.id}
                      placedNode={placedNode}
                      onChoose={() => onChooseBranch(placedNode.node.id)}
                    />
                  ) : placedNode.node.id === editingNodeId ? (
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
