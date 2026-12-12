import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

/** How much one unit of a pinch moves the zoom. Pinches send small units. */
const PINCH_SPEED = 0.01
/**
 * The most one wheel event can count for. A trackpad pinch sends many small
 * ones, but a mouse wheel sends one big one for each notch, which would
 * otherwise zoom far too much at once.
 */
const MAX_WHEEL_AMOUNT = 20

type PinchZoomOptions = {
  zoom: number
  setZoom: (zoom: number) => void
  minZoom: number
  maxZoom: number
  /**
   * Only pinches that happen over this element zoom, and the rest of the
   * page keeps its own zoom. Without it, a pinch anywhere on the page counts.
   */
  area?: RefObject<HTMLElement | null>
}

/**
 * Zooming by pinching on a trackpad. Chrome and Firefox send a pinch as a
 * wheel with the Ctrl key held, and Safari as its own "gesture" events. Both
 * are caught on the page, and cancelled, so the browser does not zoom the
 * whole page instead.
 */
export function usePinchZoom({
  zoom,
  setZoom,
  minZoom,
  maxZoom,
  area,
}: PinchZoomOptions) {
  // The handlers below run many times between two renders, so they read the
  // latest zoom from here instead of from the render they began in.
  const latestZoomRef = useRef(zoom)
  useLayoutEffect(() => {
    latestZoomRef.current = zoom
  }, [zoom])

  // The latest of everything else too, so the listeners are added only once.
  const optionsRef = useRef({ setZoom, minZoom, maxZoom })
  useLayoutEffect(() => {
    optionsRef.current = { setZoom, minZoom, maxZoom }
  })

  useEffect(() => {
    function isOverArea(event: Event) {
      if (!area) return true
      return area.current?.contains(event.target as Node) ?? false
    }

    function zoomTo(newZoom: number) {
      const { setZoom, minZoom, maxZoom } = optionsRef.current
      latestZoomRef.current = Math.min(maxZoom, Math.max(minZoom, newZoom))
      setZoom(latestZoomRef.current)
    }

    function zoomWithWheel(event: WheelEvent) {
      if (!event.ctrlKey || !isOverArea(event)) return
      event.preventDefault()
      const amount = Math.max(
        -MAX_WHEEL_AMOUNT,
        Math.min(MAX_WHEEL_AMOUNT, event.deltaY),
      )
      zoomTo(latestZoomRef.current * Math.exp(-amount * PINCH_SPEED))
    }

    // Safari reports how far the fingers have spread since the pinch began.
    let zoomWhenPinchBegan = 1
    let isPinching = false
    function beginPinch(event: Event) {
      isPinching = isOverArea(event)
      if (!isPinching) return
      event.preventDefault()
      zoomWhenPinchBegan = latestZoomRef.current
    }
    function movePinch(event: Event) {
      if (!isPinching) return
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
  }, [area])
}
