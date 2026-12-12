import type { ReactNode, RefObject } from 'react'
import { getGlowColor } from '@/data/newTree'
import type { ChildNodeKind, Tree } from '@/models/tree'
import type { PlacedNode } from '@/models/treeLayout'
import { getDescendantIds } from '@/models/treeOperations'
import AddThoughtButton from './AddThoughtButton'
import { CENTER_FIGURE_RADIUS } from './canvasSize'
import CenterFigure from './CenterFigure'
import FirstBranchPill from './FirstBranchPill'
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
  onAddTag: (nodeId: string, tag: string) => void
  onRemoveTag: (nodeId: string, tag: string) => void
  onChangeTagNote: (nodeId: string, tag: string, note: string) => void
  onToggleCollapsed: (nodeId: string) => void
  onDeleteNode: (nodeId: string) => void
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
  onAddTag,
  onRemoveTag,
  onChangeTagNote,
  onToggleCollapsed,
  onDeleteNode,
  onChooseBranch,
}: TreeCanvasProps) {
  const glowColor = getGlowColor(tree.glowColorId).hex

  const centerNode = tree.nodesById[tree.centerNodeId]
  // The center is in the middle in the universe, and at the left in the deep view.
  const centerPlace = placedNodes.find(
    ({ node }) => node.id === tree.centerNodeId,
  ) ?? { x: 0, y: 0 }
  // Any node besides the center is a thought.
  const hasThoughts = placedNodes.length > 1

  const scaledWidth = canvasSize.width * zoom
  const scaledHeight = canvasSize.height * zoom

  return (
    <main className="absolute inset-0 isolate">
      {!hasThoughts && <GhostBranches />}

      <div
        ref={scrollAreaRef}
        className="absolute inset-0 flex overflow-auto scroll-px-28 scroll-pt-24 scroll-pb-24 px-4 pt-20 pb-20 [scrollbar-color:color-mix(in_oklab,var(--color-ink)_25%,transparent)_transparent] [scrollbar-width:thin]"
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
              {!hasThoughts && (
                <FirstBranchPill
                  onAddBranch={() => onAddThought(tree.centerNodeId)}
                />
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
                      onAddTag={(tag) => onAddTag(placedNode.node.id, tag)}
                      onRemoveTag={(tag) =>
                        onRemoveTag(placedNode.node.id, tag)
                      }
                      onChangeTagNote={(tag, note) =>
                        onChangeTagNote(placedNode.node.id, tag, note)
                      }
                      onDelete={() => onDeleteNode(placedNode.node.id)}
                      onClose={onStopEditing}
                    />
                  ) : (
                    <NodeCard
                      key={placedNode.node.id}
                      placedNode={placedNode}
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
    </main>
  )
}
