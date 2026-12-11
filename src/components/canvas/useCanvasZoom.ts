import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const MIN_ZOOM = 0.25
const MAX_ZOOM = 2
/** Each press of zoom in or out multiplies the zoom by this much. */
const ZOOM_STEP = 1.2

/**
 * Space the bars take around the canvas, in pixels. These match the padding
 * of the scroll area in `TreeCanvas`, so a tree that fits really is visible.
 */
const SPACE_TAKEN_SIDEWAYS = 32
const SPACE_TAKEN_UPWARDS = 160

/** How much one unit of a pinch moves the zoom. Pinches send small units. */
const PINCH_SPEED = 0.01

function keepWithinLimits(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

/**
 * How zoomed in the canvas is. Until you zoom yourself, the tree is fitted
 * to the screen: it shrinks to be seen whole, but never grows past 100%.
 * "Fit" goes back to that.
 */
export function useCanvasZoom(canvasWidth: number, canvasHeight: number) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  // Null means "fitted to the screen".
  const [chosenZoom, setChosenZoom] = useState<number | null>(null)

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

  // Before the area has been measured, show the tree at its full size.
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
  const zoom = chosenZoom ?? fittedZoom

  // The pinch handlers below run many times between two renders, so they
  // read the latest zoom from here instead of from the render they began in.
  const latestZoomRef = useRef(zoom)
  useLayoutEffect(() => {
    latestZoomRef.current = zoom
  }, [zoom])

  // Pinching on a trackpad. Chrome and Firefox send it as a wheel with the
  // Ctrl key held, and Safari as its own "gesture" events. Both are caught on
  // the page, so the browser does not zoom the whole page instead.
  useEffect(() => {
    function zoomTo(newZoom: number) {
      latestZoomRef.current = keepWithinLimits(newZoom)
      setChosenZoom(latestZoomRef.current)
    }

    function zoomWithWheel(event: WheelEvent) {
      if (!event.ctrlKey) return
      event.preventDefault()
      zoomTo(latestZoomRef.current * Math.exp(-event.deltaY * PINCH_SPEED))
    }

    // Safari reports how far the fingers have spread since the pinch began.
    let zoomWhenPinchBegan = 1
    function beginPinch(event: Event) {
      event.preventDefault()
      zoomWhenPinchBegan = latestZoomRef.current
    }
    function movePinch(event: Event) {
      event.preventDefault()
      zoomTo(zoomWhenPinchBegan * (event as Event & { scale: number }).scale)
    }

    // Not passive, because the browser's own zoom has to be cancelled.
    document.addEventListener('wheel', zoomWithWheel, { passive: false })
    document.addEventListener('gesturestart', beginPinch)
    document.addEventListener('gesturechange', movePinch)
    return () => {
      document.removeEventListener('wheel', zoomWithWheel)
      document.removeEventListener('gesturestart', beginPinch)
      document.removeEventListener('gesturechange', movePinch)
    }
  }, [])

  return {
    scrollAreaRef,
    zoom,
    zoomIn: () => setChosenZoom(keepWithinLimits(zoom * ZOOM_STEP)),
    zoomOut: () => setChosenZoom(keepWithinLimits(zoom / ZOOM_STEP)),
    fitToScreen: () => setChosenZoom(null),
    canZoomIn: zoom < MAX_ZOOM,
    canZoomOut: zoom > MIN_ZOOM,
  }
}
