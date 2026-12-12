/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The address of the Supabase project. Public. */
  readonly VITE_SUPABASE_URL?: string
  /** The "anon" key of the Supabase project. Public. */
  readonly VITE_SUPABASE_ANON_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
