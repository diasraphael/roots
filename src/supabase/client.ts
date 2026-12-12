import { createClient, type SupabaseClient } from '@supabase/supabase-js'

/**
 * The connection to Supabase, which holds accounts and saved trees online.
 * It is null when the site was built without the Supabase address and key,
 * and then the app works the way it did before: trees stay in this browser.
 *
 * Both values are made to be public. What keeps trees private is the
 * row-level security in `supabase/schema.sql`, not hiding the key.
 */
function createSupabaseClient(): SupabaseClient | null {
  const url = import.meta.env.VITE_SUPABASE_URL
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !anonKey) return null

  return createClient(url, anonKey)
}

export const supabaseClient = createSupabaseClient()
