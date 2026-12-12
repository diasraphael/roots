import type { SupabaseClient } from '@supabase/supabase-js'
import type { TreeTable } from './treeTable'

const TABLE = 'trees'

/** Reads and writes the `trees` table made by `supabase/schema.sql`. */
export function createSupabaseTreeTable(client: SupabaseClient): TreeTable {
  return {
    async list(ownerId) {
      const { data, error } = await client
        .from(TABLE)
        .select('id, name, is_template, thought_count, updated_at, tree_json')
        .eq('owner_id', ownerId)
        .order('updated_at', { ascending: false })
      if (error) throw new Error(error.message)

      return data.map((row) => ({
        id: row.id,
        name: row.name,
        isTemplate: row.is_template,
        thoughtCount: row.thought_count,
        updatedAt: toIsoText(row.updated_at),
        treeJson: row.tree_json,
      }))
    },

    async upsert(ownerId, savedTree) {
      const { error } = await client.from(TABLE).upsert(
        {
          id: savedTree.id,
          owner_id: ownerId,
          name: savedTree.name,
          // `is_template` is left out on purpose: a new row gets false, and a
          // row that exists keeps what it has.
          thought_count: savedTree.thoughtCount,
          updated_at: savedTree.updatedAt,
          tree_json: savedTree.treeJson,
        },
        { onConflict: 'id' },
      )
      if (error) throw new Error(error.message)
    },

    async remove(ownerId, treeId) {
      const { error } = await client
        .from(TABLE)
        .delete()
        .eq('id', treeId)
        .eq('owner_id', ownerId)
      if (error) throw new Error(error.message)
    },
  }
}

/**
 * The database writes times like "2026-12-11T20:00:00.123+00:00". The app
 * writes "2026-12-11T20:00:00.123Z", and compares times as text, so they
 * must look the same.
 */
function toIsoText(time: unknown): unknown {
  if (typeof time !== 'string') return time
  const date = new Date(time)
  return Number.isNaN(date.getTime()) ? time : date.toISOString()
}
