/**
 * Whether this copy of the site was built with the address and key of a
 * Supabase project. Without them nobody can sign in, and trees stay in the
 * browser.
 */
export const supabaseUrl: string | undefined = import.meta.env.VITE_SUPABASE_URL
export const supabaseAnonKey: string | undefined = import.meta.env
  .VITE_SUPABASE_ANON_KEY
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

/** Where the signed-in session is kept in this browser. */
export const AUTH_STORAGE_KEY = 'roots.auth'

/**
 * Whether this browser could be signed in, without loading Supabase to find
 * out. It is true when a session is kept here, or when the page was just
 * opened from an emailed sign-in link, which carries the session in its
 * address. When it is false, Supabase is not loaded until someone signs in.
 */
export function mightBeSignedIn(): boolean {
  try {
    return (
      window.localStorage.getItem(AUTH_STORAGE_KEY) !== null ||
      window.location.hash.includes('access_token=')
    )
  } catch {
    // Some browsers refuse even to look at `localStorage`.
    return window.location.hash.includes('access_token=')
  }
}
