import { describe, expect, it } from 'vitest'
import { makeTreeFileName } from '@/utils/downloadTextFile'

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
