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
/**
 * The most one wheel event can count for. A trackpad pinch sends many small
 * ones, but a mouse wheel sends one big one for each notch, which would
 * otherwise zoom far too much at once.
 */
const MAX_WHEEL_AMOUNT = 20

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
      setZoom(latestZoomRef.current)
    }

    function zoomWithWheel(event: WheelEvent) {
      if (!event.ctrlKey) return
      event.preventDefault()
      const amount = Math.max(
        -MAX_WHEEL_AMOUNT,
        Math.min(MAX_WHEEL_AMOUNT, event.deltaY),
      )
      zoomTo(latestZoomRef.current * Math.exp(-amount * PINCH_SPEED))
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
    zoomIn: () => setZoom(keepWithinLimits(zoom * ZOOM_STEP)),
    zoomOut: () => setZoom(keepWithinLimits(zoom / ZOOM_STEP)),
    fitToScreen: () => {
      setZoom(fittedZoom)
      setCenterRequests((requests) => requests + 1)
    },
    canZoomIn: zoom < MAX_ZOOM,
    canZoomOut: zoom > MIN_ZOOM,
  }
}
