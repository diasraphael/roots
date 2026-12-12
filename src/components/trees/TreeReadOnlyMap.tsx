import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react'
import { Maximize, ZoomIn, ZoomOut } from 'lucide-react'
import CanvasIconButton from '@/components/canvas/CanvasIconButton'
import CanvasLinks from '@/components/canvas/CanvasLinks'
import CenterFigure from '@/components/canvas/CenterFigure'
import NodeCard from '@/components/canvas/NodeCard'
import {
  CENTER_FIGURE_RADIUS,
  getCanvasSize,
} from '@/components/canvas/canvasSize'
import { floatingPanelClasses } from '@/components/canvas/styles'
import { getGlowColor } from '@/data/newTree'
import { useElementWidth } from '@/hooks/useElementWidth'
import { usePinchZoom } from '@/hooks/usePinchZoom'
import type { Tree } from '@/models/tree'
import { layoutTree } from '@/models/treeLayout'
import { getDescendantIds } from '@/models/treeOperations'
import { cn } from '@/utils/cn'

type TreeReadOnlyMapProps = {
  tree: Tree
}

/** How tall the picture is, in pixels. It is as wide as the space it is in. */
const MAP_HEIGHT = 340
/** The width to draw for before the real one is known. */
const FALLBACK_WIDTH = 560
/** Room left around the tree, so the whole of it fits without scrollbars. */
const FIT_SLACK = 4
/** 1 is the whole tree in view. Zooming in goes up from there. */
const MIN_ZOOM = 1
const MAX_ZOOM = 4
const ZOOM_STEP = 1.25

const doNothing = () => {}

/** Where a scrolling box is scrolled to, and how big its contents are. */
type ScrollView = {
  left: number
  top: number
  scrollWidth: number
  scrollHeight: number
}

function readScrollView(box: HTMLElement): ScrollView {
  return {
    left: box.scrollLeft,
    top: box.scrollTop,
    scrollWidth: box.scrollWidth,
    scrollHeight: box.scrollHeight,
  }
}

function keepWithinLimits(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

/**
 * The tree exactly as the canvas draws it, shrunk to fit, and only to look
 * at. It can be zoomed with the buttons or by pinching on a trackpad, and
 * moved around by scrolling or dragging, but nothing in it can be clicked,
 * edited or focused. The name, count and outline next to it say the same in
 * words, so the picture is hidden from screen readers.
 */
export default function TreeReadOnlyMap({ tree }: TreeReadOnlyMapProps) {
  const { elementRef: frameRef, width } =
    useElementWidth<HTMLDivElement>(FALLBACK_WIDTH)
  const { placedNodes, outerRadius } = useMemo(() => layoutTree(tree), [tree])
  const [zoom, setZoom] = useState(MIN_ZOOM)
  const canvasSize = getCanvasSize(outerRadius)
  const glowColor = getGlowColor(tree.glowColorId).hex
  const centerNode = tree.nodesById[tree.centerNodeId]

  usePinchZoom({
    zoom,
    setZoom,
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    // Only a pinch over the picture zooms it. Elsewhere it zooms the page.
    area: frameRef,
  })

  // Shrinks the canvas until all of it fits, and never makes it bigger. The
  // zoom is on top of that.
  const fitScale = Math.min(
    1,
    (width - FIT_SLACK) / canvasSize.width,
    (MAP_HEIGHT - FIT_SLACK) / canvasSize.height,
  )
  const scale = fitScale * zoom

  // Zooming keeps whatever is in the middle of the picture in the middle.
  // The view is remembered as it scrolls, since by the time a zoom has been
  // drawn the browser may already have moved it.
  const lastViewRef = useRef<ScrollView | null>(null)
  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return

    const last = lastViewRef.current
    if (last && last.scrollWidth > 0 && last.scrollHeight > 0) {
      const centerX = (last.left + frame.clientWidth / 2) / last.scrollWidth
      const centerY = (last.top + frame.clientHeight / 2) / last.scrollHeight
      frame.scrollLeft = centerX * frame.scrollWidth - frame.clientWidth / 2
      frame.scrollTop = centerY * frame.scrollHeight - frame.clientHeight / 2
    }
    lastViewRef.current = readScrollView(frame)
  }, [scale, frameRef])

  // Dragging with the mouse moves the picture, like grabbing it.
  const dragRef = useRef<{
    x: number
    y: number
    left: number
    top: number
  } | null>(null)
  function startDrag(event: PointerEvent<HTMLDivElement>) {
    const frame = event.currentTarget
    // Only the picture itself, and not the scrollbars beside it. The press
    // may land on something inside the frame, so measure from the frame.
    const frameBox = frame.getBoundingClientRect()
    const isOnPicture =
      event.clientX - frameBox.left - frame.clientLeft < frame.clientWidth &&
      event.clientY - frameBox.top - frame.clientTop < frame.clientHeight
    if (event.pointerType !== 'mouse' || event.button !== 0 || !isOnPicture) {
      return
    }
    frame.setPointerCapture(event.pointerId)
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      left: frame.scrollLeft,
      top: frame.scrollTop,
    }
  }
  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag) return
    event.currentTarget.scrollLeft = drag.left - (event.clientX - drag.x)
    event.currentTarget.scrollTop = drag.top - (event.clientY - drag.y)
  }
  function endDrag() {
    dragRef.current = null
  }

  return (
    <div className="relative">
      {/* A scrolling frame, with the whole canvas, scaled, inside it. */}
      <div
        ref={frameRef}
        aria-hidden="true"
        // Not a stop for the keyboard: it is only a picture. Some browsers make
        // every scrolling box one unless it says otherwise.
        tabIndex={-1}
        onScroll={(event) => {
          lastViewRef.current = readScrollView(event.currentTarget)
        }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={cn(
          'flex overflow-auto overscroll-contain rounded-2xl border border-white/10 bg-night-900/60 [scrollbar-color:rgba(255,255,255,0.2)_transparent] [scrollbar-width:thin]',
          zoom > MIN_ZOOM && 'cursor-grab active:cursor-grabbing',
        )}
        style={{ height: MAP_HEIGHT }}
      >
        {/* `m-auto` centers a picture that fits, and lets a big one scroll. */}
        <div
          className="relative m-auto shrink-0"
          style={{
            width: canvasSize.width * scale,
            height: canvasSize.height * scale,
          }}
        >
          {/* `inert` also stops clicks, hover effects and tabbing. */}
          <div
            inert
            className="absolute top-0 left-0 origin-top-left"
            style={{
              width: canvasSize.width,
              height: canvasSize.height,
              transform: `scale(${scale})`,
            }}
          >
            <CanvasLinks placedNodes={placedNodes} />

            <div
              className="absolute left-1/2 z-10 flex w-72 -translate-x-1/2 flex-col items-center gap-3"
              style={{ top: `calc(50% - ${CENTER_FIGURE_RADIUS}px)` }}
            >
              <CenterFigure label={centerNode.title} glowColor={glowColor} />
            </div>

            <div className="absolute top-1/2 left-1/2">
              {placedNodes
                .filter(({ node }) => node.id !== tree.centerNodeId)
                .map((placedNode) => (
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
                    onEdit={doNothing}
                    onAddThought={doNothing}
                    onToggleCollapsed={doNothing}
                  />
                ))}
            </div>
          </div>
        </div>
      </div>

      <div
        role="toolbar"
        aria-label="Zoom the preview"
        className={cn(
          floatingPanelClasses,
          'absolute right-3 bottom-3 flex items-center gap-1 p-1',
        )}
      >
        <CanvasIconButton
          label="Zoom out"
          icon={<ZoomOut className="size-4" aria-hidden />}
          onClick={() => setZoom(keepWithinLimits(zoom / ZOOM_STEP))}
          isDisabled={zoom <= MIN_ZOOM}
        />
        <span className="w-10 text-center text-[11px] text-slate-400">
          {Math.round(zoom * 100)}%
        </span>
        <CanvasIconButton
          label="Zoom in"
          icon={<ZoomIn className="size-4" aria-hidden />}
          onClick={() => setZoom(keepWithinLimits(zoom * ZOOM_STEP))}
          isDisabled={zoom >= MAX_ZOOM}
        />
        <CanvasIconButton
          label="Fit the whole tree"
          icon={<Maximize className="size-4" aria-hidden />}
          onClick={() => setZoom(MIN_ZOOM)}
          isDisabled={zoom === MIN_ZOOM}
        />
      </div>
    </div>
  )
}
