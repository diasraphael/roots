import { describe, expect, it, vi } from 'vitest'
import { createMemoryTreeTable } from '@/test/memoryTreeTable'
import { createCloudTreeStorage } from './cloudTreeStorage'
import type { SavedTree } from './savedTree'
import type { TreeTable } from './treeTable'

function savedTree(id: string, name = `Tree ${id}`): SavedTree {
  return {
    id,
    name,
    isTemplate: false,
    thoughtCount: 0,
    updatedAt: '2026-12-11T20:00:00.000Z',
    treeJson: '{}',
  }
}

/** Lets a test finish each write when it chooses, to make them overlap. */
function createSlowTable() {
  const written: string[] = []
  const finishers: (() => void)[] = []
  const table: TreeTable = {
    async list() {
      return []
    },
    upsert: (_ownerId, tree) =>
      new Promise<void>((resolve) => {
        finishers.push(() => {
          written.push(tree.name)
          resolve()
        })
      }),
    async remove(_ownerId, treeId) {
      written.push(`removed ${treeId}`)
    },
  }
  return { table, written, finishers }
}

describe('cloud tree storage', () => {
  it('saves and lists the trees of one account', async () => {
    const table = createMemoryTreeTable()
    const storage = createCloudTreeStorage(table, 'user-1')

    await storage.save(savedTree('a'))

    const { records, unreadableCount } = await storage.list()
    expect(records.map((record) => record.id)).toEqual(['a'])
    expect(unreadableCount).toBe(0)
  })

  it('never shows the trees of another account', async () => {
    const table = createMemoryTreeTable()
    await createCloudTreeStorage(table, 'user-1').save(savedTree('mine'))
    await createCloudTreeStorage(table, 'user-2').save(savedTree('theirs'))

    const { records } = await createCloudTreeStorage(table, 'user-1').list()

    expect(records.map((record) => record.id)).toEqual(['mine'])
  })

  it('counts rows it cannot read, and leaves them out', async () => {
    const table = createMemoryTreeTable()
    table.list = async () => [savedTree('good'), { id: 'broken' }, null]
    const storage = createCloudTreeStorage(table, 'user-1')

    const { records, unreadableCount } = await storage.list()

    expect(records.map((record) => record.id)).toEqual(['good'])
    expect(unreadableCount).toBe(2)
  })

  it('removes a tree', async () => {
    const table = createMemoryTreeTable()
    const storage = createCloudTreeStorage(table, 'user-1')
    await storage.save(savedTree('a'))

    await storage.remove('a')

    expect((await storage.list()).records).toEqual([])
  })

  it('finishes saving a tree before it starts saving the next version', async () => {
    const { table, written, finishers } = createSlowTable()
    const storage = createCloudTreeStorage(table, 'user-1')

    const first = storage.save(savedTree('a', 'first'))
    const second = storage.save(savedTree('a', 'second'))
    await vi.waitFor(() => expect(finishers).toHaveLength(1))
    // Only the first is on its way. The second waits its turn.
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(finishers).toHaveLength(1)

    finishers[0]()
    await first
    await vi.waitFor(() => expect(finishers).toHaveLength(2))
    finishers[1]()
    await second

    expect(written).toEqual(['first', 'second'])
  })

  it('does not let a slow save land after the tree was removed', async () => {
    const { table, written, finishers } = createSlowTable()
    const storage = createCloudTreeStorage(table, 'user-1')

    const save = storage.save(savedTree('a', 'draft'))
    const remove = storage.remove('a')
    await vi.waitFor(() => expect(finishers).toHaveLength(1))
    finishers[0]()
    await Promise.all([save, remove])

    expect(written).toEqual(['draft', 'removed a'])
  })

  it('keeps going after a save fails', async () => {
    const upsert = vi
      .fn<TreeTable['upsert']>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(undefined)
    const storage = createCloudTreeStorage(
      { ...createMemoryTreeTable(), upsert },
      'user-1',
    )

    await expect(storage.save(savedTree('a'))).rejects.toThrow('offline')
    await expect(storage.save(savedTree('a'))).resolves.toBeUndefined()
  })

  it('tells listeners when the page comes back into view', () => {
    const storage = createCloudTreeStorage(createMemoryTreeTable(), 'user-1')
    const listener = vi.fn()
    const stop = storage.subscribe!(listener)

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(listener).not.toHaveBeenCalled()

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(listener).toHaveBeenCalledTimes(1)

    stop()
    document.dispatchEvent(new Event('visibilitychange'))
    expect(listener).toHaveBeenCalledTimes(1)
    vi.restoreAllMocks()
  })
})
