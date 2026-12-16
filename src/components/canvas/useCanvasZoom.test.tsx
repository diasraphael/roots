import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCanvasZoom } from './useCanvasZoom'

/** Shows the zoom and has buttons for the rest of what the hook returns. */
function Example({ canvasWidth = 2000, canvasHeight = 1000 }) {
  const canvasZoom = useCanvasZoom(canvasWidth, canvasHeight)

  return (
    <>
      <div ref={canvasZoom.scrollAreaRef} data-testid="scroll-area" />
      <output>{Math.round(canvasZoom.zoom * 100)}%</output>
      <button onClick={canvasZoom.zoomIn}>In</button>
      <button onClick={canvasZoom.fitToScreen}>Fit</button>
      <button onClick={canvasZoom.centerView}>Center</button>
    </>
  )
}

/** The test browser has no screen, so give every element a size. */
function pretendTheScrollAreaSizeIs(width: number, height: number) {
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => width,
  })
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get: () => height,
  })
}

describe('useCanvasZoom', () => {
  beforeEach(() => pretendTheScrollAreaSizeIs(1032, 760))

  afterEach(() => {
    vi.unstubAllGlobals()
    // Removes the pretend sizes, so other tests see the normal ones.
    delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth
    delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight
  })

  it('slides to the new zoom, instead of jumping, for someone who allows motion', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: !query.includes('reduce'),
      media: query,
    }))
    render(<Example />)

    fireEvent.click(screen.getByRole('button', { name: 'In' }))

    // Not there yet at the first moment, and there a little later.
    expect(screen.getByRole('status')).toHaveTextContent('100%')
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('120%'),
    )
  })

  it('starts at 100%, even when the tree is bigger than the screen', () => {
    render(<Example />)

    expect(screen.getByRole('status')).toHaveTextContent('100%')
  })

  it('does not change the zoom when the tree grows', () => {
    const { rerender } = render(<Example canvasWidth={2000} />)

    rerender(<Example canvasWidth={6000} />)

    expect(screen.getByRole('status')).toHaveTextContent('100%')
  })

  it('shrinks to fit the screen when asked to, and never grows past 100%', () => {
    const { rerender } = render(
      <Example canvasWidth={2000} canvasHeight={1000} />,
    )

    // 1000 free sideways of 2000 is 50%, and 600 free upwards of 1000 is 60%.
    fireEvent.click(screen.getByRole('button', { name: 'Fit' }))
    expect(screen.getByRole('status')).toHaveTextContent('50%')

    rerender(<Example canvasWidth={400} canvasHeight={300} />)
    fireEvent.click(screen.getByRole('button', { name: 'Fit' }))
    expect(screen.getByRole('status')).toHaveTextContent('100%')
  })

  it('centers the view without changing the zoom', () => {
    render(<Example canvasWidth={2000} canvasHeight={1000} />)
    fireEvent.click(screen.getByRole('button', { name: 'Fit' }))
    fireEvent.click(screen.getByRole('button', { name: 'In' }))
    const zoomBefore = screen.getByRole('status').textContent

    fireEvent.click(screen.getByRole('button', { name: 'Center' }))

    expect(screen.getByRole('status')).toHaveTextContent(zoomBefore as string)
  })

  it('zooms with Safari pinch gestures', () => {
    render(<Example />)

    const startPinch = new Event('gesturestart', { cancelable: true })
    const movePinch = Object.assign(
      new Event('gesturechange', { cancelable: true }),
      { scale: 1.5 },
    )
    act(() => {
      document.dispatchEvent(startPinch)
      document.dispatchEvent(movePinch)
    })

    expect(screen.getByRole('status')).toHaveTextContent('150%')
    // Cancelled, so Safari does not zoom the whole page as well.
    expect(movePinch.defaultPrevented).toBe(true)
  })
})
