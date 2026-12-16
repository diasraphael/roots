import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { usePinchZoom } from '@/hooks/usePinchZoom'

const MIN_ZOOM = 0.25
const MAX_ZOOM = 2
/** Each press of zoom in or out multiplies the zoom by this much. */
const ZOOM_STEP = 1.2
/** How long the buttons take to move the zoom to where it is going. */
const ZOOM_MS = 240

/**
 * Space the bars take around the canvas, in pixels. These match the padding
 * of the scroll area in `TreeCanvas`, so a tree that fits really is visible.
 */
const SPACE_TAKEN_SIDEWAYS = 32
const SPACE_TAKEN_UPWARDS = 160

function keepWithinLimits(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

/**
 * How zoomed in the canvas is, and where it is scrolled to. The zoom stays
 * where it is while the tree grows, starting at 100%. "Fit" is the one thing
 * that shrinks the tree to be seen whole, and only when it is pressed.
 * The view is centered when the tree opens and on "Fit". Zooming and growing
 * keep whatever is in the middle of the screen in the middle.
 */
export function useCanvasZoom(canvasWidth: number, canvasHeight: number) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const [zoom, setZoom] = useState(1)
  // Goes up every time the view should be centered, like when "Fit" is pressed.
  const [centerRequests, setCenterRequests] = useState(0)

  // Keeps the size of the visible area up to date as the window changes.
  useLayoutEffect(() => {
    const scrollArea = scrollAreaRef.current
    if (!scrollArea) return

    function measure() {
      if (!scrollArea) return
      setViewport({
        width: scrollArea.clientWidth,
        height: scrollArea.clientHeight,
      })
    }

    measure()
    // Not every environment can watch sizes, such as the test browser.
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(scrollArea)
    return () => observer.disconnect()
  }, [])

  // The zoom at which the whole tree fits the visible area, never past 100%.
  const hasMeasuredViewport = viewport.width > 0 && viewport.height > 0
  const fittedZoom = hasMeasuredViewport
    ? keepWithinLimits(
        Math.min(
          1,
          (viewport.width - SPACE_TAKEN_SIDEWAYS) / canvasWidth,
          (viewport.height - SPACE_TAKEN_UPWARDS) / canvasHeight,
        ),
      )
    : 1

  // Scrolls the view when the canvas changes size. The canvas is centered in
  // the scroll area, so the point in the middle of the screen is measured
  // from the middle of the canvas, and kept at the same distance, scaled by
  // the zoom.
  const previousView = useRef<{
    zoom: number
    scrollWidth: number
    scrollHeight: number
    centerRequests: number
  } | null>(null)
  useLayoutEffect(() => {
    const scrollArea = scrollAreaRef.current
    if (!scrollArea) return

    const previous = previousView.current
    if (!previous || previous.centerRequests !== centerRequests) {
      scrollArea.scrollLeft =
        (scrollArea.scrollWidth - scrollArea.clientWidth) / 2
      scrollArea.scrollTop =
        (scrollArea.scrollHeight - scrollArea.clientHeight) / 2
    } else {
      const zoomChange = zoom / previous.zoom
      const distanceRight =
        scrollArea.scrollLeft +
        scrollArea.clientWidth / 2 -
        previous.scrollWidth / 2
      const distanceDown =
        scrollArea.scrollTop +
        scrollArea.clientHeight / 2 -
        previous.scrollHeight / 2
      scrollArea.scrollLeft =
        scrollArea.scrollWidth / 2 +
        distanceRight * zoomChange -
        scrollArea.clientWidth / 2
      scrollArea.scrollTop =
        scrollArea.scrollHeight / 2 +
        distanceDown * zoomChange -
        scrollArea.clientHeight / 2
    }

    previousView.current = {
      zoom,
      scrollWidth: scrollArea.scrollWidth,
      scrollHeight: scrollArea.scrollHeight,
      centerRequests,
    }
  }, [zoom, canvasWidth, canvasHeight, centerRequests])

  // The buttons slide the zoom to its new value, a step at a time, so the
  // scrolling above follows each step and the middle stays in the middle.
  // Where animation is not wanted, or cannot be told, the zoom just jumps.
  const frame = useRef(0)
  const goalZoom = useRef(zoom)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  /** Sets the zoom at once, stopping any slide that is going on. */
  const jumpTo = useCallback((newZoom: number) => {
    cancelAnimationFrame(frame.current)
    goalZoom.current = newZoom
    setZoom(newZoom)
  }, [])

  function slideTo(newZoom: number) {
    if (!canAnimate()) return jumpTo(newZoom)

    cancelAnimationFrame(frame.current)
    goalZoom.current = newZoom
    const from = zoom
    const startedAt = performance.now()
    const step = () => {
      const progress = Math.min(1, (performance.now() - startedAt) / ZOOM_MS)
      const eased = 1 - (1 - progress) ** 3
      setZoom(from + (newZoom - from) * eased)
      if (progress < 1) frame.current = requestAnimationFrame(step)
    }
    frame.current = requestAnimationFrame(step)
  }

  usePinchZoom({ zoom, setZoom: jumpTo, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM })

  return {
    scrollAreaRef,
    zoom,
    // Each press counts from where the last one is going, even mid-slide.
    zoomIn: () => slideTo(keepWithinLimits(goalZoom.current * ZOOM_STEP)),
    zoomOut: () => slideTo(keepWithinLimits(goalZoom.current / ZOOM_STEP)),
    fitToScreen: () => {
      slideTo(fittedZoom)
      setCenterRequests((requests) => requests + 1)
    },
    /** Moves the view back to the middle of the canvas, keeping the zoom. */
    centerView: () => setCenterRequests((requests) => requests + 1),
    canZoomIn: zoom < MAX_ZOOM,
    canZoomOut: zoom > MIN_ZOOM,
  }
}

function canAnimate(): boolean {
  if (typeof window.matchMedia !== 'function') return false
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
