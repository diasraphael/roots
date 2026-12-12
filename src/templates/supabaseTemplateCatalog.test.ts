import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { createLazyTemplateCatalog } from './lazyTemplateCatalog'
import { createSupabaseTemplateCatalog } from './supabaseTemplateCatalog'
import { ShareRefusedError } from './templateCatalog'

type Result = {
  data?: unknown
  error: { message: string; code?: string } | null
}

/**
 * A pretend Supabase client. Every step of a query is recorded, and the
 * query answers with `result` when it is awaited, like the real one.
 */
function createFakeClient(result: Result = { data: [], error: null }) {
  const calls: [string, ...unknown[]][] = []
  const query: Record<string, unknown> = {
    then: (resolve: (value: Result) => unknown) => resolve(result),
  }
  for (const method of [
    'select',
    'eq',
    'order',
    'limit',
    'maybeSingle',
    'upsert',
    'delete',
  ] as const) {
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

const row = {
  id: 'template-1',
  owner_id: 'ada-id',
  name: 'My tree',
  author_name: 'Ada',
  thought_count: 3,
  updated_at: '2026-12-11T20:00:00.123+00:00',
}

describe('Supabase template catalog', () => {
  it('lists only shared rows, newest first, without their trees', async () => {
    const { client, calls } = createFakeClient({ data: [row], error: null })

    const templates = await createSupabaseTemplateCatalog(client).list()

    expect(templates).toEqual([
      {
        id: 'template-1',
        ownerId: 'ada-id',
        name: 'My tree',
        authorName: 'Ada',
        thoughtCount: 3,
        updatedAt: '2026-12-11T20:00:00.123Z',
      },
    ])
    expect(calls).toContainEqual(['eq', 'is_template', true])
    expect(calls).toContainEqual(['order', 'updated_at', { ascending: false }])
    const select = calls.find(([method]) => method === 'select')!
    expect(select[1]).not.toContain('tree_json')
  })

  it('skips a row that is not shaped like a template', async () => {
    const { client } = createFakeClient({
      data: [{ ...row, author_name: null }, row],
      error: null,
    })

    const templates = await createSupabaseTemplateCatalog(client).list()

    expect(templates.map(({ id }) => id)).toEqual(['template-1'])
  })

  it('reads the tree of one shared template', async () => {
    const { client, calls } = createFakeClient({
      data: { tree_json: '{"a":1}' },
      error: null,
    })

    const treeJson =
      await createSupabaseTemplateCatalog(client).getTreeJson('template-1')

    expect(treeJson).toBe('{"a":1}')
    expect(calls).toContainEqual(['eq', 'id', 'template-1'])
    expect(calls).toContainEqual(['eq', 'is_template', true])
  })

  it('answers null for a template that is gone', async () => {
    const { client } = createFakeClient({ data: null, error: null })

    expect(
      await createSupabaseTemplateCatalog(client).getTreeJson('template-1'),
    ).toBeNull()
  })

  it('shares a tree as a template owned by the person sharing', async () => {
    const { client, calls } = createFakeClient()

    await createSupabaseTemplateCatalog(client).publish('ada-id', {
      id: 'template-1',
      name: 'My tree',
      authorName: 'Ada',
      thoughtCount: 3,
      treeJson: '{"a":1}',
    })

    const upsert = calls.find(([method]) => method === 'upsert')!
    expect(upsert[1]).toMatchObject({
      id: 'template-1',
      owner_id: 'ada-id',
      name: 'My tree',
      author_name: 'Ada',
      is_template: true,
      thought_count: 3,
      tree_json: '{"a":1}',
    })
    expect(upsert[2]).toEqual({ onConflict: 'id' })
  })

  it('removes only a template of the owner who is asking', async () => {
    const { client, calls } = createFakeClient()

    await createSupabaseTemplateCatalog(client).remove('ada-id', 'template-1')

    expect(calls).toContainEqual(['delete'])
    expect(calls).toContainEqual(['eq', 'id', 'template-1'])
    expect(calls).toContainEqual(['eq', 'owner_id', 'ada-id'])
    expect(calls).toContainEqual(['eq', 'is_template', true])
  })

  it('passes on the database’s own reason for turning a share down', async () => {
    const { client } = createFakeClient({
      error: { message: 'You can share up to 20 templates.', code: 'P0001' },
    })

    await expect(
      createSupabaseTemplateCatalog(client).publish('ada-id', {
        id: 't',
        name: 'n',
        authorName: 'a',
        thoughtCount: 0,
        treeJson: '{}',
      }),
    ).rejects.toBeInstanceOf(ShareRefusedError)
  })

  it('fails when the database says no', async () => {
    const { client } = createFakeClient({ error: { message: 'row-level' } })
    const catalog = createSupabaseTemplateCatalog(client)

    await expect(catalog.list()).rejects.toThrow('row-level')
    await expect(catalog.getTreeJson('t')).rejects.toThrow('row-level')
    await expect(
      catalog.publish('ada-id', {
        id: 't',
        name: 'n',
        authorName: 'a',
        thoughtCount: 0,
        treeJson: '{}',
      }),
    ).rejects.toThrow('row-level')
    await expect(catalog.remove('ada-id', 't')).rejects.toThrow('row-level')
  })
})

describe('lazy template catalog', () => {
  it('does not fetch the real catalog until it is used, and then passes on what it is asked', async () => {
    const real = {
      list: vi.fn(async () => []),
      getTreeJson: vi.fn(async () => null),
      publish: vi.fn(async () => {}),
      remove: vi.fn(async () => {}),
    }
    const load = vi.fn(async () => real)
    const catalog = createLazyTemplateCatalog(load)
    expect(load).not.toHaveBeenCalled()

    await catalog.list()
    await catalog.getTreeJson('t')
    await catalog.remove('ada-id', 't')

    expect(real.list).toHaveBeenCalled()
    expect(real.getTreeJson).toHaveBeenCalledWith('t')
    expect(real.remove).toHaveBeenCalledWith('ada-id', 't')
  })
})
