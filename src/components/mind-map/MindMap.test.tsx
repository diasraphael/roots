import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MindMap from '@/components/mind-map/MindMap'
import { createMapIds } from '@/components/mind-map/ids'
import { compactLayout, wideLayout } from '@/components/mind-map/layouts'
import { topics } from '@/data/topics'

function mockMatchMedia(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation(() => ({
      matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('MindMap', () => {
  it('renders a pill for every topic', () => {
    render(<MindMap />)
    for (const topic of topics) {
      expect(screen.getByText(topic.label.toUpperCase())).toBeInTheDocument()
    }
  })

  it('is exposed as a single labelled image', () => {
    render(<MindMap />)
    expect(screen.getByRole('img', { name: /mind map/i })).toBeInTheDocument()
  })

  it('uses the compact layout on small screens', () => {
    mockMatchMedia(false)
    render(<MindMap />)
    expect(screen.getByRole('img')).toHaveAttribute(
      'viewBox',
      `0 0 ${compactLayout.width} ${compactLayout.height}`,
    )
  })

  it('uses the wide layout from the sm breakpoint up', () => {
    mockMatchMedia(true)
    render(<MindMap />)
    expect(screen.getByRole('img')).toHaveAttribute(
      'viewBox',
      `0 0 ${wideLayout.width} ${wideLayout.height}`,
    )
  })
})

describe('svg ids', () => {
  it('keeps defs ids unique when several maps are on the page', () => {
    const { container } = render(
      <>
        <MindMap />
        <MindMap />
      </>,
    )
    const ids = [...container.querySelectorAll('[id]')].map((el) => el.id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('references only defs that exist', () => {
    const { container } = render(<MindMap />)
    const refs = [...container.querySelectorAll('[filter], [fill]')]
      .flatMap((el) => [el.getAttribute('filter'), el.getAttribute('fill')])
      .filter((value): value is string => !!value?.startsWith('url(#'))
    expect(refs.length).toBeGreaterThan(0)
    for (const ref of refs) {
      const id = ref.slice('url(#'.length, -1)
      expect(container.querySelector(`[id="${id}"]`), ref).not.toBeNull()
    }
  })

  it('strips characters that are unsafe inside url(#...)', () => {
    const ids = createMapIds(':r1a:«x»')
    for (const id of Object.values(ids)) {
      expect(id).toMatch(/^[a-zA-Z0-9_-]+$/)
    }
  })
})

describe('layouts', () => {
  it.each([
    ['wide', wideLayout],
    ['compact', compactLayout],
  ])('%s layout places every topic inside the canvas', (_name, layout) => {
    for (const topic of topics) {
      const placement = layout.placements[topic.id]
      expect(placement, topic.id).toBeDefined()

      const [x, y] = placement.position
      const halfWidth = layout.pill.width(topic.label) / 2
      const halfHeight = layout.pill.height / 2
      expect(x - halfWidth).toBeGreaterThanOrEqual(0)
      expect(x + halfWidth).toBeLessThanOrEqual(layout.width)
      expect(y - halfHeight).toBeGreaterThanOrEqual(0)
      expect(y + halfHeight).toBeLessThanOrEqual(layout.height)
    }
  })

  it.each([
    ['wide', wideLayout],
    ['compact', compactLayout],
  ])('%s layout keeps label pills from overlapping', (_name, layout) => {
    const boxes = topics.map((topic) => {
      const [x, y] = layout.placements[topic.id].position
      return {
        id: topic.id,
        x,
        y,
        width: layout.pill.width(topic.label),
        height: layout.pill.height,
      }
    })

    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) {
        const overlaps =
          Math.abs(a.x - b.x) < (a.width + b.width) / 2 &&
          Math.abs(a.y - b.y) < (a.height + b.height) / 2
        expect(overlaps, `${a.id} overlaps ${b.id}`).toBe(false)
      }
    }
  })
})
