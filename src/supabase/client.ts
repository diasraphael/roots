import type { SupabaseClient } from '@supabase/supabase-js'
import { AUTH_STORAGE_KEY, supabaseAnonKey, supabaseUrl } from './config'

let clientPromise: Promise<SupabaseClient> | null = null

/**
 * The connection to Supabase, which holds accounts and saved trees online.
 * The code for it is big, so it is only fetched the first time it is needed,
 * and the same connection is shared after that.
 *
 * The address and key are made to be public. What keeps trees private is the
 * row-level security in `supabase/schema.sql`, not hiding the key.
 */
export function loadSupabaseClient(): Promise<SupabaseClient> {
  if (!supabaseUrl || !supabaseAnonKey) {
    return Promise.reject(new Error('Supabase is not set up.'))
  }

  const url = supabaseUrl
  const anonKey = supabaseAnonKey
  clientPromise ??= import('@supabase/supabase-js')
    .then(({ createClient }) =>
      createClient(url, anonKey, { auth: { storageKey: AUTH_STORAGE_KEY } }),
    )
    .catch((error: unknown) => {
      // Failing to fetch it, such as when offline, should not be remembered.
      clientPromise = null
      throw error
    })
  return clientPromise
}
