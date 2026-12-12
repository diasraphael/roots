import type { SupabaseClient } from '@supabase/supabase-js'
import {
  ShareRefusedError,
  type TemplateCatalog,
  type TemplateSummary,
} from './templateCatalog'

const TABLE = 'trees'
/** What the database answers when a rule in `schema.sql` raises its own error. */
const REFUSED_CODE = 'P0001'
/** The list stops here, so it stays quick however many are shared. */
const LIST_LIMIT = 100

/** Reads and writes the shared rows of the `trees` table. */
export function createSupabaseTemplateCatalog(
  client: SupabaseClient,
): TemplateCatalog {
  return {
    async list() {
      const { data, error } = await client
        .from(TABLE)
        .select('id, owner_id, name, author_name, thought_count, updated_at')
        .eq('is_template', true)
        .order('updated_at', { ascending: false })
        .limit(LIST_LIMIT)
      if (error) throw new Error(error.message)

      return data.flatMap((row) => {
        const summary = toTemplateSummary(row)
        return summary ? [summary] : []
      })
    },

    async getTreeJson(templateId) {
      const { data, error } = await client
        .from(TABLE)
        .select('tree_json')
        .eq('id', templateId)
        .eq('is_template', true)
        .maybeSingle()
      if (error) throw new Error(error.message)

      return typeof data?.tree_json === 'string' ? data.tree_json : null
    },

    async publish(ownerId, template) {
      const { error } = await client.from(TABLE).upsert(
        {
          id: template.id,
          owner_id: ownerId,
          name: template.name,
          author_name: template.authorName,
          is_template: true,
          thought_count: template.thoughtCount,
          updated_at: new Date().toISOString(),
          tree_json: template.treeJson,
        },
        { onConflict: 'id' },
      )
      // The database's own rule about how many one account can share.
      if (error?.code === REFUSED_CODE)
        throw new ShareRefusedError(error.message)
      if (error) throw new Error(error.message)
    },

    async remove(ownerId, templateId) {
      const { error } = await client
        .from(TABLE)
        .delete()
        .eq('id', templateId)
        .eq('owner_id', ownerId)
        .eq('is_template', true)
      if (error) throw new Error(error.message)
    },
  }
}

/** Reads a row as a summary, or null when it is not shaped like one. */
function toTemplateSummary(
  row: Record<string, unknown>,
): TemplateSummary | null {
  const { id, owner_id, name, author_name, thought_count, updated_at } = row
  if (
    typeof id !== 'string' ||
    typeof owner_id !== 'string' ||
    typeof name !== 'string' ||
    typeof author_name !== 'string' ||
    typeof thought_count !== 'number' ||
    typeof updated_at !== 'string'
  ) {
    return null
  }

  const updatedAt = new Date(updated_at)
  return {
    id,
    ownerId: owner_id,
    name,
    authorName: author_name,
    thoughtCount: thought_count,
    updatedAt: Number.isNaN(updatedAt.getTime())
      ? updated_at
      : updatedAt.toISOString(),
  }
}
