import { afterEach, describe, expect, it, vi } from 'vitest'
import { createTree } from '@/models/treeOperations'
import { localTreeStorage } from './localTreeStorage'
import { toSavedTree } from './savedTree'

function makeSavedTree(id: string) {
  return toSavedTree(
    createTree({
      id,
      name: `Tree ${id}`,
      centerLabel: 'Me',
      firstQuestion: '',
      glowColorId: 'gold',
    }),
  )
}

describe('localTreeStorage', () => {
  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('starts empty', async () => {
    expect(await localTreeStorage.list()).toEqual({
      records: [],
      unreadableCount: 0,
    })
  })

  it('keeps what is saved, and replaces a tree saved again', async () => {
    const first = makeSavedTree('a')
    await localTreeStorage.save(first)
    await localTreeStorage.save(makeSavedTree('b'))
    await localTreeStorage.save({ ...first, name: 'Renamed' })

    const { records } = await localTreeStorage.list()

    expect(records.map((record) => record.name).sort()).toEqual([
      'Renamed',
      'Tree b',
    ])
  })

  it('forgets a tree that is removed', async () => {
    await localTreeStorage.save(makeSavedTree('a'))
    await localTreeStorage.save(makeSavedTree('b'))

    await localTreeStorage.remove('a')

    const { records } = await localTreeStorage.list()
    expect(records.map((record) => record.id)).toEqual(['b'])
  })

  it('skips and counts entries it cannot read, and leaves other keys alone', async () => {
    await localTreeStorage.save(makeSavedTree('good'))
    window.localStorage.setItem('roots.tree.broken', '{not json')
    window.localStorage.setItem('roots.tree.wrong-shape', '{"id":"x"}')
    // An entry stored under another tree's key is not trusted either.
    window.localStorage.setItem(
      'roots.tree.other',
      JSON.stringify(makeSavedTree('someone-else')),
    )
    window.localStorage.setItem('unrelated', 'keep me')

    const { records, unreadableCount } = await localTreeStorage.list()

    expect(records.map((record) => record.id)).toEqual(['good'])
    expect(unreadableCount).toBe(3)
    expect(window.localStorage.getItem('unrelated')).toBe('keep me')
  })

  it('fails to save when the browser has no room', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError')
    })

    await expect(localTreeStorage.save(makeSavedTree('a'))).rejects.toThrow()
  })

  describe('hearing about changes from another tab', () => {
    it('tells a listener about changes to trees, and to nothing else', () => {
      const listener = vi.fn()
      const stopListening = localTreeStorage.subscribe!(listener)

      window.dispatchEvent(new StorageEvent('storage', { key: 'roots.tree.a' }))
      expect(listener).toHaveBeenCalledTimes(1)

      // Everything was cleared.
      window.dispatchEvent(new StorageEvent('storage', { key: null }))
      expect(listener).toHaveBeenCalledTimes(2)

      window.dispatchEvent(new StorageEvent('storage', { key: 'unrelated' }))
      expect(listener).toHaveBeenCalledTimes(2)

      stopListening()
      window.dispatchEvent(new StorageEvent('storage', { key: 'roots.tree.a' }))
      expect(listener).toHaveBeenCalledTimes(2)
    })
  })
})
