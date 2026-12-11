import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadTextFile, makeTreeFileName } from '@/utils/downloadTextFile'

describe('makeTreeFileName', () => {
  it('turns a tree name into a safe file name', () => {
    expect(makeTreeFileName('My Life Universe')).toBe(
      'my-life-universe.roots.json',
    )
    expect(makeTreeFileName('  Café & Co. / 2026!  ')).toBe(
      'caf-co-2026.roots.json',
    )
  })

  it('falls back to "tree" when nothing usable is left', () => {
    expect(makeTreeFileName('???')).toBe('tree.roots.json')
  })
})

describe('downloadTextFile', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    // jsdom has no `createObjectURL`, so the test adds it and removes it here.
    Reflect.deleteProperty(URL, 'createObjectURL')
    Reflect.deleteProperty(URL, 'revokeObjectURL')
  })

  it('downloads the file and frees its address only after a delay', () => {
    vi.useFakeTimers()
    URL.createObjectURL = vi.fn(() => 'blob:file')
    URL.revokeObjectURL = vi.fn()
    const clickedLinks: HTMLAnchorElement[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clickedLinks.push(this)
    })

    downloadTextFile('my-tree.roots.json', '{}')

    expect(clickedLinks).toHaveLength(1)
    expect(clickedLinks[0].download).toBe('my-tree.roots.json')
    expect(clickedLinks[0].href).toBe('blob:file')
    expect(document.body.contains(clickedLinks[0])).toBe(false)

    expect(URL.revokeObjectURL).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:file')
  })
})
