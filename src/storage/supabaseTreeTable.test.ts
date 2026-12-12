import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { createLazyTreeTable } from './lazyTreeTable'
import type { SavedTree } from './savedTree'
import { createSupabaseTreeTable } from './supabaseTreeTable'

type Result = { data?: unknown; error: { message: string } | null }

/**
 * A pretend Supabase client. Every step of a query is recorded, and the
 * query answers with `result` when it is awaited, like the real one.
 */
function createFakeClient(result: Result = { data: [], error: null }) {
  const calls: [string, ...unknown[]][] = []
  const query: Record<string, unknown> = {
    then: (resolve: (value: Result) => unknown) => resolve(result),
  }
  for (const method of ['select', 'eq', 'order', 'upsert', 'delete'] as const) {
    query[method] = (...args: unknown[]) => {
      calls.push([method, ...args])
      return query
    }
  }
  const client = {
    from: (table: string) => {
      calls.push(['from', table])
      return query
    },
  } as unknown as SupabaseClient
  return { client, calls }
}

const savedTree: SavedTree = {
  id: 'tree-1',
  name: 'My tree',
  isTemplate: false,
  thoughtCount: 3,
  updatedAt: '2026-12-11T20:00:00.123Z',
  treeJson: '{"a":1}',
}

describe('Supabase tree table', () => {
  it('reads the rows of one owner, newest first, in the app’s own shape', async () => {
    const { client, calls } = createFakeClient({
      data: [
        {
          id: 'tree-1',
          name: 'My tree',
          is_template: true,
          thought_count: 3,
          // The database writes times in this form.
          updated_at: '2026-12-11T20:00:00.123+00:00',
          tree_json: '{"a":1}',
        },
      ],
      error: null,
    })

    const rows = await createSupabaseTreeTable(client).list('ada-id')

    expect(rows).toEqual([
      {
        id: 'tree-1',
        name: 'My tree',
        isTemplate: true,
        thoughtCount: 3,
        // Written the way the app writes times, so they compare as text.
        updatedAt: '2026-12-11T20:00:00.123Z',
        treeJson: '{"a":1}',
      },
    ])
    expect(calls).toContainEqual(['from', 'trees'])
    expect(calls).toContainEqual(['eq', 'owner_id', 'ada-id'])
    expect(calls).toContainEqual(['order', 'updated_at', { ascending: false }])
  })

  it('leaves a time it cannot understand as it is, to be rejected later', async () => {
    const { client } = createFakeClient({
      data: [{ updated_at: 'not a time' }],
      error: null,
    })

    const [row] = (await createSupabaseTreeTable(client).list('ada-id')) as {
      updatedAt: unknown
    }[]

    expect(row.updatedAt).toBe('not a time')
  })

  it('saves a tree for its owner without touching whether it is a template', async () => {
    const { client, calls } = createFakeClient()

    await createSupabaseTreeTable(client).upsert('ada-id', {
      ...savedTree,
      isTemplate: true,
    })

    const upsert = calls.find(([method]) => method === 'upsert')!
    expect(upsert[1]).toEqual({
      id: 'tree-1',
      owner_id: 'ada-id',
      name: 'My tree',
      thought_count: 3,
      updated_at: '2026-12-11T20:00:00.123Z',
      tree_json: '{"a":1}',
    })
    expect(upsert[1]).not.toHaveProperty('is_template')
    expect(upsert[2]).toEqual({ onConflict: 'id' })
  })

  it('removes a tree only if the owner is the one asking', async () => {
    const { client, calls } = createFakeClient()

    await createSupabaseTreeTable(client).remove('ada-id', 'tree-1')

    expect(calls).toContainEqual(['delete'])
    expect(calls).toContainEqual(['eq', 'id', 'tree-1'])
    expect(calls).toContainEqual(['eq', 'owner_id', 'ada-id'])
  })

  it('fails when the database says no', async () => {
    const { client } = createFakeClient({ error: { message: 'row-level' } })
    const table = createSupabaseTreeTable(client)

    await expect(table.list('ada-id')).rejects.toThrow('row-level')
    await expect(table.upsert('ada-id', savedTree)).rejects.toThrow('row-level')
    await expect(table.remove('ada-id', 'tree-1')).rejects.toThrow('row-level')
  })
})

describe('lazy tree table', () => {
  it('does not fetch the real table until it is used, and then only once', async () => {
    const real = {
      list: vi.fn(async () => []),
      upsert: vi.fn(async () => {}),
      remove: vi.fn(async () => {}),
    }
    const load = vi.fn(async () => real)
    const table = createLazyTreeTable(load)
    expect(load).not.toHaveBeenCalled()

    await table.list('ada-id')
    await table.upsert('ada-id', savedTree)
    await table.remove('ada-id', 'tree-1')

    expect(real.list).toHaveBeenCalledWith('ada-id')
    expect(real.upsert).toHaveBeenCalledWith('ada-id', savedTree)
    expect(real.remove).toHaveBeenCalledWith('ada-id', 'tree-1')
  })
})
