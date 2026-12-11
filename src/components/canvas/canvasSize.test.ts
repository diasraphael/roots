import { describe, expect, it } from 'vitest'
import { RING_WIDTH_STRETCH } from '@/models/treeLayout'
import { getCanvasSize } from './canvasSize'

describe('getCanvasSize', () => {
  it('leaves room for the figure even when there is nothing around it', () => {
    const { width, height } = getCanvasSize(0)

    expect(height).toBeGreaterThanOrEqual(480)
    expect(width).toBeGreaterThan(0)
  })

  it('grows with the outer ring, wider than tall because the rings are ovals', () => {
    const small = getCanvasSize(300)
    const big = getCanvasSize(600)

    expect(big.width).toBeGreaterThan(small.width)
    expect(big.height).toBeGreaterThan(small.height)
    expect(big.width - small.width).toBeCloseTo(2 * 300 * RING_WIDTH_STRETCH)
  })
})
