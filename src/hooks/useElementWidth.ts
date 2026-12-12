import { useLayoutEffect, useRef, useState } from 'react'

/**
 * How wide an element is, kept up to date as it changes. The width is
 * `fallbackWidth` until it has been measured, and where the page cannot
 * measure, such as in the test browser.
 */
export function useElementWidth<ElementType extends HTMLElement>(
  fallbackWidth: number,
) {
  const elementRef = useRef<ElementType>(null)
  const [width, setWidth] = useState(0)

  useLayoutEffect(() => {
    const element = elementRef.current
    if (!element) return

    function measure() {
      if (element) setWidth(element.clientWidth)
    }

    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { elementRef, width: width || fallbackWidth }
}
