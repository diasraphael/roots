import type { ReactNode } from 'react'
import { loadSupabaseClient } from '@/supabase/client'
import { isSupabaseConfigured } from '@/supabase/config'
import { createLazyTemplateCatalog } from './lazyTemplateCatalog'
import { createSupabaseTemplateCatalog } from './supabaseTemplateCatalog'
import { TemplateCatalogContext } from './TemplateCatalogContext'
import type { TemplateCatalog } from './templateCatalog'

const supabaseTemplateCatalog = isSupabaseConfigured
  ? createLazyTemplateCatalog(async () =>
      createSupabaseTemplateCatalog(await loadSupabaseClient()),
    )
  : null

type TemplateCatalogProviderProps = {
  children: ReactNode
  /** The shared templates. Null means there is none. */
  catalog?: TemplateCatalog | null
}

/** Gives the app the shared templates, kept online when that is set up. */
export default function TemplateCatalogProvider({
  children,
  catalog = supabaseTemplateCatalog,
}: TemplateCatalogProviderProps) {
  return (
    <TemplateCatalogContext.Provider value={catalog}>
      {children}
    </TemplateCatalogContext.Provider>
  )
}
